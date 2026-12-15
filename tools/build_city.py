"""Builds 616 NYC's city data from NYC Open Data.

Inputs (downloaded into a work folder given as argv[1]):
  p0.json .. p21.json  Building Footprints (5zhs-2jue): simplified geometry, height_roof (ft), construction_year
  boro.json            Borough Boundaries, water areas excluded (gthc-hcne)
  parks.json           Parks Properties (enfh-gkve)
  nj/                  Census cartographic county subdivisions for New Jersey (context land only)
Outputs into 616-nyc/data/:
  city.bin    every building citywide as an oriented box (overview model)
  land.json   borough land, NJ shore and parks for the overview
  s/<id>.json exact footprints, heights, land and parks around each event
"""
import json, math, os, struct, sys, glob
import numpy as np
import shapely
from shapely.geometry import shape, box as sbox, Polygon, MultiPolygon
import shapefile

W = sys.argv[1]
OUT = os.path.join(os.path.dirname(__file__), '..', 'data')
os.makedirs(os.path.join(OUT, 's'), exist_ok=True)
FT = 0.3048
LAT0, LON0 = 40.7128, -74.0060
KX = math.cos(math.radians(LAT0)) * 111320.0
KZ = 110574.0

SCENES = {  # id: (lat, lon, radius m, far radius for tall buildings, min year filter)
    'battle':      (40.75272, -73.97723, 700, 1800, None),
    'rebirth':     (40.67650, -74.01300, 520, 0, 1943),
    'expo':        (40.74610, -73.84485, 750, 0, None),
    'harlem':      (40.81002, -73.95005, 560, 0, None),
    'times':       (40.75800, -73.98550, 520, 1500, None),
    'sanctum':     (40.72906, -74.00057, 480, 1500, None),
    'ferry':       (40.68400, -74.02600, 1200, 3600, None),
    'coney':       (40.57450, -73.98100, 700, 0, None),
    'village':     (40.73082, -73.99754, 560, 1500, None),
    'grc':         (40.71150, -74.01550, 560, 1500, None),
    'reveal':      (40.75050, -73.99050, 560, 1500, None),
    'liberty':     (40.68925, -74.04450, 900, 4200, None),
    'rockefeller': (40.75874, -73.97870, 480, 1500, None),
    'gargantos':   (40.75250, -73.98100, 480, 1500, None),
    'kitchen':     (40.76200, -73.99250, 480, 1500, None),
    'expo43':      (40.74610, -73.84485, 750, 0, 1943),
    'centralpark': (40.77404, -73.97086, 650, 1600, None),
    'queens':      (40.71800, -73.84400, 450, 0, None),
    'bridge':      (40.84660, -73.92860, 700, 0, None),
}

def proj(lon, lat, c):
    return ((lon - c[1]) * math.cos(math.radians(c[0])) * 111320.0, -(lat - c[0]) * KZ)

def ring_local(coords, c, tol=.35):
    pts = [proj(x, y, c) for x, y in coords]
    p = Polygon(pts)
    if not p.is_valid: p = p.buffer(0)
    return p

def ints(ring):
    return [v for x, z in list(ring.coords)[:-1] for v in (round(x * 10), round(z * 10))]

def polys(g):
    if g.is_empty: return []
    if isinstance(g, Polygon): return [g]
    if isinstance(g, MultiPolygon): return list(g.geoms)
    return [p for p in getattr(g, 'geoms', []) if isinstance(p, Polygon)]

def poly_json(p, tol):
    p = p.simplify(tol, preserve_topology=True)
    out = []
    for q in polys(p):
        if q.area < 4: continue
        out.append([ints(q.exterior)] + [ints(h) for h in q.interiors if Polygon(h).area > 4])
    return out

print('loading buildings')
B = []
for f in sorted(glob.glob(os.path.join(W, 'p[0-9]*.json')), key=lambda s: int(os.path.basename(s)[1:-5])):
    for r in json.load(open(f)):
        g = r.get('g'); h = float(r.get('h') or 0)
        if not g or h < 6: continue
        y = int(r.get('y') or 0)
        for poly in g['coordinates']:
            B.append((poly, h * FT, y))
print('buildings', len(B))

# ---------- overview: oriented boxes
rings = [p[0] for p, h, y in B]
cent = np.array([np.mean(np.array(r[:-1]), axis=0) for r in rings])
geoms = np.array([Polygon([((x - LON0) * KX, -(yy - LAT0) * KZ) for x, yy in r]) for r in rings], dtype=object)
mrr = shapely.minimum_rotated_rectangle(geoms)
co = shapely.get_coordinates(mrr)
cnt = shapely.get_num_coordinates(mrr)
ok = cnt == 5
idx = np.concatenate([[0], np.cumsum(cnt)[:-1]])
recs = bytearray()
X0, Z0 = -32000, -32000
n = 0
for i in np.nonzero(ok)[0]:
    q = co[idx[i]:idx[i] + 4]
    e1, e2 = q[1] - q[0], q[2] - q[1]
    w, d = np.hypot(*e1), np.hypot(*e2)
    if w < 1 or d < 1: continue
    ang = math.atan2(e1[1], e1[0]) % math.pi
    cx, cz = q.mean(axis=0)
    h, y = B[i][1], B[i][2]
    cls = 0 if y and y < 1900 else 1 if y and y < 1946 else 2 if y and y < 1980 else 3
    recs += struct.pack('<HHHHHBB', int(cx - X0), int(cz - Z0), min(65535, int(w * 4)), min(65535, int(d * 4)), min(65535, int(h * 4)), int(ang / math.pi * 255), cls)
    n += 1
open(os.path.join(OUT, 'city.bin'), 'wb').write(recs)
print('overview boxes', n, len(recs))

# ---------- land / parks
C0 = (LAT0, LON0)
boro = json.load(open(os.path.join(W, 'boro.json')))
landG = shapely.union_all([ring_local_mp for b in boro for ring_local_mp in [shape(b['the_geom'])]])
def to_local(g, c):
    return shapely.transform(g, lambda a: np.c_[(a[:, 0] - c[1]) * math.cos(math.radians(c[0])) * 111320.0, -(a[:, 1] - c[0]) * KZ])
nyLand = to_local(landG, C0)
sf = shapefile.Reader(os.path.join(W, 'nj', 'cb_2023_34_cousub_500k.shp'))
njp = [shape(s.__geo_interface__) for s, r in zip(sf.shapes(), sf.records()) if r['COUNTYFP'] in ('017', '003', '013', '039', '023', '025')]
njLand = to_local(shapely.union_all(njp), C0).difference(nyLand.buffer(5))
parks = json.load(open(os.path.join(W, 'parks.json')))
parkG = []
for p in parks:
    g = p.get('g')
    if not g: continue
    try: parkG.append(to_local(shape(g), C0).buffer(0))
    except Exception: pass
parkU = shapely.union_all(parkG)
json.dump({'ny': poly_json(nyLand, 6), 'nj': poly_json(njLand, 10), 'parks': poly_json(parkU.intersection(nyLand), 5)},
          open(os.path.join(OUT, 'land.json'), 'w'), separators=(',', ':'))
print('land written')

# ---------- scenes
def g2l(g, c):  # global-local -> scene-local
    dx = (c[1] - LON0) * KX; dz = -(c[0] - LAT0) * KZ
    k = math.cos(math.radians(c[0])) / math.cos(math.radians(LAT0))
    return shapely.transform(g, lambda a: np.c_[(a[:, 0] - dx) * k, a[:, 1] - dz])

ONLY = sys.argv[2].split(',') if len(sys.argv) > 2 else None
for sid, (lat, lon, R, FAR, ymax) in SCENES.items():
    if ONLY and sid not in ONLY: continue
    c = (lat, lon)
    rad = max(R, FAR)
    out = []
    DX = (cent[:, 0] - lon) * math.cos(math.radians(lat)) * 111320.0; DZ = -(cent[:, 1] - lat) * KZ
    D = np.hypot(DX, DZ)
    for i in np.nonzero(D <= rad)[0]:
        poly, h, y = B[i]; dist = D[i]
        if dist > R and h < 45: continue
        if ymax and (not y or y > ymax): continue
        p = ring_local(poly[0], c)
        holes = [ring_local(hh, c) for hh in poly[1:]]
        for hp in holes:
            try: p = p.difference(hp)
            except Exception: pass
        tol = .3 if dist < R else 1.5
        for q in polys(p.simplify(tol, preserve_topology=True)):
            if q.area < 3: continue
            out.append([round(h * 10), y] + [ints(q.exterior)] + [ints(hh) for hh in q.interiors])
    win = sbox(-rad * 1.25, -rad * 1.25, rad * 1.25, rad * 1.25)
    land = g2l(nyLand, c).intersection(win)
    nj = g2l(njLand, c).intersection(win)
    pk = g2l(parkU, c).intersection(win).intersection(land)
    js = {'c': [lat, lon], 'r': R, 'b': out, 'land': poly_json(land, .8), 'nj': poly_json(nj, 2), 'parks': poly_json(pk, .8)}
    s = json.dumps(js, separators=(',', ':'))
    open(os.path.join(OUT, 's', sid + '.json'), 'w').write(s)
    print(sid, len(out), 'buildings', len(s) // 1024, 'KB')
