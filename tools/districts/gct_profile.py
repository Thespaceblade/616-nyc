"""Midtown East round Grand Central: what the district adds to the generic OpenStreetMap layers (see osm.py).
The lots of the three buildings it models itself (Grand Central Terminal, the Chrysler Building, the Helmsley
Building), driving lines of the streets, sidewalks, and street furniture thinned to what stands on open pavement.
The viaduct, the facades and the towers are drawn in districts/gct.js from measurements read off this survey."""
import math

AT = (40.75272, -73.97723)            # the middle of the terminal (the battle scenes' own origin)
BBOX = '40.7495,-73.9805,40.7570,-73.9730'
WINDOW = (-300, -380, 300, 330)
TITLE = 'Grand Central'

GRID = .506
UP, EAST = (math.sin(GRID), -math.cos(GRID)), (math.cos(GRID), math.sin(GRID))
toEU = lambda x, z: (x * EAST[0] + z * EAST[1], x * UP[0] + z * UP[1])


def pip(x, z, r):
    c = False
    for i in range(len(r)):
        a, b = r[i], r[i - 1]
        if (a[1] > z) != (b[1] > z) and x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]: c = not c
    return c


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


def shape(osm, out):
    flat = osm.flat
    blds = [w for w in osm.ways if 'building' in w['t'] and w['closed']]
    for w in blds:
        r = w['g'][:-1]; w['r'] = r
        w['bb'] = (min(p[0] for p in r), min(p[1] for p in r), max(p[0] for p in r), max(p[1] for p in r))
    def built(x, z): return any(w['bb'][0] <= x <= w['bb'][2] and w['bb'][1] <= z <= w['bb'][3] and pip(x, z, w['r']) for w in blds)
    named = lambda n: next(w for w in blds if w['t'].get('name') == n)
    out['gct'] = flat(named('Grand Central Terminal')['r'])
    out['chr'] = flat(named('Chrysler Building')['r'])
    out['helm'] = flat(named('Helmsley Building')['r'])
    out['met'] = flat(named('MetLife Building')['r'])

    # within reach of the terminal, in the avenue frame (e across, u uptown)
    def near(p, e0=-175, e1=250, u0=-250, u1=262):
        e, u = toEU(*p); return e0 <= e <= e1 and u0 <= u <= u1
    def thin(pts, gap):
        keep = []
        for p in sorted(pts):
            if near(p) and not built(*p) and all(math.dist(p, q) >= gap for q in keep): keep.append(p)
        return flat(keep)
    node = lambda test: [n['p'] for n in osm.nodes if test(n['t'])]
    out['entrances'] = thin(node(lambda t: t.get('railway') == 'subway_entrance'), 14)
    out['lamps'] = thin(node(lambda t: t.get('highway') == 'street_lamp'), 24)
    out['signals'] = thin(node(lambda t: t.get('highway') == 'traffic_signals'), 30)
    out['trees'] = thin(node(lambda t: t.get('natural') == 'tree'), 6)
    out['bus'] = thin(node(lambda t: t.get('highway') == 'bus_stop'), 40)

    # driving lines, in the direction of travel: [class (1 avenue, 0 street), lanes, two-way?, points]
    drive = []
    names = ('East 42nd Street', 'Vanderbilt Avenue', 'Lexington Avenue', 'Madison Avenue', 'East 41st Street', 'East 43rd Street',
             'East 44th Street', 'East 45th Street', 'East 46th Street', 'Park Avenue')
    for name in names:
        ws = [w for w in osm.ways if w['t'].get('name') == name and w['t'].get('highway') in ('primary', 'secondary', 'tertiary', 'residential', 'unclassified')
              and not w['t'].get('bridge') and not w['t'].get('tunnel')]
        for g in chain(ws):
            g = [p for p in g if near(p, -260, 330, -330, 330)]
            if len(g) > 1 and sum(math.dist(a, b) for a, b in zip(g, g[1:])) > 110:
                lanes = max(int(osm.num(w['t'].get('lanes'))) for w in ws) or 2
                two = 0 if any(w['t'].get('oneway') == 'yes' for w in ws) else 1
                drive.append([0 if 'Street' in name else 1, lanes, two, flat(g)])
    out['drive'] = drive
    out['paths'] = [p for p in out['paths'] if p[0] == 'sidewalk' and near((p[1][0] / 10, p[1][1] / 10))]
    for k in ('b', 'roads', 'rail', 'platforms', 'hydrants', 'fountains', 'squares', 'areas', 'green', 'benches', 'bollards', 'crossings'): out.pop(k, None)
    return out
