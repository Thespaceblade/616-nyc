"""Stage 1: one citywide building table from NYC Building Footprints (5zhs-2jue).

Input  WORK/fp/f*.json   pages of bin,doitt_id,height_roof,construction_year,ground_elevation,g
Output WORK/table.pkl    one row per polygon part: wkb (global frame), h (m), year, bin, doitt,
                         px, pz (reference point), w, d, ang (oriented box, as the overview uses)
"""
import glob
import json
import math
import pickle
import sys
from concurrent.futures import ProcessPoolExecutor

import numpy as np
import shapely as sh
from shapely.geometry import shape

from frame import KX, KZ, LAT0, LON0, OFF, WORK

FT = 0.3048


def page(path):
    rows = json.load(open(path))
    geoms, meta = [], []
    for r in rows:
        g = r.get('g'); h = float(r.get('height_roof') or 0) * FT
        if not g or h < 1.8:
            continue
        try:
            geoms.append(shape(g))
        except Exception:
            continue
        meta.append((h, int(float(r.get('construction_year') or 0)), r.get('bin') or '', r.get('doitt_id') or '',
                     float(r.get('ground_elevation') or 0) * FT))
    geoms = np.array(geoms, dtype=object)
    geoms = sh.transform(geoms, lambda a: np.c_[(a[:, 0] - LON0) * KX, -(a[:, 1] - LAT0) * KZ])
    parts, idx = sh.get_parts(geoms, return_index=True)
    keep = (sh.get_type_id(parts) == 3) & (sh.area(parts) >= 3)
    parts, idx = parts[keep], idx[keep]
    parts = sh.make_valid(parts)
    ok = sh.get_type_id(parts) == 3
    parts, idx = parts[ok], idx[ok]
    return sh.to_wkb(parts), [meta[i] for i in idx]


def main():
    files = sorted(glob.glob(str(WORK / 'fp' / 'f*.json')), key=lambda s: int(s.split('/f')[-1][:-5]))
    wkb, meta = [], []
    with ProcessPoolExecutor(8) as ex:
        for w, m in ex.map(page, files):
            wkb.extend(w); meta.extend(m)
    n = len(wkb)
    print('parts', n, flush=True)
    geoms = sh.from_wkb(np.array(wkb, dtype=object))
    mrr = sh.minimum_rotated_rectangle(geoms)
    cnt = sh.get_num_coordinates(mrr)
    co = sh.get_coordinates(mrr)
    start = np.concatenate([[0], np.cumsum(cnt)[:-1]])
    ok = cnt == 5
    q0, q1, q2 = co[np.where(ok, start, 0)], co[np.where(ok, start + 1, 0)], co[np.where(ok, start + 2, 0)]
    e1, e2 = q1 - q0, q2 - q1
    w, d = np.hypot(*e1.T), np.hypot(*e2.T)
    ang = np.arctan2(e1[:, 1], e1[:, 0]) % math.pi
    c = (q0 + q2) / 2
    cen = sh.get_coordinates(sh.centroid(geoms))
    c[~ok] = cen[~ok]
    b = sh.bounds(geoms)
    w[~ok] = (b[:, 2] - b[:, 0])[~ok]; d[~ok] = (b[:, 3] - b[:, 1])[~ok]; ang[~ok] = 0
    px = np.floor(c[:, 0]).astype(int) + OFF
    pz = np.floor(c[:, 1]).astype(int) + OFF
    T = dict(wkb=np.array(wkb, dtype=object), h=np.array([m[0] for m in meta]), y=np.array([m[1] for m in meta]),
             bin=np.array([m[2] for m in meta]), doitt=np.array([m[3] for m in meta]),
             ground=np.array([m[4] for m in meta]), px=px, pz=pz, w=w, d=d, ang=ang)
    pickle.dump(T, open(WORK / 'table.pkl', 'wb'), protocol=5)
    print('saved', n, 'x', px.min(), px.max(), 'z', pz.min(), pz.max(), 'bad mrr', int((~ok).sum()))


if __name__ == '__main__':
    main()
