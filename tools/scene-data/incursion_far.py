"""Add the long-lens surroundings to data/s/incursion.json.

Run after `tools/scan/seed.py incursion 40.7127 -74.0134 1000 3200` and `tools/scan/scan.py incursion`.
The Incursion is seen from about 4.6 km away, so its frame holds far more of the city than a scene
radius does. This adds, in the scene's own frame (metres, x east, z south):

  far    base64 of 12-byte records (the city.bin layout, x/z offset by 32000 from the scene centre):
         every other building as an oriented box, thinned by height with distance
  st     street centrelines, the land.json "streets" packing, for the street glow
  land2  New York land out to the harbour and the far shores, simplified
  shore  the outline of the New Jersey side: only an area to scatter dim lights over, never drawn as land

usage: python tools/scene-data/incursion_far.py [folder holding the Census NJ shapefile (nj/cb_2023_34_cousub_500k.shp)]
"""

import base64
import json
import math
import struct
import sys
from pathlib import Path

import numpy as np
import shapely as sh
from shapely.geometry import Polygon

ROOT = Path(__file__).resolve().parents[2]
PATH = ROOT / "data/s/incursion.json"
LAT0, LON0 = 40.7128, -74.0060
KX, KZ = math.cos(math.radians(LAT0)) * 111320.0, 110574.0
WINDOW = 17000


def pack(n):
    n = 2 * n if n >= 0 else -2 * n - 1
    out = []
    while n >= 32:
        out.append(chr(95 + (n & 31)))
        n >>= 5
    out.append(chr(63 + n))
    return "".join(out)


def unpack(s):
    i = 0
    while i < len(s):
        value = shift = 0
        while True:
            digit = ord(s[i]) - 63
            i += 1
            value |= (digit & 31) << shift
            shift += 5
            if digit < 32:
                break
        yield (value >> 1) ^ -(value & 1)


def rings(p, scale=10):
    return [
        np.rint(np.array(r.coords)[:-1] * scale).astype(int).ravel().tolist()
        for r in [p.exterior, *p.interiors]
        if Polygon(r).area > 400
    ]


def shapefile(path):
    """Polygons of an ESRI shapefile (type 5), longitude/latitude."""
    raw = path.read_bytes()
    pos = 100
    while pos < len(raw):
        size = struct.unpack(">i", raw[pos + 4 : pos + 8])[0] * 2
        rec = raw[pos + 8 : pos + 8 + size]
        pos += 8 + size
        if struct.unpack("<i", rec[:4])[0] != 5:
            continue
        box = struct.unpack("<4d", rec[4:36])
        parts, points = struct.unpack("<2i", rec[36:44])
        starts = list(struct.unpack(f"<{parts}i", rec[44 : 44 + 4 * parts])) + [points]
        xy = np.frombuffer(rec, "<f8", points * 2, 44 + 4 * parts).reshape(-1, 2)
        yield box, [xy[a:b] for a, b in zip(starts, starts[1:])]


def main():
    d = json.loads(PATH.read_bytes())
    lat, lon = d["c"]
    x0, z0 = (lon - LON0) * KX, -(lat - LAT0) * KZ

    # ---- every other building, as boxes
    lots = [Polygon(np.array(b[2]).reshape(-1, 2) / 10).buffer(0) for b in d["b"]]
    tree = sh.STRtree(lots)
    raw = np.fromfile(ROOT / "data/city.bin", dtype=np.uint8).reshape(-1, 12)
    u = raw[:, :10].copy().view("<u2").reshape(-1, 5).astype(float)
    x, z, h = u[:, 0] - 32000 - x0, u[:, 1] - 32000 - z0, u[:, 4] / 4
    r = np.hypot(x, z)
    keep = ((r < 3500) & (h >= 5)) | ((r < 7000) & (h >= 12)) | ((r < 15000) & (h >= 20))
    idx = np.flatnonzero(keep)
    inside = tree.query(sh.points(x[idx], z[idx]), predicate="within")[0]
    idx = np.delete(idx, np.unique(inside))
    out = raw[idx].copy()
    xz = np.stack([np.rint(x[idx]) + 32000, np.rint(z[idx]) + 32000], 1).astype("<u2")
    out[:, :4] = xz.view(np.uint8).reshape(-1, 4)
    d["far"] = base64.b64encode(out.tobytes()).decode()

    # ---- street centrelines
    world = json.loads((ROOT / "data/land.json").read_bytes())
    it = unpack(world["streets"])
    px = pz = 0
    lines = []
    for width in it:
        count = next(it)
        pts = []
        for _ in range(count):
            px += next(it)
            pz += next(it)
            pts.append((px - x0, pz - z0))
        if width < 0:
            continue
        a = np.array(pts)
        dist = np.hypot(a[:, 0], a[:, 1]).min()
        if dist < 7500:
            lines.append((width, np.rint(a).astype(int)))
    enc, px, pz = [], 0, 0
    for width, a in lines:
        enc.append(pack(width) + pack(len(a)))
        for qx, qz in a:
            enc.append(pack(int(qx - px)) + pack(int(qz - pz)))
            px, pz = int(qx), int(qz)
    d["st"] = "".join(enc)

    # ---- far land
    win = sh.box(-WINDOW, -WINDOW, WINDOW, WINDOW)
    land = []
    for outer, *holes in world["ny"]:
        ring = lambda a: np.array(a).reshape(-1, 2) / 10 - [x0, z0]
        p = Polygon(ring(outer), [ring(q) for q in holes]).buffer(0).intersection(win).simplify(12)
        for q in sh.get_parts(p):
            if q.geom_type == "Polygon" and q.area > 3000:
                land.append(rings(q, 1))
    d["land2"] = land

    # ---- the New Jersey side, for lights only
    folder = Path(sys.argv[1]) if len(sys.argv) > 1 else None
    shp = folder and next(folder.glob("**/cb_2023_34_cousub_500k.shp"), None)
    if shp:
        lo, la = lon - WINDOW / KX, lat - WINDOW / KZ
        hi, ha = lon + WINDOW / KX, lat + WINDOW / KZ
        parts = []
        for box, rs in shapefile(shp):
            if box[2] < lo or box[0] > hi or box[3] < la or box[1] > ha:
                continue
            for xy in rs:
                q = Polygon((xy - [lon, lat]) * [KX, -KZ]).buffer(0)
                parts.append(q)
        nj = sh.union_all(parts).intersection(win).simplify(40)
        d["shore"] = [rings(q, 1) for q in sh.get_parts(nj) if q.geom_type == "Polygon" and q.area > 20000]
    elif "shore" not in d:
        d["shore"] = []

    # Street trees cannot be seen from this distance at night.
    d["tr"], d["trg"] = [], []
    PATH.write_text(json.dumps(d, separators=(",", ":")))
    print("far", len(idx), "streets", len(lines), "land2", len(land), "shore", len(d["shore"]), PATH.stat().st_size)


if __name__ == "__main__":
    main()
