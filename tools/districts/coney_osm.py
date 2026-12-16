#!/usr/bin/env python3
"""Coney Island district data from OpenStreetMap (ODbL) -> districts/coney-data.js

  python3 tools/districts/coney_osm.py [--fetch] <cache dir>

--fetch downloads two Overpass extracts into the cache dir (ways.json, nodes.json); without it
the files already there are used. Output: metres from the district origin (x east, z south),
stored as whole decimetres. Only geometry, kinds and heights are kept: no names of businesses.
"""
import json, math, os, sys, urllib.parse, urllib.request

LAT, LON = 40.5740, -73.9810          # district origin (Stillwell Avenue, mid-way to the boardwalk)
KX, KZ = math.cos(math.radians(LAT)) * 111320, 110574
BBOX = '40.5690,-73.9905,40.5790,-73.9730'
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'districts', 'coney-data.js')


def fetch(cache):
    q = {
        'ways.json': f'[out:json][timeout:90];(way({BBOX});relation({BBOX}););out body geom;',
        'nodes.json': '[out:json][timeout:90];node(40.5700,-73.9900,40.5775,-73.9735)[~"."~"."];out body;',
    }
    for name, query in q.items():
        req = urllib.request.Request('https://overpass-api.de/api/interpreter', urllib.parse.urlencode({'data': query}).encode(), {'User-Agent': 'district-builder/1.0'})
        with urllib.request.urlopen(req, timeout=180) as r, open(os.path.join(cache, name), 'wb') as f:
            f.write(r.read())


def xy(p):
    return ((p['lon'] - LON) * KX, -(p['lat'] - LAT) * KZ)


def flat(pts):
    return [int(round(v * 10)) for p in pts for v in p]


def interp(line, x):
    """z of a west-to-east polyline at x."""
    if x <= line[0][0]: return line[0][1]
    for (a, A), (b, B) in zip(line, line[1:]):
        if x <= b: return A + (B - A) * (x - a) / (b - a) if b > a else B
    return line[-1][1]


def main():
    args = [a for a in sys.argv[1:] if a != '--fetch']
    cache = args[0]
    if '--fetch' in sys.argv: fetch(cache)
    ways = [e for e in json.load(open(os.path.join(cache, 'ways.json')))['elements'] if e['type'] == 'way' and e.get('geometry')]
    nodes = json.load(open(os.path.join(cache, 'nodes.json')))['elements']
    for w in ways:
        w['g'] = [xy(p) for p in w['geometry']]; w['t'] = w.get('tags', {})
        w['c'] = (sum(p[0] for p in w['g']) / len(w['g']), sum(p[1] for p in w['g']) / len(w['g']))
    tag = lambda w, k: w['t'].get(k)

    # ---- lines that shape the ground
    walk = sorted(next(w for w in ways if tag(w, 'name') == 'Riegelmann Boardwalk' and len(w['g']) > 20)['g'])
    walk = [p for p in walk if -1060 < p[0] < 930]
    coast = sorted(p for w in ways if tag(w, 'natural') == 'coastline' for p in w['g'] if p[1] > 100 and -1000 < p[0] < 900)
    surf = sorted({(round(p[0], 1), round(p[1], 1)) for w in ways if tag(w, 'name') == 'Surf Avenue' for p in w['g']})
    surf = [p for i, p in enumerate(surf) if i == 0 or p[0] - surf[i - 1][0] > 4]
    wz, sz = (lambda x: interp(walk, x)), (lambda x: interp(surf, x))

    # ---- what the district owns: the amusement blocks south of Surf Avenue, the boardwalk frontage west to
    # West 21st Street, the beach, and the Stillwell Avenue terminal across Surf Avenue
    def mine(x, z):
        if -350 <= x <= 385 and sz(x) + 9 < z: return True
        if -660 <= x < -350 and wz(x) - 78 < z: return True
        if (x < -660 or x > 385) and -1000 < x < 900 and wz(x) - 14 < z: return True
        return False
    foot_a = [(x, sz(x) + 9) for x in range(-350, 386, 35)] + [(385, wz(385) - 14)] + [(x, wz(x) - 14) for x in (500, 700, 900)] \
        + [(900, 600), (-1000, 600)] + [(x, wz(x) - 14) for x in (-1000, -800, -660)] + [(-660, wz(-660) - 78), (-500, wz(-500) - 78), (-350, wz(-350) - 78)]
    foot_c = [(-66, -186), (30, -186), (34, -300), (16, -462), (-64, -462)]
    in_c = lambda x, z: -66 < x < 34 and -462 < z < -186

    out = {'at': [LAT, LON], 'walk': flat(walk), 'coast': flat(coast), 'surf': flat([p for p in surf if -700 < p[0] < 450]),
           'foot': [flat(foot_a), flat(foot_c)]}
    out['pier'] = flat(next(w for w in ways if tag(w, 'man_made') == 'pier' and len(w['g']) > 20)['g'][:-1])
    out['groynes'] = [flat(w['g']) for w in ways if tag(w, 'man_made') == 'groyne' and -1000 < w['c'][0] < 900]

    # ---- buildings: [height dm (0 unknown), kind, levels, ring]
    def kind(t):
        if t.get('name') == 'Parachute Jump': return 'jump'
        if t.get('building') == 'train_station': return 'shed'
        if t.get('building') == 'transportation': return 'terminal'
        if t.get('building') == 'stadium' or t.get('leisure') == 'stadium': return 'stadium'
        if t.get('amenity') == 'events_venue': return 'amphitheatre'
        if t.get('leisure') == 'sports_centre': return 'rink'
        if t.get('attraction') == 'carousel': return 'carousel'
        if t.get('attraction') == 'bumper_car': return 'bumper'
        if t.get('roller_coaster') == 'station': return 'station'
        if t.get('amenity') == 'toilets' or t.get('building') == 'toilets': return 'toilets'
        if t.get('amenity') == 'shelter': return 'shelter'
        if t.get('building') == 'roof': return 'roof'
        if t.get('shop') == 'ticket': return 'ticket'
        if t.get('amenity') in ('restaurant', 'fast_food', 'ice_cream', 'bar', 'cafe'): return 'food'
        if t.get('leisure') == 'amusement_arcade': return 'arcade'
        if t.get('shop'): return 'shop'
        return 'b'
    b = []
    for w in ways:
        if 'building' not in w['t'] or w['g'][0] != w['g'][-1]: continue
        x, z = w['c']
        if not (mine(x, z) or in_c(x, z)): continue
        h = float(tag(w, 'height') or 0); lv = int(float(tag(w, 'building:levels') or 0))
        b.append([int(round(h * 10)), kind(w['t']), lv, flat(w['g'][:-1])])
    out['b'] = b

    # ---- rides
    out['tracks'] = [[tag(w, 'name') or '', int(tag(w, 'layer') or 0), flat(w['g'])] for w in ways
                     if (tag(w, 'roller_coaster') == 'track' or tag(w, 'attraction') in ('roller_coaster', 'water_slide')) and mine(*w['c'])]
    rides = []
    for n in nodes:
        t = n['tags']; p = xy(n)
        if not mine(*p): continue
        a = t.get('attraction') or ('ride' if t.get('tourism') == 'attraction' else None)
        if a: rides.append([t.get('name', ''), a, int(float(t.get('height', 0))), int(round(p[0] * 10)), int(round(p[1] * 10))])
    for w in ways:
        a = tag(w, 'attraction')
        if a in ('amusement_ride', 'swing_carousel', 'carousel') and 'building' not in w['t'] and mine(*w['c']):
            rides.append([tag(w, 'name') or '', a, 0, int(round(w['c'][0] * 10)), int(round(w['c'][1] * 10))])
    out['rides'] = rides

    # ---- the ballpark, plazas, karts
    out['stadium'] = flat(next(w for w in ways if tag(w, 'leisure') == 'stadium' and tag(w, 'name') == 'Maimonides Park')['g'][:-1])
    out['pitch'] = flat(next(w for w in ways if tag(w, 'name') == 'Brooklyn Cyclones')['g'][:-1])
    out['gardens'] = [flat(w['g'][:-1]) for w in ways if tag(w, 'leisure') == 'garden' and mine(*w['c'])]
    out['karts'] = [flat(w['g']) for w in ways if tag(w, 'highway') == 'raceway' and mine(*w['c'])]
    out['golf'] = [flat(w['g'][:-1]) for w in ways if tag(w, 'leisure') == 'miniature_golf']
    out['walks'] = [flat(w['g']) for w in ways if tag(w, 'highway') == 'pedestrian' and mine(*w['c'])]
    out['steps'] = [flat(w['g']) for w in ways if tag(w, 'highway') == 'steps' and mine(*w['c']) and abs(w['c'][1] - wz(w['c'][0])) < 40]

    # ---- the elevated lines into Stillwell Avenue: [level, points], platforms [level, ring]
    rail = lambda w: -90 < w['c'][0] < 560 and -560 < w['c'][1] < -180
    out['rail'] = [[int(tag(w, 'layer') or 2), flat(w['g'])] for w in ways if tag(w, 'railway') == 'subway' and tag(w, 'bridge') and rail(w)]
    out['platforms'] = [[int(tag(w, 'layer') or 2), flat(w['g'][:-1])] for w in ways if tag(w, 'railway') == 'platform' and rail(w)]

    # ---- street furniture and planting
    def pts(test, lo=-1000, hi=900):
        return flat(sorted(xy(n) for n in nodes if test(n['tags']) and lo < xy(n)[0] < hi and (mine(*xy(n)) or abs(xy(n)[1] - sz(xy(n)[0])) < 16)))
    out['benches'] = pts(lambda t: t.get('amenity') == 'bench')
    out['lamps'] = pts(lambda t: t.get('highway') == 'street_lamp')
    out['trees'] = pts(lambda t: t.get('natural') == 'tree')
    out['flags'] = pts(lambda t: t.get('man_made') == 'flagpole')
    out['showers'] = pts(lambda t: t.get('amenity') in ('shower', 'drinking_water'))
    out['splash'] = pts(lambda t: t.get('fountain') == 'splash_pad')

    js = json.dumps(out, separators=(',', ':'))
    with open(OUT, 'w') as f:
        f.write('// 616 NYC | Coney Island district survey. Geometry from OpenStreetMap contributors (ODbL), extracted by\n'
                '// tools/districts/coney_osm.py. Whole decimetres from the district origin, x east, z south.\n'
                '(window.K.districtData = window.K.districtData || {}).coney = ' + js + ';\n')
    print({k: (len(v) if hasattr(v, '__len__') else v) for k, v in out.items()}, len(js))


main()
