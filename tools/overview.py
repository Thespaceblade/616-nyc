"""Add vector surface detail to data/land.json. No imagery or runtime GIS calls.

Run with the directory containing these NYC Open Data resource exports
(https://data.cityofnewyork.us/resource/<id>.json?$limit=250000):
  roads.json  inkn-q76z  $select=the_geom,rw_type,streetwidth
  hydro.json  pjs3-c3z5  $select=the_geom,name,feat_code
  zones.json  4j29-i5ry
  open.json   b7j8-z8a7  (optional: cemeteries; alone, it only refreshes that layer)
Requires shapely 2 and numpy. Coordinate origin matches build_city.py.
"""

import json
import math
import re
import sys
from pathlib import Path

import numpy as np
import shapely as sh
from shapely.geometry import shape

OUT = Path(__file__).resolve().parents[1] / "data" / "land.json"
scale = np.array([111320 * math.cos(math.radians(40.7128)), -110574])


def local(geo):
    return sh.transform(shape(geo), lambda a: (a - [-74.006, 40.7128]) * scale)


def polygons(geoms, clip, tolerance, minimum):
    def ring(r):
        return np.rint(np.array(r.coords)[:-1] * 10).astype(int).ravel().tolist()

    merged = sh.union_all(geoms).intersection(clip).simplify(tolerance)
    return [
        [
            ring(p.exterior),
            *(ring(h) for h in p.interiors if sh.Polygon(h).area > minimum),
        ]
        for p in sh.get_parts(merged)
        if p.geom_type == "Polygon" and p.area > minimum
    ]


def pack(n):
    # Signed polyline varint. Keep every character printable in JSON.
    n = 2 * n if n >= 0 else -2 * n - 1
    while n >= 32:
        yield chr(95 + (n & 31))
        n >>= 5
    yield chr(63 + n)


def streets(rows, coast):
    groups = {}
    sh.prepare(coast)
    for row in rows:
        kind = int(row.get("rw_type", 0))
        if kind not in (1, 2, 3, 5, 6, 7, 8, 9, 10, 13):
            continue
        feet = float(row.get("streetwidth", 0))
        w = max(4, min(32, round(feet * 0.3048) if feet else 10))
        # Negative widths for footpaths. Only local streets get sidewalks.
        code = -3 if kind in (5, 6, 7) else w if kind == 1 else w + 32
        g = local(row["the_geom"])
        if not coast.covers(g):
            g = g.intersection(coast)
        groups.setdefault(code, []).append(g)
    paths = []
    for code, group in groups.items():
        parts = sh.get_parts(group)
        lines = sh.line_merge(sh.multilinestrings(parts[sh.get_type_id(parts) == 1]))
        for line in sh.get_parts(lines.simplify(2)):
            pts = np.rint(sh.get_coordinates(line)).astype(int)
            if len(pts) >= 2 and line.length >= 3:
                x, z = pts[0]
                paths.append(((x // 500, z // 500, x, z), code, pts))
    result = []
    x = z = 0
    for _, code, pts in sorted(paths, key=lambda p: p[0]):
        result.extend(pack(code))
        result.extend(pack(len(pts)))
        for a, b in pts:
            result.extend(pack(int(a - x)))
            result.extend(pack(int(b - z)))
            x, z = a, b
    return "".join(result)


def mask(polys):
    def ring(points):
        return np.reshape(points, (-1, 2)) / 10

    return sh.union_all(
        [sh.Polygon(ring(p[0]), [ring(h) for h in p[1:]]).buffer(0) for p in polys]
    )


def cemeteries(folder, data, coast):
    # Planimetric open space outside the parks layer. 2500 = cemetery.
    rows = json.loads((folder / "open.json").read_bytes())
    data["cemetery"] = polygons(
        [local(r["the_geom"]).buffer(0) for r in rows if r["feature_co"] == "2500"],
        coast,
        5,
        3000,
    )


def enrich(folder):
    def load(name):
        return json.loads((folder / (name + ".json")).read_bytes())

    data = json.loads(OUT.read_bytes())
    data.pop("nj", None)
    coast = mask(data["ny"])
    if (folder / "open.json").exists():
        cemeteries(folder, data, coast)
    if not all((folder / (n + ".json")).exists() for n in ("roads", "hydro", "zones")):
        OUT.write_text(json.dumps(data, separators=(",", ":")))
        print({k: len(v) for k, v in data.items()})
        return
    parks = mask(data["parks"]).intersection(coast)
    hydro = load("hydro")
    for name, types in [("lakes", ("2600", "2610")), ("beaches", ("2650",))]:
        data[name] = polygons(
            [local(r["the_geom"]).buffer(0) for r in hydro if r["feat_code"] in types],
            coast,
            4,
            2300,
        )
    zones = load("zones")
    # Maintenance sections include perimeter trees, paths and other features.
    # Inset the meadow sections to leave a wooded fringe around open grass.
    for name, pattern, inset in [
        ("meadow", "meadow|great lawn|nethermead|ballfields|parade grounds", 32),
        ("wood", "woodland|midwood|ravine|ramble|pinetum|forest area|sanctuary", 4),
    ]:
        data[name] = polygons(
            [
                local(r["multipolygon"]).buffer(-inset)
                for r in zones
                if not r.get("retired")
                and re.search(pattern, r.get("description", ""), re.IGNORECASE)
            ],
            parks,
            6,
            4000,
        )
    data["streets"] = streets(load("roads"), coast)
    OUT.write_text(json.dumps(data, separators=(",", ":")))
    print({k: len(v) for k, v in data.items()})


if __name__ == "__main__":
    enrich(Path(sys.argv[1]))
