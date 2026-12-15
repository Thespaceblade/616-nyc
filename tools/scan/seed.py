"""Bootstrap absent scene files only. Run scan.py afterwards for surveyed surfaces."""

import argparse
import ast
import json
import math

import numpy as np
import shapely as sh
from shapely.geometry import Polygon, shape
from source import DATA, ROOT, query


def scales(lat):
    return np.array([111320 * math.cos(math.radians(lat)), -110574])


def encode(poly):
    return [
        np.rint(np.array(r.coords)[:-1] * 10).astype(int).ravel().tolist()
        for r in [poly.exterior, *poly.interiors]
        if Polygon(r).area > 1
    ]


def seed(name, lat, lon, radius, far=0, year=None):
    path = DATA / (name + ".json")
    if path.exists():
        return
    limit = max(radius, far)
    scale = scales(lat)

    def local(g):
        return sh.transform(shape(g), lambda xy: (xy - [lon, lat]) * scale).buffer(0)

    def circle(r):
        return f"within_circle(the_geom,{lat},{lon},{r})"

    d = {"c": [lat, lon], "r": radius, "b": []}
    rows = query(
        "5zhs-2jue",
        "height_roof,construction_year,simplify(the_geom,0.000001) as g",
        circle(limit + 90),
        "objectid",
    )
    for row in rows:
        h = float(row.get("height_roof") or 0) * 0.3048
        y = int(row.get("construction_year") or 0)
        if h < 1.8 or (year and not 0 < y <= year):
            continue
        for p in sh.get_parts(local(row["g"])):
            dist = p.centroid.distance(sh.Point(0, 0))
            if dist <= limit and (dist <= radius or h >= 45) and p.area >= 3:
                d["b"].append([round(h * 10), y, *encode(p.simplify(0.3 if dist <= radius else 1.5))])
    # Reuse the repo's clipped NYC, NJ and parks geography in scene coordinates.
    world = json.loads((DATA.parent / "land.json").read_bytes())
    win = sh.box(-1, -1, 1, 1)
    win = sh.affinity.scale(win, limit * 1.25, limit * 1.25, origin=(0, 0))

    def ring(a):
        return (
            np.array(a).reshape(-1, 2) / 10 / scales(40.7128) + [-74.006 - lon, 40.7128 - lat]
        ) * scale

    def polygons(g):
        return [encode(p) for p in sh.get_parts(g) if p.geom_type == "Polygon" and p.area >= 2]

    for key, dst in [("ny", "land"), ("nj", "nj"), ("parks", "parks")]:
        d[dst] = []
        for outer, *holes in world[key]:
            p = Polygon(ring(outer), [ring(h) for h in holes])
            if p.intersects(win):
                d[dst].extend(polygons(p.buffer(0).intersection(win)))
    for key, ds in [("road", "i36f-5ih7"), ("walk", "52n9-sdep")]:
        rows = query(ds, "the_geom", circle(round(radius * 1.15)))
        g = sh.union_all([local(r["the_geom"]) for r in rows])
        d[key] = polygons(g.intersection(sh.Point(0, 0).buffer(radius * 1.12)).simplify(0.25))
    d["tr"], d["trg"] = [], []
    trees = query(
        "hn5i-inap",
        "location,dbh,genusspecies",
        f"within_circle(location,{lat},{lon},{radius + 60}) AND tpstructure not in ('Retired','Stump')",
    )
    for tree in trees:
        x, z = np.rint((np.array(tree["location"]["coordinates"]) - [lon, lat]) * scale * 10).astype(
            int
        )
        gen = (tree.get("genusspecies") or "unknown").split()[0].lower()
        if gen not in d["trg"]:
            d["trg"].append(gen)
        d["tr"].extend([int(x), int(z), int(float(tree.get("dbh") or 6)), d["trg"].index(gen)])
    print(name, len(d["b"]), flush=True)
    with path.open("x") as f:
        json.dump(d, f, separators=(",", ":"))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("scene", nargs="*", help="optional name latitude longitude radius [far]")
    args = parser.parse_args().scene
    if args:
        seed(args[0], float(args[1]), float(args[2]), *map(int, args[3:]))
    else:
        tree = ast.parse((ROOT / "tools/build_city.py").read_text())
        scenes = next(
            ast.literal_eval(n.value)
            for n in tree.body
            if isinstance(n, ast.Assign) and getattr(n.targets[0], "id", None) == "SCENES"
        )
        for key, values in scenes.items():
            seed(key, *values)
