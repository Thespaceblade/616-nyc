"""Build data/s/rebirth43.json from build_city.py's input folder.

Usage: python tools/scene-data/build_rebirth.py PATH_TO_NYC   full rebuild (drops tr/trg/m: rerun the tree and scan steps)
       python tools/scene-data/build_rebirth.py --fill        refit the foreground and the 1943 lots in the existing file
Requires shapely 2 and numpy. Coordinates remain east/south in decimetres.
The local wharf axes used for the fictional foreground are shared with rebirth43.js:
+x inland, +z along the bulkhead. FOREGROUND is the hand-built diorama (three short
blocks from the bulkhead to the first real avenue); the real streets stop at its edge.
"""
import json
import math
import sys
from pathlib import Path

import numpy as np
import shapely as sh
from shapely.geometry import Polygon, box, shape

FOREGROUND = (-13, -165, 196.5, 156)  # wharf x0, z0, x1, z1
fill_only = sys.argv[1] == '--fill'
src = Path(sys.argv[1])
out = Path(__file__).resolve().parents[2] / 'data/s/rebirth43.json'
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


def build():
    # Keep the basin open for separate timber piers. The current bulkhead and
    # landfill would intersect the fictional docks. Tie back into the actual shore.
    shore = sh.union_all([project(shape(row['the_geom'])) for row in
                          json.loads((src / 'boro.json').read_text())])
    near = box(-950, -1100, 1150, 1100)
    foreground = dock(box(-180, *FOREGROUND[1:]))
    land = shore.intersection(near).difference(foreground).union(dock(box(*FOREGROUND)))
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
    return data


def wharf(flat):
    """Flat decimetre ring in world axes -> wharf-axis polygon in metres."""
    a = np.asarray(flat, float).reshape(-1, 2) / 10
    c, s = math.cos(angle), math.sin(angle)
    return Polygon(np.c_[a[:, 0]*c + a[:, 1]*s, a[:, 1]*c - a[:, 0]*s]).buffer(0)


def fill(data):
    """Brooklyn was built out in 1943: most of today's gaps are later clearances.
    Refit the foreground rectangle, then stand period buildings on every empty
    frontage. The lots are invented (year 0) and stay apart in data['fill']."""
    rect = box(*FOREGROUND)
    shapes = {}
    for kind in ('land', 'road', 'walk'):
        rows = [(r, Polygon(wharf(r[0]).exterior, [wharf(h).exterior for h in r[1:]]).buffer(0))
                for r in data[kind]]
        local = [g for r, g in rows if g.distance(rect) < 900]
        keep = [r for r, g in rows if g.distance(rect) >= 900]
        g = sh.union_all(local)
        # Today's park paths and driveways on the waterfront are not 1943.
        g = g.union(rect) if kind == 'land' else g.difference(rect).difference(
            box(-900, -900, FOREGROUND[2] - .1, 900).difference(box(-900, 150, 900, 172)))
        shapes[kind] = g
        data[kind] = list(rings(dock(g), .8 if kind == 'land' else .32)) + keep
    land, paving = shapes['land'], shapes['road'].union(shapes['walk'])
    data['infill'] = [b for b in data['infill'] if not wharf(b[2]).centroid.within(rect)]
    built = sh.union_all([wharf(b[2]) for b in data['b'] + data['infill']
                          if b[2][1] > -8500]).buffer(1.2)
    scope = sh.Point(120, 0).buffer(640)
    free = (land.buffer(-7).intersection(scope).difference(rect.buffer(.5))
            .difference(paving.buffer(.6)).difference(built))
    rnd = np.random.default_rng(1943)
    lots = []
    for block in sh.get_parts(free):
        if block.geom_type != 'Polygon' or block.area < 70:
            continue
        x0, z0, x1, z1 = block.bounds
        # Sheds on the open waterfront, lofts behind them, then rowhouses and
        # tenements. Large inland openings are parks and yards: leave them.
        inland = block.centroid.x
        open_ground = block.area > 26000
        if open_ground and inland > 420:
            continue
        kind = ('shed' if open_ground or inland < 60
                else 'loft' if inland < 330 or rnd.random() < .22 else 'row')
        deep = dict(shed=30, loft=24, row=15)[kind]
        gap = dict(shed=14, loft=11, row=22)[kind]
        x, run, floors = x0 + .4, 0, 3
        while x < x1 - 4.5:
            if run == 0:
                run = int(rnd.integers(2, 7))
                floors = int(rnd.choice(dict(shed=[1, 2], loft=[3, 4, 4, 5, 6], row=[2, 3, 3, 4])[kind]))
            w = min(x1 - .4 - x, dict(shed=float(rnd.uniform(26, 44)),
                                      loft=float(rnd.choice([15.2, 18.3, 22.9, 30.5])),
                                      row=6.1 if floors < 4 else 7.6)[kind])
            placed = False
            for part in [p for width in (w, w*.55) if not placed
                         for p in sh.get_parts(block.intersection(box(x, z0 - 1, x + width, z1 + 1)))]:
                # Each clear run of the column takes a building on its street
                # line, one on the far line, and more between where it is deep.
                if part.geom_type != 'Polygon':
                    continue
                a, b = part.bounds[1] + .9, part.bounds[3] - .9
                n = max(1, int((b - a + gap) // (deep + gap)))
                d = min(deep, b - a)
                for k in range(n if d > 5.5 else 0):
                    z = a if n == 1 else a + k*(b - a - d)/(n - 1)
                    lot = box(part.bounds[0], z, part.bounds[2], z + d)
                    if lot.area > 45 and part.contains(lot):
                        w = part.bounds[2] - x
                        h = floors*dict(shed=5.2, loft=3.9, row=3.35)[kind] + (1.1 if kind == 'row' else .8)
                        lots.append((h + (k % 2)*(kind != 'row')*1.3, lot))
                        placed = True
            if placed:
                x += w + (0 if kind == 'row' else 6 if kind == 'shed' else float(rnd.choice([0, 0, 3.2])))
                run -= 1
            else:
                x, run = x + 2, 0
    # Freight yards beside the diorama are too irregular for street rows:
    # pack them with transit sheds and stores, largest first.
    yard = free.intersection(box(-120, -330, 214, 330))
    for w, d, floors in ((34, 22, 2), (20, 26, 3), (13, 17, 2), (9, 11, 1)):
        yard = yard.difference(sh.union_all([lot for h, lot in lots]).buffer(5))
        sh.prepare(yard)
        taken = []
        for z in np.arange(-330, 330, 2.5):
            for x in np.arange(-120, 214, 2.5):
                lot = box(x, z, x + w, z + d)
                if yard.contains(lot) and not any(abs(x - u) < w + 5 and abs(z - v) < d + 5 for u, v in taken):
                    taken.append((x, z))
                    lots.append((floors*4.4 + .8 + float(rnd.choice([0, 1.2])), lot))
    data['fill'] = [[round(h*10), 0, r[0]] for h, lot in lots for r in rings(dock(lot), .01)]
    print(len(data['b']), 'period footprints,', len(data['infill']), 'replacement footprints,',
          len(data['fill']), 'invented 1943 lots')
    return data


data = json.loads(out.read_text()) if fill_only else build()
out.write_text(json.dumps(fill(data), separators=(',', ':')))
