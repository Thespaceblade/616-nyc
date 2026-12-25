"""Add NYC Parks street trees (Forestry Tree Points, hn5i-inap) to each scene file as
D.tr = flat [x_dm, z_dm, dbh_in, genus_index, ...] and D.trg = genus names.
Usage: python3 -I tools/scene-data/fetch_trees.py [scene ...]"""
import json, math, os, sys, urllib.parse, urllib.request, glob
KZ = 110574.0
HERE = os.path.dirname(os.path.abspath(__file__)); S = os.path.join(HERE, '..', '..', 'data', 's')
want = set(sys.argv[1:])
for f in sorted(glob.glob(os.path.join(S, '*.json'))):
    sid = os.path.basename(f)[:-5]
    if want and sid not in want: continue
    D = json.load(open(f)); c, r = D['c'], D['r'] + 60
    q = {'$select': 'location,dbh,genusspecies,tpstructure', '$where': f"within_circle(location,{c[0]},{c[1]},{r}) AND tpstructure not in ('Retired','Stump')", '$limit': '50000'}
    rows = json.load(urllib.request.urlopen('https://data.cityofnewyork.us/resource/hn5i-inap.json?' + urllib.parse.urlencode(q), timeout=120))
    genus, tr = [], []
    for t in rows:
        try: lon, lat = t['location']['coordinates']
        except Exception: continue
        g = (t.get('genusspecies') or 'unknown').split(' ')[0].lower()
        if g not in genus: genus.append(g)
        x = (lon - c[1]) * math.cos(math.radians(c[0])) * 111320.0; z = -(lat - c[0]) * KZ
        tr += [round(x * 10), round(z * 10), int(float(t.get('dbh') or 6)), genus.index(g)]
    D['tr'], D['trg'] = tr, genus
    json.dump(D, open(f, 'w'), separators=(',', ':'))
    print(sid, len(tr) // 4, 'trees', len(genus), 'genera')
