"""Times Square: what the district adds to the generic OpenStreetMap layers (see osm.py): the plaza strips of
Broadway, Duffy Square, the building faces that look onto the bowtie (where the signs hang), theatre fronts,
One Times Square, the TKTS booth under the red steps, and the driving lines of Seventh Avenue and the streets."""
import math

AT = (40.758, -73.9855)               # the crossing of Broadway and Seventh Avenue at 45th Street
BBOX = '40.7535,-73.9910,40.7630,-73.9810'
WINDOW = (-190, -300, 190, 300)
TITLE = 'Times Square'

GRID = .506                           # Manhattan's grid against north (lib.js)
UP, EAST = (math.sin(GRID), -math.cos(GRID)), (math.cos(GRID), math.sin(GRID))
toEU = lambda x, z: (x * EAST[0] + z * EAST[1], x * UP[0] + z * UP[1])
eB = lambda u: -43 - .234 * (u - 150)          # Broadway's line through the bowtie, e at u
HALF = 7.6                            # half the width of Broadway's old roadbed, now plaza


def pip(x, z, r):
    c = False
    for i in range(len(r)):
        a, b = r[i], r[i - 1]
        if (a[1] > z) != (b[1] > z) and x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]: c = not c
    return c


def chain(ways):
    """Join way pieces end to end, in their direction of travel."""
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
    flat, W = osm.flat, WINDOW
    inwin = lambda p: W[0] <= p[0] <= W[2] and W[1] <= p[1] <= W[3]
    blds = [w for w in osm.ways if 'building' in w['t'] and w['closed']]
    for w in blds:
        r = w['g'][:-1]; w['r'] = r
        w['bb'] = (min(p[0] for p in r), min(p[1] for p in r), max(p[0] for p in r), max(p[1] for p in r))
    def built(x, z, skip=None):
        return any(w is not skip and w['bb'][0] <= x <= w['bb'][2] and w['bb'][1] <= z <= w['bb'][3] and pip(x, z, w['r']) for w in blds)

    # ---- the plaza: Broadway's pedestrian strips, one ribbon between each pair of cross streets
    ped = [w for w in osm.ways if w['t'].get('highway') == 'pedestrian' and w['t'].get('name') == 'Broadway' and not w['closed']]
    out['plaza'] = [flat(w['g']) for w in sorted(ped, key=lambda w: w['c'][1]) if inwin(w['g'][0])]
    out['plazaHalf'] = int(HALF * 10)

    # ---- Duffy Square: the triangle between Broadway and Seventh Avenue, 46th to 47th Street
    ots = next(w for w in blds if w['t'].get('name') == 'One Times Square')
    tk = min((w for w in blds if math.dist(w['c'], (48, -123)) < 25), key=lambda w: math.dist(w['c'], (48, -123)))
    out['ots'] = [1106, flat(ots['r'])]                     # 363 ft to the roof
    out['tkts'] = flat(tk['r'])
    steps = next(w for w in osm.ways if w['t'].get('name') == 'Times Square Red Steps')
    out['redsteps'] = flat(steps['g'])
    out['art'] = flat(sorted(n['p'] for n in osm.nodes if n['t'].get('tourism') == 'artwork' and math.dist(n['p'], tk['c']) < 60))

    # ---- the city's own lots (NYC building footprints as the shared city serves them, with the years each stood):
    # tools/districts/times_city.json, [height dm, built, gone, ring dm]. The signs hang on these, so a sign never
    # floats where the city shows no building that year. OpenStreetMap says which of them are theatres.
    import json, os
    city = []
    for h, y0, y1, ring in json.load(open(os.path.join(os.path.dirname(__file__), 'times_city.json')))['lots']:
        r = [(ring[k] / 10, ring[k + 1] / 10) for k in range(0, len(ring), 2)]
        if math.dist(r[0], r[-1]) < .05: r = r[:-1]
        city.append({'h': h / 10, 'y0': y0, 'y1': y1, 'r': r, 'c': (sum(q[0] for q in r) / len(r), sum(q[1] for q in r) / len(r)),
                     'bb': (min(q[0] for q in r), min(q[1] for q in r), max(q[0] for q in r), max(q[1] for q in r))})
    inlot = lambda l, x, z: l['bb'][0] <= x <= l['bb'][2] and l['bb'][1] <= z <= l['bb'][3] and pip(x, z, l['r'])
    # two lots share the years when one's life overlaps the other's
    together = lambda a, b: (not a['y1'] or not b['y0'] or b['y0'] < a['y1']) and (not b['y1'] or not a['y0'] or a['y0'] < b['y1'])
    blocked = lambda l, x, z: any(o is not l and together(l, o) and inlot(o, x, z) for o in city)
    theatres = [w for w in blds if w['t'].get('amenity') == 'theatre' or w['t'].get('building') == 'theatre']
    is_theatre = lambda x, z: any(w['bb'][0] <= x <= w['bb'][2] and w['bb'][1] <= z <= w['bb'][3] and pip(x, z, w['r']) for w in theatres)
    def edges(l, least):
        r = l['r']
        for i in range(len(r)):
            a, b = r[i], r[(i + 1) % len(r)]; dx, dz = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dz)
            if L < least: continue
            nx, nz = dz / L, -dx / L; mx, mz = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
            if pip(mx + nx * .5, mz + nz * .5, r): nx, nz, a, b = -nx, -nz, b, a
            yield a, b, L, nx, nz, mx, mz

    # ---- faces onto the bowtie: [height dm, theatre?, ax, az, bx, bz, built, gone], outward normal (dz, -dx)
    faces = []
    for l in city:
        if inlot(l, *ots['c']) or math.dist(l['c'], tk['c']) < 14 or l['h'] < 6: continue
        for a, b, L, nx, nz, mx, mz in edges(l, 5.5):
            px, pz = mx + nx * 6, mz + nz * 6; pe, pu = toEU(px, pz)
            lo, hi = min(eB(pu), 5) - 42, max(eB(pu), 5) + 42
            if pu < -285 or pu > 245 or pe < lo or pe > hi or blocked(l, px, pz) or blocked(l, mx + nx * 2, mz + nz * 2): continue
            faces.append([int(round(l['h'] * 10)), 1 if is_theatre(mx - nx * 3, mz - nz * 3) else 0] + flat([a, b]) + [l['y0'], l['y1']])
    out['faces'] = faces

    # ---- theatre fronts on the side streets: [x, z, nx*100, nz*100, width dm, built, gone], the longest face on open street
    marq = []
    for l in city:
        if not is_theatre(*l['c']) or not inwin(l['c']): continue
        best = None
        for a, b, L, nx, nz, mx, mz in edges(l, 8):
            if blocked(l, mx + nx * 7, mz + nz * 7) or blocked(l, mx + nx * 14, mz + nz * 14): continue
            if not best or L > best[0]: best = (L, mx, mz, nx, nz)
        if best: marq.append([int(round(best[1] * 10)), int(round(best[2] * 10)), int(round(best[3] * 100)), int(round(best[4] * 100)), int(round(min(best[0], 22) * 10)), l['y0'], l['y1']])
    out['marquees'] = marq

    # ---- driving lines, in the direction of travel: Seventh Avenue, Broadway above 47th, the cross streets
    drive = []
    for name in ('7th Avenue', 'Broadway', 'West 42nd Street', 'West 43rd Street', 'West 44th Street', 'West 45th Street', 'West 46th Street', 'West 47th Street', 'West 48th Street'):
        ws = [w for w in osm.ways if w['t'].get('name') == name and w['t'].get('highway') in ('primary', 'secondary', 'tertiary', 'residential', 'unclassified')]
        for g in chain(ws):
            g = [p for p in g if W[0] - 60 <= p[0] <= W[2] + 60 and W[1] - 60 <= p[1] <= W[3] + 60]
            if len(g) > 1 and sum(math.dist(a, b) for a, b in zip(g, g[1:])) > 120:
                lanes = max(int(osm.num(w['t'].get('lanes'))) for w in ws) or 2
                drive.append([0 if name[0] == 'W' else 1, lanes, flat(g)])
    out['drive'] = drive
    for k in ('b', 'rail', 'platforms', 'bus', 'hydrants', 'fountains', 'squares', 'areas', 'green', 'benches', 'lamps', 'bollards'): out.pop(k, None)   # the city has the buildings; the rest is not used here
    out['paths'] = [p for p in out['paths'] if p[0] == 'sidewalk']
    out['roads'] = []
    out.pop('roads')
    return out
