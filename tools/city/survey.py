"""Stage 2: ground outlines of every building in the 2014 NYC OTI CityGML survey.

Reads the index built by tools/scan/source.py (.cache/scan/survey.sqlite) and writes
WORK/survey.pkl: rowid, bin, doitt, wkb (ground outline, global frame), base (ft), top (m above base).
"""
import pickle
import sqlite3
import sys
import zlib
from concurrent.futures import ProcessPoolExecutor

import numpy as np
import shapely as sh
from pyproj import Transformer

from frame import KX, KZ, LAT0, LON0, SCAN, WORK

FT = 1200 / 3937
DB = SCAN / 'survey.sqlite'


def chunk(span):
    lo, hi = span
    db = sqlite3.connect(f'file:{DB}?mode=ro', uri=True)
    to_ll = Transformer.from_crs(2263, 4326, always_xy=True)
    ids, bins, doitts, bases, tops, rings, owner = [], [], [], [], [], [], []
    for rowid, bin_id, doitt, blob in db.execute('SELECT rowid,bin,doitt,faces FROM model WHERE rowid>=? AND rowid<?', (lo, hi)):
        base, top, n = None, 0, 0
        for line in zlib.decompress(blob).replace(b'\r\n', b' ').splitlines():
            k = line[:1]
            if k == b'G':
                g = np.fromstring(line[1:], sep=' ').reshape(-1, 3)
                if len(g) < 4 or not np.isfinite(g).all():
                    continue
                rings.append(g[:, :2]); owner.append(len(ids)); n += 1
                base = g[0, 2] if base is None else min(base, g[0, 2])
            elif k == b'R':
                z = np.fromstring(line[1:], sep=' ')[2::3]
                if len(z) and np.isfinite(z).all():
                    top = max(top, z.max())
        if not n:
            continue
        ids.append(rowid); bins.append(bin_id); doitts.append(doitt); bases.append(base); tops.append(max(0, (top - base) * FT))
    if not ids:
        return None
    sizes = [len(r) for r in rings]
    a = np.concatenate(rings)
    lon, lat = to_ll.transform(a[:, 0], a[:, 1])
    a = np.c_[(lon - LON0) * KX, -(lat - LAT0) * KZ]
    polys = []
    start = 0
    for s in sizes:
        polys.append(sh.Polygon(a[start:start + s])); start += s
    polys = sh.make_valid(np.array(polys, dtype=object))
    owner = np.array(owner)
    out = []
    order = np.argsort(owner, kind='stable')
    cuts = np.searchsorted(owner[order], np.arange(len(ids) + 1))
    for i in range(len(ids)):
        ps = polys[order[cuts[i]:cuts[i + 1]]]
        g = ps[0] if len(ps) == 1 else sh.union_all(ps)
        out.append(g)
    return ids, bins, doitts, bases, tops, sh.to_wkb(np.array(out, dtype=object))


def main():
    db = sqlite3.connect(f'file:{DB}?mode=ro', uri=True)
    n = db.execute('SELECT max(rowid) FROM model').fetchone()[0]
    spans = [(i, i + 20000) for i in range(1, n + 1, 20000)]
    R = dict(rowid=[], bin=[], doitt=[], base=[], top=[], wkb=[])
    with ProcessPoolExecutor(9) as ex:
        for k, res in enumerate(ex.map(chunk, spans)):
            if res:
                for key, v in zip(R, res):
                    R[key].extend(v)
            if k % 10 == 0:
                print(k, len(spans), len(R['rowid']), flush=True)
    R = {k: np.array(v, dtype=object if k in ('wkb',) else None) for k, v in R.items()}
    pickle.dump(R, open(WORK / 'survey.pkl', 'wb'), protocol=5)
    print('saved', len(R['rowid']))


if __name__ == '__main__':
    main()
