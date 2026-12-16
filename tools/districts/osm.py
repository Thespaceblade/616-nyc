#!/usr/bin/env python3
"""District survey data from OpenStreetMap (ODbL) -> districts/<id>-data.js

  python3 tools/districts/osm.py <id> [--at LAT,LON] [--bbox S,W,N,E] [--fetch] [--cache DIR]

<id> names the district. --at is its origin and --bbox the area to read; both may instead come from a profile,
tools/districts/<id>_profile.py (AT, BBOX, optional NODE_BBOX, WINDOW, TITLE, GENERIC, shape(osm, out)).
--fetch downloads two Overpass extracts into the cache dir (ways.json, nodes.json; default .cache-osm/<id>);
without it the files already there are used.

Output: (window.K.districtData).<id> = {...}, metres from the origin (x east, z south) as whole decimetres.
Generic layers, written unless the profile sets GENERIC = False:
  at        [lat, lon]
  b         buildings        [height dm (0 unknown), kind, levels, ring]
  roads     carriageways     [class, lanes, oneway, points]
  paths     foot lines       [kind (sidewalk|crossing|footway|pedestrian|steps), points]
  areas     pedestrian areas [surface, ring]
  squares   named squares    [ring]
  green     gardens, parks, flowerbeds: rings
  rail      [kind, layer, points];  platforms [layer, ring]
  benches, lamps, trees, entrances (subway), bollards, hydrants, signals, crossings, bus, fountains: flat x, z
A profile's shape(osm, out) then adds or replaces layers for what only that district has (a boardwalk line,
coaster tracks, the faces of a square). Geometry, kinds and heights only: no names of businesses.
"""
import importlib.util, json, math, os, sys, urllib.parse, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
SERVERS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter']


class Osm:
    def __init__(self, at, cache):
        self.lat, self.lon = at
        self.kx, self.kz = math.cos(math.radians(self.lat)) * 111320, 110574
        els = json.load(open(os.path.join(cache, 'ways.json')))['elements']
        self.ways = [e for e in els if e['type'] == 'way' and e.get('geometry')]
        self.relations = [e for e in els if e['type'] == 'relation']
        self.nodes = json.load(open(os.path.join(cache, 'nodes.json')))['elements']
        for w in self.ways:
            w['g'] = [self.xy(p) for p in w['geometry']]; w['t'] = w.get('tags', {})
            w['c'] = (sum(p[0] for p in w['g']) / len(w['g']), sum(p[1] for p in w['g']) / len(w['g']))
            w['closed'] = len(w['g']) > 3 and w['g'][0] == w['g'][-1]
        for n in self.nodes: n['p'] = self.xy(n); n['t'] = n.get('tags', {})

    def xy(self, p):
        return ((p['lon'] - self.lon) * self.kx, -(p['lat'] - self.lat) * self.kz)

    @staticmethod
    def flat(pts):
        return [int(round(v * 10)) for p in pts for v in p]

    @staticmethod
    def interp(line, x):
        """z of a west-to-east polyline at x."""
        if x <= line[0][0]: return line[0][1]
        for (a, A), (b, B) in zip(line, line[1:]):
            if x <= b: return A + (B - A) * (x - a) / (b - a) if b > a else B
        return line[-1][1]

    @staticmethod
    def num(v, d=0.0):
        try: return float(str(v).split()[0].replace(',', '.').rstrip('m'))
        except (TypeError, ValueError, IndexError): return d

    def height(self, t):
        """Height in metres from the tags, 0 when the survey does not say."""
        h = self.num(t.get('height'))
        return h if h else 0.0


def fetch(cache, bbox, node_bbox):
    os.makedirs(cache, exist_ok=True)
    q = {
        'ways.json': f'[out:json][timeout:90];(way({bbox});relation({bbox}););out body geom;',
        'nodes.json': f'[out:json][timeout:90];node({node_bbox})[~"."~"."];out body;',
    }
    for name, query in q.items():
        for attempt in range(6):
            try:
                req = urllib.request.Request(SERVERS[attempt % len(SERVERS)], urllib.parse.urlencode({'data': query}).encode(), {'User-Agent': 'district-builder/1.0'})
                with urllib.request.urlopen(req, timeout=180) as r: data = r.read()
                json.loads(data); open(os.path.join(cache, name), 'wb').write(data); break
            except Exception as e:      # a busy server answers with an HTML page: try the next one
                print('retry', name, e)
        else:
            sys.exit('could not fetch ' + name)


def building_kind(t):
    b, a = t.get('building'), t.get('amenity')
    if a in ('theatre', 'cinema') or b == 'theatre': return 'theatre'
    if t.get('tourism') in ('hotel', 'motel', 'hostel') or b == 'hotel': return 'hotel'
    if b in ('train_station', 'transportation') or a == 'bus_station': return 'station'
    if b in ('church', 'cathedral') or a == 'place_of_worship': return 'church'
    if b in ('apartments', 'residential', 'house'): return 'homes'
    if b in ('office', 'commercial'): return 'office'
    if b == 'retail' or t.get('shop'): return 'shop'
    if b == 'roof': return 'roof'
    if a in ('restaurant', 'fast_food', 'cafe', 'bar', 'pub'): return 'food'
    if b in ('school', 'college', 'university', 'library', 'fire_station', 'hospital') or a in ('school', 'library', 'police', 'fire_station'): return 'civic'
    if b == 'construction': return 'site'
    return 'b'


def generic(osm, out):
    flat, t_of = osm.flat, (lambda w, k: w['t'].get(k))
    out['b'] = [[int(round(osm.height(w['t']) * 10)), building_kind(w['t']), int(osm.num(t_of(w, 'building:levels'))), flat(w['g'][:-1])]
                for w in osm.ways if 'building' in w['t'] and w['closed']]
    motor = ('motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'living_street', 'service')
    def oneway(t): return {'yes': 1, '-1': -1}.get(t.get('oneway'), 0)
    out['roads'] = [[t_of(w, 'highway'), int(osm.num(t_of(w, 'lanes'))), oneway(w['t']), flat(w['g'])]
                    for w in osm.ways if t_of(w, 'highway') in motor and not t_of(w, 'tunnel') and t_of(w, 'area') != 'yes']
    def path_kind(t):
        h = t.get('highway')
        if h == 'steps': return 'steps'
        if h == 'pedestrian': return 'pedestrian'
        return t.get('footway') if t.get('footway') in ('sidewalk', 'crossing') else 'footway'
    out['paths'] = [[path_kind(w['t']), flat(w['g'])] for w in osm.ways
                    if t_of(w, 'highway') in ('footway', 'pedestrian', 'steps') and t_of(w, 'area') != 'yes' and not w['closed'] and not t_of(w, 'tunnel') and t_of(w, 'indoor') != 'yes' and osm.num(t_of(w, 'layer')) >= 0]
    out['areas'] = [[t_of(w, 'surface') or '', flat(w['g'][:-1])] for w in osm.ways if w['closed'] and t_of(w, 'highway') in ('pedestrian', 'footway') and (t_of(w, 'area') == 'yes' or t_of(w, 'highway') == 'pedestrian')]
    out['squares'] = [flat(w['g'][:-1]) for w in osm.ways if w['closed'] and t_of(w, 'place') == 'square']
    out['green'] = [flat(w['g'][:-1]) for w in osm.ways if w['closed'] and (t_of(w, 'leisure') in ('garden', 'park') or t_of(w, 'landuse') in ('flowerbed', 'grass'))]
    out['rail'] = [[t_of(w, 'railway'), int(osm.num(t_of(w, 'layer'))), flat(w['g'])] for w in osm.ways if t_of(w, 'railway') in ('subway', 'rail', 'light_rail', 'tram')]
    out['platforms'] = [[int(osm.num(t_of(w, 'layer'))), flat(w['g'][:-1])] for w in osm.ways if w['closed'] and t_of(w, 'railway') == 'platform']
    def pts(test): return flat(sorted(n['p'] for n in osm.nodes if test(n['t'])))
    out['benches'] = pts(lambda t: t.get('amenity') == 'bench')
    out['lamps'] = pts(lambda t: t.get('highway') == 'street_lamp')
    out['trees'] = pts(lambda t: t.get('natural') == 'tree')
    out['entrances'] = pts(lambda t: t.get('railway') == 'subway_entrance')
    out['bollards'] = pts(lambda t: t.get('barrier') == 'bollard')
    out['hydrants'] = pts(lambda t: t.get('emergency') == 'fire_hydrant')
    out['signals'] = pts(lambda t: t.get('highway') == 'traffic_signals')
    out['crossings'] = pts(lambda t: t.get('highway') == 'crossing')
    out['bus'] = pts(lambda t: t.get('highway') == 'bus_stop')
    out['fountains'] = pts(lambda t: t.get('amenity') == 'fountain')


def clip(out, win):
    x0, z0, x1, z1 = [v * 10 for v in win]
    def mid(f): return (sum(f[0::2]) / (len(f) / 2), sum(f[1::2]) / (len(f) / 2))
    def keep(f): x, z = mid(f); return x0 <= x <= x1 and z0 <= z <= z1
    for k, v in list(out.items()):
        if k == 'at' or not v: continue
        if isinstance(v[0], int): out[k] = [c for i in range(0, len(v), 2) if x0 <= v[i] <= x1 and z0 <= v[i + 1] <= z1 for c in v[i:i + 2]]
        elif isinstance(v[0][-1], list): out[k] = [r for r in v if keep(r[-1])]
        else: out[k] = [r for r in v if keep(r)]


def main():
    argv = sys.argv[1:]
    if not argv or argv[0].startswith('-'): sys.exit(__doc__)
    did, opt = argv[0], {}
    i = 1
    while i < len(argv):
        if argv[i] == '--fetch': opt['fetch'] = True; i += 1
        elif argv[i] in ('--at', '--bbox', '--cache') and i + 1 < len(argv): opt[argv[i][2:]] = argv[i + 1]; i += 2
        else: sys.exit('unknown argument ' + argv[i] + '\n' + __doc__)
    prof, path = None, os.path.join(HERE, did + '_profile.py')
    if os.path.exists(path):
        spec = importlib.util.spec_from_file_location(did + '_profile', path); prof = importlib.util.module_from_spec(spec); spec.loader.exec_module(prof)
    at = tuple(float(v) for v in opt['at'].split(',')) if 'at' in opt else getattr(prof, 'AT', None)
    bbox = opt.get('bbox') or getattr(prof, 'BBOX', None)
    if not at or not bbox: sys.exit('need --at and --bbox (or a profile that gives AT and BBOX)')
    cache = opt.get('cache') or os.path.join(HERE, '..', '..', '.cache-osm', did)
    if opt.get('fetch'): fetch(cache, bbox, getattr(prof, 'NODE_BBOX', bbox))
    osm = Osm(at, cache)
    out = {'at': list(at)}
    if getattr(prof, 'GENERIC', True):
        generic(osm, out)
        win = getattr(prof, 'WINDOW', None)       # (x0, z0, x1, z1) metres: keep only what lies about the district
        if win: clip(out, win)
    if prof and hasattr(prof, 'shape'): out = prof.shape(osm, out) or out
    js = json.dumps(out, separators=(',', ':'))
    title = getattr(prof, 'TITLE', did)
    with open(os.path.join(HERE, '..', '..', 'districts', did + '-data.js'), 'w') as f:
        f.write(f'// 616 NYC | {title} district survey. Geometry from OpenStreetMap contributors (ODbL), extracted by\n'
                f'// tools/districts/osm.py. Whole decimetres from the district origin, x east, z south.\n'
                f'(window.K.districtData = window.K.districtData || {{}}).{did} = {js};\n')
    print({k: (len(v) if hasattr(v, '__len__') else v) for k, v in out.items()}, len(js))


if __name__ == '__main__':
    main()
