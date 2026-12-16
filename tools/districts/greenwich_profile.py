"""Greenwich Village round 177A Bleecker Street: what the district adds to the generic OpenStreetMap layers (see
osm.py). The city's own lots that front Bleecker Street from Seventh Avenue South to LaGuardia Place, the side
streets for half a block either way, and Father Demo Square (greenwich_city.json: the shared city's building
footprints and roadbed, dumped once from the page), each with the edges that face a street; what trades on those
fronts (OpenStreetMap's cafes, bars and restaurants, by kind only, no names); Bleecker's kerbs for parked cars;
Washington Square Park (paths, lawns, fountain, arch, trees, benches, lamps, statues) and Father Demo Square."""
import json, math, os

AT = (40.7300, -74.0003)
BBOX = '40.7262,-74.0052,40.7338,-73.9955'
WINDOW = (-470, -470, 470, 470)
TITLE = 'Greenwich Village'
HERE = os.path.dirname(os.path.abspath(__file__))
SANCTUM = (2126804465, 2127263221)        # 177 and 175 Bleecker: the MCU registry's lots (mcu-sites.js), never the district's
SIDE = ('MacDougal Street', 'Sullivan Street', 'Thompson Street', 'Carmine Street', 'Cornelia Street', 'Jones Street', 'Leroy Street', 'Morton Street',
        'Minetta Street', 'Minetta Lane', 'Downing Street', 'LaGuardia Place', '6th Avenue', '7th Avenue South', 'Barrow Street')


def pip(x, z, r):
    c = False
    for i in range(len(r)):
        a, b = r[i], r[i - 1]
        if (a[1] > z) != (b[1] > z) and x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]: c = not c
    return c


def seg_d(p, a, b):
    dx, dz = b[0] - a[0], b[1] - a[1]; L2 = dx * dx + dz * dz or 1e-9
    t = max(0, min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / L2))
    return math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dz * t)


def line_d(p, line): return min(seg_d(p, a, b) for a, b in zip(line, line[1:]))


def chain(ways):
    left = [list(w['g']) for w in ways]; out = []
    while left:
        line = left.pop(0); grew = True
        while grew:
            grew = False
            for i, g in enumerate(left):
                if math.dist(g[0], line[-1]) < .5: line += g[1:]; left.pop(i); grew = True; break
                if math.dist(g[-1], line[0]) < .5: line = g[:-1] + line; left.pop(i); grew = True; break
        out.append(line)
    return out


def cut(line, keep):
    """The pieces of a polyline whose points pass keep()."""
    out, cur = [], []
    for p in line:
        if keep(p): cur.append(p)
        else:
            if len(cur) > 1: out.append(cur)
            cur = []
    if len(cur) > 1: out.append(cur)
    return out


def shape(osm, out):
    flat = osm.flat
    city = json.load(open(os.path.join(HERE, 'greenwich_city.json')))
    pts = lambda f: [(f[i] / 10, f[i + 1] / 10) for i in range(0, len(f), 2)]
    roads = [[pts(r) for r in p] for p in city['road']]
    for p in roads: p.append((min(q[0] for q in p[0]), min(q[1] for q in p[0]), max(q[0] for q in p[0]), max(q[1] for q in p[0])))
    def on_road(x, z):
        for p in roads:
            bb = p[-1]
            if bb[0] <= x <= bb[2] and bb[1] <= z <= bb[3] and pip(x, z, p[0]) and not any(pip(x, z, h) for h in p[1:-1]): return True
        return False
    named = lambda n: [w for w in osm.ways if w['t'].get('name') == n and w['t'].get('highway') in ('primary', 'secondary', 'tertiary', 'residential', 'unclassified')]

    # ---- Bleecker Street, Seventh Avenue South to LaGuardia Place, west to east
    bl = max(chain(named('Bleecker Street')), key=len)
    if bl[0][0] > bl[-1][0]: bl.reverse()
    bl = [p for p in bl if p[1] > -262 and p[0] < 232]
    out['bleecker'] = flat(bl)
    sides = []
    for n in SIDE:
        for g in chain(named(n)):
            for piece in cut(g, lambda p: line_d(p, bl) < 75): sides.append(piece)

    # ---- the lots that front those streets, and which of their edges face a street
    lots = []
    for pid, h, eave, built, gone, ring in city['lots']:
        if pid in SANCTUM or h < 30: continue
        r = pts(ring); n = len(r)
        area = sum(r[i][0] * r[(i + 1) % n][1] - r[(i + 1) % n][0] * r[i][1] for i in range(n)) / 2
        faces, mine = [], False               # towers and whole-block buildings stay the city's (see the test below)
        for i in range(n):
            a, b = r[i], r[(i + 1) % n]; L = math.dist(a, b)
            if L < 3.2: continue
            ex, ez = (b[0] - a[0]) / L, (b[1] - a[1]) / L
            nx, nz = (ez, -ex) if area > 0 else (-ez, ex)          # outward
            m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
            if not any(on_road(m[0] + nx * d, m[1] + nz * d) for d in (4, 6, 8, 10)): continue
            if any(pip(m[0] + nx * d, m[1] + nz * d, q) for d in (1.5, 3) for q in [pts(l[5]) for l in near_lots(city, m)] if q is not r and q != r): continue
            faces.append(i)
            if line_d(m, bl) < 15 or any(line_d(m, s) < 11 and line_d(m, bl) < 62 for s in sides): mine = True
        if mine and abs(area) < 1500 and h <= 340: lots.append([pid, h, eave if 30 < eave < h else h, built, gone, ring, faces])
    out['lots'] = lots

    # ---- what trades there (kind only): 1 cafe, 2 bar, 3 restaurant, 4 quick food, 5 shop
    kinds = {'cafe': 1, 'ice_cream': 1, 'bar': 2, 'pub': 2, 'nightclub': 2, 'restaurant': 3, 'fast_food': 4}
    rings = [pts(l[5]) for l in lots]
    def by_lot(p): return any(min(seg_d(p, r[i], r[(i + 1) % len(r)]) for i in range(len(r))) < 6 or pip(p[0], p[1], r) for r in rings)
    trade = []
    for nd in osm.nodes:
        t = nd['t']; k = kinds.get(t.get('amenity')) or (5 if t.get('shop') else 0)
        if k and by_lot(nd['p']): trade += [k, int(round(nd['p'][0] * 10)), int(round(nd['p'][1] * 10))]
    out['trade'] = trade

    # ---- Bleecker's kerbs (the edge of the roadbed either side of the centreline), for parked cars
    kerbs = [[], []]
    for a, b in zip(bl, bl[1:]):
        L = math.dist(a, b); ex, ez = (b[0] - a[0]) / L, (b[1] - a[1]) / L
        for s in range(int(L // 4) + 1):
            p = (a[0] + ex * s * 4, a[1] + ez * s * 4)
            for side, sg in ((0, 1), (1, -1)):
                nx, nz = ez * sg, -ex * sg; d = 1.0
                while d < 9 and on_road(p[0] + nx * d, p[1] + nz * d): d += .25
                kerbs[side] += [int(round((p[0]) * 10)), int(round(p[1] * 10)), int(round(d * 10)) if d < 9 else 0]
    out['kerbs'] = kerbs

    # ---- driving lines: [class (1 avenue, 0 street), lanes, points]
    drive = []
    for n, cls, lanes in (('Bleecker Street', 0, 1), ('6th Avenue', 1, 3), ('7th Avenue South', 1, 3), ('MacDougal Street', 0, 1), ('Sullivan Street', 0, 1),
                          ('Thompson Street', 0, 1), ('Carmine Street', 0, 1), ('West 3rd Street', 0, 1), ('West 4th Street', 0, 1), ('Washington Square South', 0, 1),
                          ('Washington Square North', 0, 1), ('West Houston Street', 1, 2)):
        for g in chain(named(n)):
            g = [p for p in g if abs(p[0]) < 440 and abs(p[1]) < 440]
            if len(g) > 1 and sum(math.dist(a, b) for a, b in zip(g, g[1:])) > 90: drive.append([cls, lanes, flat(g)])
    out['drive'] = drive
    walk_ok = lambda p: line_d(p, bl) < 70 or (40 < p[0] < 400 and -250 < p[1] < 60)
    out['paths'] = [p for p in out['paths'] if p[0] == 'sidewalk' and walk_ok((p[1][0] / 10, p[1][1] / 10))]

    # ---- Washington Square Park and Father Demo Square
    def park(name, pad=0):
        w = next(w for w in osm.ways if w['t'].get('name') == name and w['closed']); ring = w['g'][:-1]
        inside = lambda p: pip(p[0], p[1], ring)
        d = {'ring': flat(ring)}
        d['beds'] = [flat(q['g'][:-1]) for q in osm.ways if q['closed'] and q is not w and (q['t'].get('leisure') == 'garden' or q['t'].get('landuse') in ('grass', 'flowerbed')) and inside(q['c']) and len(q['g']) > 6]
        d['pools'] = [flat(q['g'][:-1]) for q in osm.ways if q['closed'] and q['t'].get('amenity') == 'fountain' and inside(q['c'])]
        d['fenced'] = [flat(q['g'][:-1]) for q in osm.ways if q['closed'] and q['t'].get('leisure') in ('playground', 'dog_park') and inside(q['c'])]
        node = lambda test: flat(sorted(n['p'] for n in osm.nodes if test(n['t']) and inside(n['p'])))
        d['trees'] = node(lambda t: t.get('natural') == 'tree')
        d['benches'] = node(lambda t: t.get('amenity') == 'bench')
        d['lamps'] = node(lambda t: t.get('highway') == 'street_lamp')
        d['tables'] = node(lambda t: t.get('leisure') == 'picnic_table' or t.get('sport') == 'chess')
        return d
    wsp = park('Washington Square Park')
    arch = next(w for w in osm.ways if w['t'].get('name') == 'Washington Square Arch')
    wsp['arch'] = flat(arch['g'][:-1])
    wsp['statues'] = flat([n['p'] for n in osm.nodes if n['t'].get('name') in ('Giuseppe Garibaldi', 'Alexander Lyman Holley Monument')])
    out['square'] = wsp
    out['demo'] = park('Father Demo Square')
    for k in ('b', 'roads', 'rail', 'platforms', 'hydrants', 'fountains', 'squares', 'areas', 'green', 'benches', 'bollards', 'crossings', 'lamps', 'trees', 'entrances', 'signals', 'bus'): out.pop(k, None)
    return out


_grid = {}
def near_lots(city, m):
    """City lots about a point (a coarse grid over their first corners)."""
    if not _grid:
        for l in city['lots']:
            f = l[5]; xs, zs = f[0::2], f[1::2]
            for gx in range(min(xs) // 400, max(xs) // 400 + 1):
                for gz in range(min(zs) // 400, max(zs) // 400 + 1): _grid.setdefault((gx, gz), []).append(l)
    return _grid.get((int(m[0] * 10) // 400, int(m[1] * 10) // 400), [])
