"""Build data/s/rebirth43.json from build_city.py's input folder.

Usage: python tools/build_rebirth.py PATH_TO_NYC
Requires shapely 2 and numpy. Coordinates remain east/south in decimetres.
The local wharf axes used for the fictional foreground are shared with rebirth43.js.
"""
import json
import math
import sys
from pathlib import Path

import numpy as np
import shapely as sh
from shapely.geometry import Polygon, box, shape

src = Path(sys.argv[1])
out = Path(__file__).resolve().parents[1] / 'data/s/rebirth43.json'
lat = 40.67650 + 435 / 110574
lon = -74.01300 - 376 / (111320 * math.cos(math.radians(40.67650)))
kx = 111320 * math.cos(math.radians(lat))
angle = .726


def project(g):
    return sh.transform(g, lambda a: (a - [lon, lat]) * [kx, -110574])


def dock(g):
    return sh.affinity.rotate(g, math.degrees(angle), origin=(0, 0))


def rings(g, tolerance):
    for p in sh.get_parts(g.simplify(tolerance)):
        if p.geom_type == 'Polygon' and p.area > 4:
            yield [np.rint(np.asarray(r.coords)[:-1] * 10).astype(int).ravel().tolist()
                   for r in [p.exterior, *p.interiors] if Polygon(r).area > 4]


# Keep the basin open for separate timber piers. The current bulkhead and
# landfill would intersect the fictional docks. Tie back into the actual shore.
shore = sh.union_all([project(shape(row['the_geom'])) for row in
                      json.loads((src / 'boro.json').read_text())])
near = box(-950, -1100, 1150, 1100)
foreground = dock(box(-180, -155, 145, 140))
land = shore.intersection(near).difference(foreground).union(dock(box(-13, -155, 145, 140)))
# The northern skyline and Governors Island use coarser shorelines.
far = box(-3000, -5000, 2200, -1100)
coast = list(rings(land, .8)) + list(rings(shore.intersection(far), 5))
streets = []
for kind in ('road', 'walk'):
    rows = json.loads((src / f'roads/rebirth_{kind}.json').read_text())
    paving = sh.union_all([project(shape(row['the_geom'])).buffer(0) for row in rows])
    streets.append(list(rings(paving.intersection(land).difference(foreground), .32)))

buildings = []
infill = []
for i in range(22):
    for row in json.loads((src / f'p{i}.json').read_text()):
        height = float(row.get('h') or 0) * .3048
        year = int(row.get('y') or 0)
        if not row.get('g') or height < 2:
            continue
        historic = 0 < year <= 1943
        for poly in row['g']['coordinates']:
            u, v = poly[0][0]
            x, z = (u - lon) * kx, (lat - v) * 110574
            local = x*x + z*z < 880**2
            if not local and not (historic and -2100 < x < 1650 and -4250 < z < -850
                                  and (height > 22 or z > -2400)):
                continue
            p = project(Polygon(poly[0], poly[1:])).buffer(0)
            if local and (p.intersects(foreground) or not land.covers(p.centroid)):
                continue
            if historic:
                for r in rings(p, .35 if local else 1.5):
                    buildings.append([round(height * 10), year, *r])
            elif p.area > 30:
                # Only reuse lot outlines, never a modern height. Keep these
                # separate to avoid assigning invented dates to the NYC data.
                for r in rings(p, .55):
                    infill.append([105 if p.area > 500 else 145 + (len(infill) % 2)*30, 0, *r])

data = dict(c=[lat, lon], r=880, angle=angle, b=buildings, infill=infill,
            land=coast, nj=[], parks=[], road=streets[0], walk=streets[1])
out.write_text(json.dumps(data, separators=(',', ':')))
print(len(buildings), 'period footprints,', len(infill), 'replacement footprints')
