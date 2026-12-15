"""Download NYC Planimetric roadbeds (i36f-5ih7), sidewalks (52n9-sdep) and Forestry Tree Points
(hn5i-inap) for every 2 km block that holds a detail tile. Cached in WORK/plan/."""
import json
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urlencode

from frame import DT, FT_, KX, KZ, LAT0, LON0, OFF, WORK
from region import detail_tiles

SETS = {'road': ('i36f-5ih7', 'the_geom', 'the_geom'), 'walk': ('52n9-sdep', 'the_geom', 'the_geom'),
        'tree': ('hn5i-inap', 'location', 'location,dbh,genusspecies,tpstructure')}
OUT = WORK / 'plan'
OUT.mkdir(parents=True, exist_ok=True)
M = 90


def get(job):
    kind, i, j = job
    path = OUT / f'{kind}_{i}_{j}.json'
    if path.exists():
        return
    ds, col, fields = SETS[kind]
    x0, z0, x1, z1 = i * FT_ - OFF - M, j * FT_ - OFF - M, (i + 1) * FT_ - OFF + M, (j + 1) * FT_ - OFF + M
    n, w, s, e = LAT0 - z0 / KZ, LON0 + x0 / KX, LAT0 - z1 / KZ, LON0 + x1 / KX
    rows = []
    while True:
        q = urlencode({'$select': fields, '$where': f'within_box({col},{n},{w},{s},{e})', '$order': ':id',
                       '$limit': 50000, '$offset': len(rows)})
        r = subprocess.run(['curl', '-fsS', '--retry', '5', '--max-time', '600',
                            f'https://data.cityofnewyork.us/resource/{ds}.json?{q}'], capture_output=True, check=True)
        page = json.loads(r.stdout)
        rows.extend(page)
        if len(page) < 50000:
            break
    tmp = path.with_suffix('.tmp'); tmp.write_text(json.dumps(rows)); tmp.replace(path)
    print(kind, i, j, len(rows), flush=True)


if __name__ == '__main__':
    k = FT_ // DT
    blocks = sorted({(i // k, j // k) for i, j in detail_tiles()})
    jobs = [(kind, i, j) for i, j in blocks for kind in SETS]
    print(len(blocks), 'blocks', flush=True)
    with ThreadPoolExecutor(6) as ex:
        list(ex.map(get, jobs))
    print('DONE')
