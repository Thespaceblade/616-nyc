"""Adds measured detail to the per-scene files written by build_city.py.

  * Real building shapes from the NYC DCP 3D model (2014 aerial survey): every roof surface and
    facade polygon is attached to the building footprint it belongs to, so setbacks, towers,
    crowns and roof structures are real instead of flat extrusions.
  * 2014 buildings missing from today's footprints (demolished since) are added with year -1.
  * Roadbed and sidewalk polygons from the NYC Planimetric Database.

Usage: python3 -I tools/scene-data/enrich_scenes.py <nyc3d dir with *.pkl> <roads dir> [scene,ids]
Run it after build_city.py (which rewrites data/s/*.json from scratch).
Output per scene, added to data/s/<id>.json:
  m     list aligned with b: null, or [roofs, facades]; each polygon is a flat list of
        decimetre ints x,z,y,x,z,y,... ; y is height above that building's ground.
        Facades are wound so their normal (right-hand rule) points out of the building.
  road  roadbed polygons, walk  sidewalk polygons (same format as land)
"""
import sys, os, json, math, pickle, glob
import numpy as np
import shapely
from shapely.geometry import Polygon, Point, shape
from shapely.strtree import STRtree

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'data', 's')
src = open(os.path.join(HERE, 'build_city.py')).read()
SCENES = eval(src[src.index('SCENES = {') + 9: src.index('\n}\n', src.index('SCENES = {')) + 2])
KZ = 110574.0
D3, RD = sys.argv[1], sys.argv[2]
ONLY = sys.argv[3].split(',') if len(sys.argv) > 3 else None

def ints(ring):
    return [v for x, z in list(ring.coords)[:-1] for v in (round(x * 10), round(z * 10))]
def polys(g):
    if g.is_empty: return []
    if g.geom_type == 'Polygon': return [g]
    return [p for p in getattr(g, 'geoms', []) if p.geom_type == 'Polygon']
def poly_json(p, tol, amin=1.0):
    p = p.simplify(tol, preserve_topology=True)
    return [[ints(q.exterior)] + [ints(h) for h in q.interiors if Polygon(h).area > amin] for q in polys(p) if q.area >= amin]
def ring_of(flat):
    return [(flat[i] / 10, flat[i + 1] / 10) for i in range(0, len(flat), 2)]

# district bounding boxes (lon/lat) so each scene loads only what it needs
print('indexing districts', flush=True)
DIST = {}
for f in sorted(glob.glob(os.path.join(D3, '*.pkl'))):
    d = pickle.load(open(f, 'rb'))
    if not d['fp']: continue
    a = np.concatenate([p[:, :2] for p in d['fp']])
    DIST[f] = (a[:, 0].min(), a[:, 1].min(), a[:, 0].max(), a[:, 1].max())
    del d
CACHE = {}
def district(f):
    if f not in CACHE:
        if len(CACHE) > 3: CACHE.pop(next(iter(CACHE)))
        CACHE[f] = pickle.load(open(f, 'rb'))
    return CACHE[f]

for sid, (lat, lon, R, FAR, ymax) in SCENES.items():
    if ONLY and sid not in ONLY: continue
    path = os.path.join(OUT, sid + '.json')
    if not os.path.exists(path): continue
    D = json.load(open(path))
    kx = math.cos(math.radians(lat)) * 111320.0
    loc = lambda a: np.c_[(a[:, 0] - lon) * kx, -(a[:, 1] - lat) * KZ, a[:, 2]]
    dlat, dlon = R * 1.1 / KZ, R * 1.1 / kx
    files = [f for f, (x0, y0, x1, y1) in DIST.items() if x1 > lon - dlon and x0 < lon + dlon and y1 > lat - dlat and y0 < lat + dlat]

    # ---------- current lots
    lots = []
    for i, b in enumerate(D['b']):
        try:
            p = Polygon(ring_of(b[2]), [ring_of(h) for h in b[3:]]).buffer(0)
        except Exception:
            p = Polygon()
        lots.append(p)
    lot_tree = STRtree(lots)

    fps, roofs, facs = [], [], []
    for f in files:
        d = district(f)
        for k, lst in (('fp', fps), ('roof', roofs), ('fac', facs)):
            for p in d[k]:
                q = loc(p)
                cx, cz = q[:, 0].mean(), q[:, 1].mean()
                if cx * cx + cz * cz < (R * 1.05) ** 2: lst.append(q)
    print(sid, 'districts', [os.path.basename(f)[:-4] for f in files], 'fp', len(fps), 'roof', len(roofs), 'fac', len(facs), flush=True)
    if not fps:
        D['m'] = None
    else:
        # ---------- 3D footprints -> lots
        fpoly, fground = [], []
        for q in fps:
            p = Polygon(q[:, :2]).buffer(0)
            if p.is_empty or p.area < 2: continue
            fpoly.append(p); fground.append(float(np.median(q[:, 2])))
        ftree = STRtree(fpoly)
        flot = [-1] * len(fpoly)
        newlots = []
        for j, p in enumerate(fpoly):
            best, bv = -1, 0
            for i in lot_tree.query(p):
                if lots[i].is_empty: continue
                v = lots[i].intersection(p).area / max(1e-6, min(p.area, lots[i].area))
                if v > bv: best, bv = int(i), v
            if bv > .3: flot[j] = best
            else:
                flot[j] = len(D['b']) + len(newlots); newlots.append(j)
        M = {}
        def put(lot, kind, flat):
            M.setdefault(lot, [[], []])[kind].append(flat)
        def owner(pt, maxd):
            cand = ftree.query(pt.buffer(maxd))
            best, bd = -1, maxd
            for j in cand:
                d = fpoly[j].distance(pt)
                if d < bd or (d == 0 and best < 0): best, bd = int(j), d
                if d == 0: break
            return best
        top = {}
        for q in roofs:
            j = owner(Point(q[:, 0].mean(), q[:, 1].mean()), 2.5)
            if j < 0: continue
            y = q[:, 2] - fground[j]
            if y.max() < .5: continue
            pts = q[:-1] if np.allclose(q[0], q[-1]) else q
            if len(pts) < 3: continue
            put(flot[j], 0, [v for x, z, yy in zip(pts[:, 0], pts[:, 1], np.maximum(y[:len(pts)], 0)) for v in (round(x * 10), round(z * 10), round(yy * 10))])
            top[flot[j]] = max(top.get(flot[j], 0), float(y.max()))
        for q in facs:
            pts = q[:-1] if np.allclose(q[0], q[-1]) else q
            if len(pts) < 3: continue
            mid = Point(pts[:, 0].mean(), pts[:, 1].mean())
            j = owner(mid, 1.5)
            if j < 0: continue
            y = np.maximum(pts[:, 2] - fground[j], 0)
            if y.max() - y.min() < .3: continue
            # horizontal extent of the wall, and an outward normal from the winding
            k = int(np.argmax(np.hypot(*(pts[:, :2] - pts[0, :2]).T)))
            ex, ez = pts[k, 0] - pts[0, 0], pts[k, 1] - pts[0, 1]
            L = math.hypot(ex, ez)
            if L < .2: continue
            # right-hand normal of a counter-clockwise (seen from outside) wall polygon
            nx, nz = 0.0, 0.0
            for a in range(len(pts)):
                p0, p1 = pts[a], pts[(a + 1) % len(pts)]
                nx += (p0[1] - p1[1]) * (p0[2] + p1[2]); nz += (p0[2] - p1[2]) * (p0[0] + p1[0])
            # (Newell's method, x and z components)
            ny = 0.0
            for a in range(len(pts)):
                p0, p1 = pts[a], pts[(a + 1) % len(pts)]
                ny += (p0[0] - p1[0]) * (p0[1] + p1[1])
            nn = math.hypot(nx, nz) or 1
            test = Point(mid.x + nx / nn * .6, mid.y + nz / nn * .6)
            if fpoly[j].contains(test): pts = pts[::-1]; y = y[::-1]
            put(flot[j], 1, [v for x, z, yy in zip(pts[:, 0], pts[:, 1], y) for v in (round(x * 10), round(z * 10), round(yy * 10))])
        # new lots: 2014 buildings that are gone from today's footprints
        for j in newlots:
            lid = flot[j]
            h = top.get(lid, 0)
            if h < 2 or lid not in M: continue
            p = fpoly[j].simplify(.3)
            if p.geom_type != 'Polygon': continue
            D['b'].append([round(h * 10), -1, ints(p.exterior)] + [ints(hh) for hh in p.interiors])
        # keep only lots that exist; re-index the new ones densely
        m = [None] * len(D['b'])
        remap = {}
        nb = len(D['b'])
        for lid, v in M.items():
            if lid < len(m) and lid < nb: m[lid] = v
        # lots with 3D detail get their measured height
        for lid, h in top.items():
            if lid < nb and m[lid] is not None and h > 1: D['b'][lid][0] = round(h * 10)
        D['m'] = m
        print(sid, '  3D lots', sum(1 for x in m if x), 'of', nb, '(new', len(newlots), ')', flush=True)

    # ---------- roads and sidewalks
    for kind in ('road', 'walk'):
        f = os.path.join(RD, f'{sid}_{kind}.json')
        if not os.path.exists(f): D[kind] = []; continue
        geoms = []
        for row in json.load(open(f)):
            g = row.get('the_geom')
            if not g: continue
            try:
                g = shape(g)
                g = shapely.transform(g, lambda a: np.c_[(a[:, 0] - lon) * kx, -(a[:, 1] - lat) * KZ])
                geoms.append(g.buffer(0))
            except Exception:
                pass
        u = shapely.union_all(geoms) if geoms else Polygon()
        u = u.intersection(Point(0, 0).buffer(R * 1.12, 64))
        D[kind] = poly_json(u, .25)
        print(sid, '  ', kind, len(D[kind]), 'polygons', flush=True)

    s = json.dumps(D, separators=(',', ':'))
    open(path, 'w').write(s)
    print(sid, 'written', len(s) // 1024, 'KB', flush=True)
