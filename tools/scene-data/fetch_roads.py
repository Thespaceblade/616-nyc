"""Download NYC Planimetric roadbed and sidewalk polygons around each scene.
Usage: python3 tools/scene-data/fetch_roads.py <workdir>   (writes <workdir>/roads/<scene>_<kind>.json)"""
import sys, os, json, urllib.request, urllib.parse, importlib.util
here = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(here, 'build_city.py')).read()
SCENES = eval(src[src.index('SCENES = {') + 9: src.index('\n}\n', src.index('SCENES = {')) + 2])
W = sys.argv[1]; os.makedirs(os.path.join(W, 'roads'), exist_ok=True)
SETS = {'road': 'i36f-5ih7', 'walk': '52n9-sdep'}
for sid, (lat, lon, R, FAR, ymax) in SCENES.items():
    for kind, ds in SETS.items():
        out = os.path.join(W, 'roads', f'{sid}_{kind}.json')
        if os.path.exists(out) and os.path.getsize(out) > 2: continue
        rows, off = [], 0
        while True:
            q = urllib.parse.urlencode({'$select': 'the_geom', '$where': f'within_circle(the_geom,{lat},{lon},{int(R * 1.15)})', '$limit': 50000, '$offset': off})
            req = urllib.request.Request(f'https://data.cityofnewyork.us/resource/{ds}.json?{q}', headers={'User-Agent': 'map-builder'})
            page = json.load(urllib.request.urlopen(req, timeout=300))
            rows += page; off += len(page)
            if len(page) < 50000: break
        json.dump(rows, open(out, 'w'))
        print(sid, kind, len(rows), flush=True)
