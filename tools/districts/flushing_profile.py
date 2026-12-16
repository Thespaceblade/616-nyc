"""Flushing Meadows-Corona Park, Queens: what the district draws from OpenStreetMap (see osm.py). The heart of the
1939 and 1964 World's Fair grounds: the Unisphere and its pool, the Pool of Industry with the Fountain of the Planets,
the Fountains of the Fairs down the main mall, the park's avenues and paths, the New York State Pavilion (Tent of
Tomorrow, observation towers, Theaterama), the Queens Museum, the tennis centre (Arthur Ashe, Louis Armstrong, the
Grandstand, the outer courts), Citi Field, the 7 train's viaduct with Mets-Willets Point, the Port Washington Branch
and the parkways round the edge. Outlines, kinds and positions only: no names of businesses."""
import math

AT = (40.7495, -73.8450)
BBOX = '40.7405,-73.8545,40.7600,-73.8350'
GENERIC = False
TITLE = 'Flushing Meadows'
WIN = (-760, -1010, 800, 830)          # metres about AT: x0, z0, x1, z1


def chain(lines):
    left = [list(g) for g in lines]; out = []
    while left:
        line = left.pop(0); grew = True
        while grew:
            grew = False
            for i, g in enumerate(left):
                if math.dist(g[0], line[-1]) < .5: line += g[1:]; left.pop(i); grew = True; break
                if math.dist(g[-1], line[0]) < .5: line = g[:-1] + line; left.pop(i); grew = True; break
                if math.dist(g[-1], line[-1]) < .5: line += g[-2::-1]; left.pop(i); grew = True; break
                if math.dist(g[0], line[0]) < .5: line = g[:0:-1] + line; left.pop(i); grew = True; break
        out.append(line)
    return out


def thin(g, tol):
    """Drop points closer than tol to the last kept one (ends stay)."""
    out = [g[0]]
    for p in g[1:-1]:
        if math.dist(p, out[-1]) >= tol: out.append(p)
    out.append(g[-1]); return out


def shape(osm, out):
    flat = osm.flat
    inwin = lambda p: WIN[0] <= p[0] <= WIN[2] and WIN[1] <= p[1] <= WIN[3]
    def pieces(g):
        cur = []
        for p in g:
            if inwin(p): cur.append(p)
            else:
                if len(cur) > 1: yield cur
                cur = []
        if len(cur) > 1: yield cur
    ways = {w['id']: w for w in osm.ways}
    rel = {}
    for r in osm.relations:
        n = r.get('tags', {}).get('name')
        if n: rel[n] = [[osm.xy(p) for p in m['geometry']] for m in r.get('members', []) if m['type'] == 'way' and m.get('geometry') and m.get('role') == 'outer']
    named = lambda n: next(w for w in osm.ways if w['t'].get('name') == n and w['closed'])
    ring = lambda w: flat(w['g'][:-1])
    cen = lambda g: [int(round(sum(p[0] for p in g) / len(g) * 10)), int(round(sum(p[1] for p in g) / len(g) * 10))]

    # ---- the Unisphere and the water
    uni = named('Unisphere')
    out['unisphere'] = cen(uni['g'][:-1])
    out['pool'] = flat(thin(rel['Fountain of the Continents'][0], 2)[:-1])
    out['industry'] = flat(rel['Industry Pond'][0][:-1])
    out['planets'] = cen(named('Fountain of the Planets')['g'][:-1])
    out['fairs'] = [ring(named(n)) for n in ('Fountain of the Fairs', 'Fountain of the Fairs West', 'Fountain of the Fairs East')]
    out['water'] = [ring(w) for w in osm.ways if w['closed'] and w['t'].get('natural') == 'water' and inwin(w['c'])
                    and w['t'].get('name') not in ('Fountain of the Fairs West', 'Fountain of the Fairs East') and len(w['g']) < 200]

    # ---- avenues and paths: [kind (2 promenade, 1 path, 0 steps), points]; paved areas as rings
    walk, areas = [], []
    for w in osm.ways:
        h = w['t'].get('highway')
        if h not in ('pedestrian', 'footway', 'path', 'cycleway', 'steps') or w['t'].get('footway') in ('sidewalk', 'crossing'): continue
        if w['closed'] and (w['t'].get('area') == 'yes' or h == 'pedestrian'):
            if inwin(w['c']) and w['c'][1] > -300: areas.append(ring(w))
            continue
        for g in pieces(w['g']):
            if max(p[1] for p in g) < -300 or min(p[0] for p in g) < -520: continue          # the park proper, east of the parkway
            walk.append([2 if h == 'pedestrian' else 0 if h == 'steps' else 1, flat(thin(g, 3))])
    out['walk'], out['areas'] = walk, areas
    out['gardens'] = [ring(w) for w in osm.ways if w['closed'] and w['t'].get('leisure') == 'garden' and inwin(w['c'])]

    # ---- the New York State Pavilion, the Queens Museum
    out['tent'] = flat(thin(rel['New York State Pavillion'][0], 2)[:-1])
    out['towers'] = cen(named('Observation Towers')['g'][:-1])
    out['theater'] = ring(named('Queens Theater'))
    out['museum'] = ring(named('Queens Museum'))

    # ---- tennis
    out['ashe'] = ring(named('Arthur Ashe Stadium'))
    out['armstrong'] = ring(named('Louis Armstrong Stadium'))
    out['grandstand'] = flat(thin(named('Grandstand')['g'], 4)[:-1])
    out['courts'] = [ring(w) for w in osm.ways if w['closed'] and w['t'].get('leisure') == 'pitch' and w['t'].get('sport') == 'tennis' and inwin(w['c']) and len(w['g']) < 9]
    out['pitches'] = [[{'soccer': 1, 'softball': 2, 'baseball': 2, 'cricket': 1}.get(w['t'].get('sport'), 0), ring(w)] for w in osm.ways
                      if w['closed'] and w['t'].get('leisure') == 'pitch' and w['t'].get('sport') != 'tennis' and inwin(w['c']) and w['c'][1] > -300 and len(w['g']) < 40]

    # ---- baseball
    out['citi'] = flat(thin(named('Citi Field')['g'], 6)[:-1])

    # ---- rails: the 7 train's viaduct (running tracks, and the yard leads where they are on structure), the LIRR
    sub = [w['g'] for w in osm.ways if w['t'].get('railway') == 'subway' and w['t'].get('bridge') and w['t'].get('service') != 'yard']
    out['viaduct'] = [flat(thin(p, 12)) for g in chain(sub) for p in pieces(g) if sum(math.dist(a, b) for a, b in zip(p, p[1:])) > 60]
    lirr = [w['g'] for w in osm.ways if w['t'].get('railway') == 'rail' and not w['t'].get('service')]
    out['lirr'] = [flat(thin(p, 15)) for g in chain(lirr) for p in pieces(g) if sum(math.dist(a, b) for a, b in zip(p, p[1:])) > 120]
    out['platforms'] = [ring(w) for w in osm.ways if w['closed'] and w['t'].get('railway') == 'platform' and w['t'].get('name', '').startswith('Mets')]

    # ---- the parkways, for traffic: [lanes, points], each carriageway its own one-way line
    motor = []
    for w in osm.ways:
        if w['t'].get('highway') != 'motorway': continue
        for g in pieces(w['g']):
            if sum(math.dist(a, b) for a, b in zip(g, g[1:])) > 150: motor.append([int(osm.num(w['t'].get('lanes'), 3)), flat(thin(g, 20))])
    out['motor'] = motor

    # ---- furniture
    def nodes(test): return [v for n in osm.nodes if test(n['t']) and inwin(n['p']) and n['p'][1] > -300 for v in (int(round(n['p'][0] * 10)), int(round(n['p'][1] * 10)))]
    out['benches'] = nodes(lambda t: t.get('amenity') == 'bench')
    out['lamps'] = nodes(lambda t: t.get('highway') == 'street_lamp')
    out['flags'] = nodes(lambda t: t.get('man_made') == 'flagpole')
    out['trees'] = nodes(lambda t: t.get('natural') == 'tree')          # the city's own tree survey covers streets, not the park
    return out
