"""Join NYC OTI CityGML buildings to the scene files, without touching scene builders."""

import argparse
import json
import math
import sqlite3
import zlib
from collections import defaultdict

import numpy as np
import shapely as sh
from pyproj import Transformer
from seed import encode, scales
from shapely.geometry import Polygon, shape
from source import DATA, DB, footprints, index

TO_NY = Transformer.from_crs(4326, 2263, always_xy=True)
TO_LL = Transformer.from_crs(2263, 4326, always_xy=True)
FT = 1200 / 3937


def ring(a):
    return np.asarray(a).reshape(-1, 2) / 10


def centre(b):
    return math.hypot(*ring(b[2]).mean(axis=0))


def identity(data, lots, scale, origin):
    """The site's compressed b records lost their IDs. Recover by maximum IoU."""
    tree = sh.STRtree(lots)
    matches = {}
    for row in footprints(data):
        if not row.get("g"):
            continue
        for p in sh.get_parts(shape(row["g"])):
            q = sh.transform(p, lambda xy: (xy - origin) * scale).buffer(0)
            for i in tree.query(q):
                area = q.intersection(lots[i]).area
                score = area / max(1, q.area + lots[i].area - area)
                if score > matches.get(i, (0.62,))[0]:
                    matches[i] = score, row
    return {i: r for i, (_, r) in matches.items()}


def survey(db, lots, scale, origin):
    """Read ALL intersecting delivery areas, including the halo of tall buildings."""
    bounds = sh.total_bounds(lots)
    x0, y0, x1, y1 = bounds
    west, north = TO_NY.transform(*(origin + [x0, y0] / scale))
    east, south = TO_NY.transform(*(origin + [x1, y1] / scale))
    # SQLite index is on a vertex, not centroid. Pad for large complexes.
    records = db.execute(
        "SELECT rowid,bin,doitt,faces FROM model WHERE x BETWEEN ? AND ? "
        "AND y BETWEEN ? AND ? ORDER BY rowid",
        (west - 1600, east + 1600, south - 1600, north + 1600),
    )
    for ident, bin_id, doitt, blob in records:
        lines = zlib.decompress(blob).splitlines()
        ground = []
        for line in lines:
            if line[0:1] == b"G":
                g = np.fromstring(line[1:], sep=" ").reshape(-1, 3)
                if len(g) < 4 or not np.isfinite(g).all():
                    continue
                xy = (np.column_stack(TO_LL.transform(*g[:, :2].T)) - origin) * scale
                ground.append((Polygon(xy).buffer(0), g[0, 2]))
        if not ground:
            continue
        p = ground[0][0] if len(ground) == 1 else sh.union_all([g for g, y in ground])
        if p.area < 1:
            continue
        yield ident, bin_id, doitt, p, min(y for g, y in ground), lines


def faces(lines, base, scale, origin):
    sizes, parts, tags = [], [], []
    for line in lines:
        if line[:1] not in (b"R", b"W", b"I"):
            continue
        if line[:1] == b"I" and (not tags or tags[-1] != b"R"):
            continue
        pts = np.fromstring(line[1:], sep=" ").reshape(-1, 3)
        if len(pts) < 4 or not np.isfinite(pts).all():
            continue
        parts.append(pts[:-1])
        sizes.append(len(pts) - 1)
        tags.append(b"R" if line[:1] == b"I" else line[:1])
    if not parts:
        return [], []
    a = np.concatenate(parts)
    a[:, :2] = (np.column_stack(TO_LL.transform(*a[:, :2].T)) - origin) * scale
    a[:, 2] = np.maximum((a[:, 2] - base) * FT, 0)
    a = np.rint(a * 10).astype(np.int32)
    roofs, walls = [], []
    start = 0
    for kind, n in zip(tags, sizes):
        p = a[start : start + n]
        start += n
        if kind == b"W":
            # GML uses outward winding in E,N,H. E,H,-N still points out.
            # The historical lod2 reader reverses walls, so pre-reverse here.
            walls.append(p[::-1].ravel().tolist())
        else:
            roofs.append(p.ravel().tolist())
    return perforate(roofs), walls


def perforate(roofs):
    """The export often writes inner rings as separate reversed roof polygons."""
    # A horizontal exterior is clockwise in the east/south projection.
    holes = []
    decks = defaultdict(list)
    for i, f in enumerate(roofs):
        if max(f[2::3]) != min(f[2::3]):
            continue
        x, z = f[::3], f[1::3]
        signed = sum(u * v - w * t for u, t, w, v in zip(x, z, x[1:] + x[:1], z[1:] + z[:1]))
        if signed > 0:
            holes.append(i)
        elif signed < 0:
            decks[f[2]].append(i)
    if not holes:
        return roofs
    polygons = {}

    def poly(i):
        if i not in polygons:
            polygons[i] = Polygon(np.array(roofs[i]).reshape(-1, 3)[:, :2]).buffer(0)
        return polygons[i]

    remove = set()
    openings = defaultdict(list)
    for i in holes:
        possible = [j for j in decks[roofs[i][2]] if poly(j).covers(poly(i))]
        if possible:
            j = min(possible, key=lambda k: poly(k).area)
            openings[j].append(poly(i))
            remove.update([j, i])
    result = [r for j, r in enumerate(roofs) if j not in remove]
    for j, cuts in openings.items():
        deck = poly(j).difference(sh.union_all(cuts))
        for tri in sh.get_parts(sh.constrained_delaunay_triangles(deck)):
            result.append(
                [
                    v
                    for x, z in list(tri.exterior.coords)[:-1]
                    for v in (round(x), round(z), roofs[j][2])
                ]
            )
    return result


def tiers(roofs, distant):
    """Collapse far roofs to a few nested measured horizontal sections, in dm."""
    levels = defaultdict(list)
    for f in roofs:
        p = np.array(f).reshape(-1, 3)
        height = int(p[:, 2].max())
        if height <= 0:
            continue
        poly = Polygon(p[:, :2] / 10).buffer(0)
        if poly.area > 0.5:
            levels[height].append(poly)
    if not levels:
        return []
    # Prioritise roof area. Always retain a narrow crown at its surveyed height.
    peaks = [max(levels)]
    for y in sorted(levels, key=lambda k: -sum(g.area for g in levels[k])):
        if min(abs(y - h) for h in peaks) > (48 if distant else 25):
            peaks.append(y)
            if len(peaks) >= (3 if distant else 5):
                break
    bands = defaultdict(list)
    for y, pieces in levels.items():
        bands[min(peaks, key=lambda h: abs(h - y))].extend(pieces)
    result = []
    outline = Polygon()
    for high, low in zip(sorted(peaks, reverse=True), sorted(peaks, reverse=True)[1:] + [0]):
        outline = sh.union_all([outline, *bands[high]])
        for p in sh.get_parts(outline.simplify(1.2 if distant else 0.6)):
            if p.geom_type == "Polygon" and p.area > 1:
                result.append([low, high, *encode(p)])
    return result


def run(path, db):
    data = json.loads(path.read_bytes())
    buildings = data["b"]
    wharf = path.stem == "rebirth43"
    if wharf:
        # This builder partitions by first vertex and passes only the near
        # subset (plus fictional infill) to base with D.m. Keep that prefix
        # aligned. It builds the distant prewar skyline separately without D.m.
        buildings.sort(key=lambda b: b[2][1] <= -8500)
    lat, lon = data["c"]
    origin, scale = np.array([lon, lat]), scales(lat)
    lots = [Polygon(ring(b[2]), [ring(h) for h in b[3:]]).buffer(0) for b in buildings]
    ids = identity(data, lots, scale, origin)
    # Median residuals (m) from unaltered footprints. Legacy district files
    # in Brooklyn had a different offset from the current OTI polygons.
    # Compare each family in the survey frame. Don't align per wall.
    shifts = [
        (-0.12, -0.91) if b[1] != -1 else ((-3.61, -0.47) if lat < 40.71 else (0.0, 0.0))
        for b in buildings
    ]
    aligned = [sh.affinity.translate(p, -x, -z) for p, (x, z) in zip(lots, shifts)]
    tree = sh.STRtree(aligned)
    groups = defaultdict(list)
    split = {}
    for ident, bin_id, doitt, p, base, lines in survey(db, aligned, scale, origin):
        best, owner = 0, None
        children = []
        for i in tree.query(p):
            b = buildings[i]
            if wharf and b[2][1] <= -8500:
                continue
            q = aligned[i]
            area = p.intersection(q).area
            if area < 1:
                continue
            row = ids.get(i, {})
            same = bool(bin_id and bin_id == row.get("bin") and not bin_id.endswith("000000"))
            exact = bool(doitt and doitt == row.get("doitt_id"))
            if b[1] > 2014 and not (same or exact):
                continue
            if area < 0.64 * p.area:
                # Survey complexes later subdivided into smaller footprints.
                # Recover the sections over this building only, never stamp
                # the entire parent complex over every child.
                if area > 0.89 * q.area and b[1] <= 2014:
                    children.append(i)
                continue
            score = area / (p.area + q.area - area) + 0.14 * same + 0.2 * exact
            if score > best:
                best, owner = score, i
        if owner is not None:
            groups[owner].append((best, ident, p, base, lines))
        else:
            for i in children:
                split[i] = (base, lines)
    # The original importer sometimes wrote a demolished predecessor's
    # height onto a new building. Recover the current roof before matching.
    for i, row in ids.items():
        height = round(float(row.get("height_roof") or 0) * FT * 10)
        if buildings[i][1] != -1 and height >= 15:
            buildings[i][0] = height
    models = [None] * len(buildings)
    for i, parts in groups.items():
        b = buildings[i]
        footprints_used, roofs, walls = [], [], []
        for score, ident, p, base, lines in sorted(parts, reverse=True):
            if any(p.intersection(q).area > 0.2 * p.area for q in footprints_used):
                continue
            r, w = faces(lines, base, scale, origin)
            if r and w:
                footprints_used.append(p)
                roofs.extend(r)
                walls.extend(w)
        if not roofs:
            continue
        cover = sh.union_all(footprints_used) if len(footprints_used) > 1 else footprints_used[0]
        if cover.intersection(aligned[i]).area < 0.65 * lots[i].area:
            continue
        h = max(max(f[2::3]) for f in roofs)
        if not 15 <= h <= 5650:
            continue
        if b[1] > 2014 and abs(b[0] - h) > max(20, 0.18 * b[0]):
            continue
        dist = centre(b)
        # Major skyline silhouettes still read from across the water.
        # Keep their crowns and spires even in the distant band.
        if dist > max(data["r"], 300) and h < 2000:
            sections = tiers(roofs, dist > 1050)
            if sections and min(s[0] for s in sections) == 0 and max(s[1] for s in sections) == h:
                models[i] = [[], [], sections]
        if not models[i]:
            models[i] = [roofs, walls]
        b[0] = h
    for i, (base, lines) in split.items():
        if models[i]:
            continue
        roofs, _ = faces(lines, base, scale, origin)
        clipped = []
        for f in roofs:
            a = np.array(f).reshape(-1, 3)
            for poly in sh.get_parts(Polygon(a[:, :2] / 10).buffer(0).intersection(lots[i])):
                if poly.geom_type == "Polygon" and poly.area > 1:
                    y = int(a[:, 2].max())
                    clipped.append(
                        [
                            v
                            for x, z in np.rint(np.array(poly.exterior.coords)[:-1] * 10).astype(int)
                            for v in (int(x), int(z), y)
                        ]
                    )
        sections = tiers(clipped, False)
        if not sections:
            continue
        h = max(s[1] for s in sections)
        if abs(buildings[i][0] - h) <= max(65, 0.25 * h) and min(s[0] for s in sections) == 0:
            models[i] = [[], [], sections]
            buildings[i][0] = h
    data["m"] = models
    if path.stem not in ("rebirth43", "expo43", "rebirth", "ferry"):
        from lidar import enrich

        print(path.stem, "LiDAR", enrich(data), flush=True)
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(data, separators=(",", ":"), allow_nan=False))
    tmp.replace(path)
    print(path.stem, "lots", len(lots), "ids", len(ids), "models", sum(map(bool, models)), flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("scenes", nargs="*", help="optional data file stems")
    args = parser.parse_args()
    index()
    db = sqlite3.connect(DB)
    for path in [DATA / (k + ".json") for k in args.scenes] or sorted(DATA.glob("*.json")):
        run(path, db)
