"""Stage 4: write the shared city into data/t/.

  d/<i>_<j>.bin  500 m detail tiles: footprints, year built / year gone, the surveyed roof and
                 wall surfaces (2014 NYC OTI CityGML), LiDAR roof forms near scene origins,
                 land, parks, roadbeds, sidewalks and street trees, all cut by tile.
  f/<i>_<j>.bin  2 km footprint tiles for the medium ring: outline, height, years.
  x/<i>_<j>.bin  4 km far tiles, citywide: every building as an oriented box plus tiered
                 measured sections for everything 40 m and taller (the skyline).
  index.json     which tiles exist, the tree genus table, sizes.

Usage: python tools/city/build.py [d] [f] [x]   (default: all)   after table.py, survey.py, match.py, fetch.py
"""
import json
import math
import multiprocessing as mp
import pickle
import sqlite3
import struct
import sys
import zlib
from collections import defaultdict
from functools import lru_cache
from pathlib import Path

import numpy as np
import shapely as sh
from shapely.geometry import Polygon, shape

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scan'))
import scan  # noqa: E402  faces, tiers
import lidar  # noqa: E402

from frame import DT, FT_, KX, KZ, LAT0, LON0, OFF, OUT, SCAN, W, WORK, XT, xz  # noqa: E402
from match import SHIFT  # noqa: E402
from region import NYC, detail_tiles, foot_tiles, land, tile_box, to_frame  # noqa: E402
from scenes import LIDAR, SCENES  # noqa: E402

TALL = 40.0
ORIGIN, SCALE = np.array([LON0, LAT0]), np.array([KX, -KZ])
SX, SZ = round(SHIFT[0] * 10), round(SHIFT[1] * 10)

T = pickle.load(open(WORK / 'table.pkl', 'rb'))
S = pickle.load(open(WORK / 'survey.pkl', 'rb'))
M = pickle.load(open(WORK / 'match.pkl', 'rb'))
N = len(T['h'])
GONE, UNTIL, OWNER, CHILD = M['gone'], M['until'], M['owner'], M['child']


def unified():
    """Footprints first, then survey-only (demolished) buildings, in the footprint frame."""
    g = sh.from_wkb(S['wkb'][GONE])
    g = sh.transform(g, lambda a: a - SHIFT)
    big = []
    for p in g:
        parts = [q for q in sh.get_parts(p) if q.geom_type == 'Polygon']
        big.append(max(parts, key=lambda q: q.area))
    g = np.array(big, dtype=object)
    mrr = sh.minimum_rotated_rectangle(g)
    co = sh.get_coordinates(mrr).reshape(-1, 5, 2)
    e1, e2 = co[:, 1] - co[:, 0], co[:, 2] - co[:, 1]
    c = (co[:, 0] + co[:, 2]) / 2
    top = np.array(T['h'], dtype=float)
    for u, parts in OWNER.items():
        t = max(S['top'][s] for _, s in parts)
        if 1.5 <= t <= 565 and not (T['y'][u] > 2014 and abs(top[u] - t) > max(2, .18 * top[u])):
            top[u] = t
    return dict(
        wkb=np.concatenate([T['wkb'], sh.to_wkb(g)]),
        h=np.concatenate([top, S['top'][GONE].astype(float)]),
        y0=np.concatenate([T['y'], np.zeros(len(g), int)]),
        y1=np.concatenate([np.zeros(N, int), UNTIL]),
        px=np.concatenate([T['px'], np.floor(c[:, 0]).astype(int) + OFF]),
        pz=np.concatenate([T['pz'], np.floor(c[:, 1]).astype(int) + OFF]),
        w=np.concatenate([T['w'], np.hypot(*e1.T)]), d=np.concatenate([T['d'], np.hypot(*e2.T)]),
        ang=np.concatenate([T['ang'], np.arctan2(e1[:, 1], e1[:, 0]) % math.pi]))


U = unified()
U['tall'] = U['h'] >= TALL
print('buildings', N, 'gone', len(GONE), 'tall', int(U['tall'].sum()), flush=True)


def group(size):
    key = (U['px'] // size) * 4096 + U['pz'] // size
    order = np.argsort(key, kind='stable')
    ks, starts = np.unique(key[order], return_index=True)
    ends = list(starts[1:]) + [len(order)]
    return {(int(k) // 4096, int(k) % 4096): order[a:b] for k, a, b in zip(ks, starts, ends)}


_db = None


def lines_of(s):
    global _db
    if _db is None:
        _db = sqlite3.connect(f'file:{SCAN / "survey.sqlite"}?mode=ro', uri=True)
    blob = _db.execute('SELECT faces FROM model WHERE rowid=?', (int(S['rowid'][s]),)).fetchone()[0]
    return zlib.decompress(blob).replace(b'\r\n', b' ').splitlines()


def shift(faces):
    for f in faces:
        f[0::3] = [v - SX for v in f[0::3]]
        f[1::3] = [v - SZ for v in f[1::3]]
    return faces


def faces(s):
    r, w = scan.faces(lines_of(s), S['base'][s], SCALE, ORIGIN)
    return shift(r), shift(w)


def geom(u):
    return sh.from_wkb(U['wkb'][u])


def spoly(s):
    return sh.transform(sh.from_wkb(S['wkb'][s]), lambda a: a - SHIFT)


def model_for(u):
    """-> (model or None, height in dm). Same acceptance rules as tools/scan/scan.py."""
    hf = round(U['h'][u] * 10) if u >= N else round(T['h'][u] * 10)
    if u >= N:
        r, w = faces(GONE[u - N])
        return ([r, w], max(max(f[2::3]) for f in r)) if r and w else (None, hf)
    lot = geom(u)
    parts = sorted(OWNER.get(u, []), reverse=True)
    if parts:
        used, roofs, walls = [], [], []
        for score, s in parts:
            p = spoly(s)
            if any(p.intersection(q).area > .2 * p.area for q in used):
                continue
            r, w = faces(s)
            if r and w:
                used.append(p); roofs += r; walls += w
        if roofs:
            cover = sh.union_all(used) if len(used) > 1 else used[0]
            h = max(max(f[2::3]) for f in roofs)
            if (cover.intersection(lot).area >= .65 * lot.area and 15 <= h <= 5650
                    and not (T['y'][u] > 2014 and abs(hf - h) > max(20, .18 * hf))):
                return [roofs, walls], h
    c = CHILD[u]
    if c >= 0:
        roofs, _ = faces(c)
        clipped = []
        for f in roofs:
            a = np.array(f).reshape(-1, 3)
            for poly in sh.get_parts(Polygon(a[:, :2] / 10).buffer(0).intersection(lot)):
                if poly.geom_type == 'Polygon' and poly.area > 1:
                    y = int(a[:, 2].max())
                    clipped.append([v for x, z in np.rint(np.array(poly.exterior.coords)[:-1] * 10).astype(int)
                                    for v in (int(x), int(z), y)])
        sections = scan.tiers(clipped, False)
        if sections:
            h = max(s[1] for s in sections)
            if abs(hf - h) <= max(65, .25 * h) and min(s[0] for s in sections) == 0:
                return [[], [], sections], h
    return None, hf


def rings(p, tol=.3, amin=1):
    q = p.simplify(tol) if tol else p
    if q.geom_type != 'Polygon' or q.is_empty:
        q = p
    return [np.rint(np.array(r.coords)[:-1] * 10).astype(int).ravel().tolist()
            for r in [q.exterior, *q.interiors] if Polygon(r).area > amin]


def polys(g, tol, amin=2):
    out = []
    g = g.simplify(tol) if tol else g
    for p in sh.get_parts(g):
        if p.geom_type == 'Polygon' and p.area >= amin:
            r = rings(p, 0)
            if r:
                out.append(r)
    return out


# ---------- LiDAR roof forms around the scene origins (as tools/scan/lidar.py)
def lidar_pass(DG):
    real = lidar.download

    def cached(url, dst):
        if not dst.exists():
            raise FileNotFoundError(dst)
        return real(url, dst)
    lidar.download = cached
    out = {}
    cx, cz = U['px'] - OFF + .5, U['pz'] - OFF + .5
    for key in LIDAR:
        lat, lon, _ = SCENES[key]
        gx, gz = xz(lon, lat)
        k = math.cos(math.radians(lat)) / math.cos(math.radians(LAT0))
        near = np.nonzero(np.hypot(cx - gx, cz - gz) < 230)[0]
        near = [u for u in near if (int(U['px'][u]) // DT, int(U['pz'][u]) // DT) in DG]

        def loc(flat, n):
            a = np.array(flat, dtype=float).reshape(-1, n)
            a[:, 0] = np.rint((a[:, 0] - gx * 10) * k); a[:, 1] -= round(gz * 10)
            return a.astype(int).ravel().tolist()

        def glob(flat):
            a = np.array(flat, dtype=float).reshape(-1, 2)
            a[:, 0] = np.rint(a[:, 0] / k + gx * 10); a[:, 1] += round(gz * 10)
            return a.astype(int).ravel().tolist()
        data = {'c': [lat, lon], 'b': [], 'm': []}
        for u in near:
            if u in out:
                m, h = [[], [], []], out[u][1]  # already enriched from a neighbouring origin: skip
            else:
                m, h = model_for(u)
            data['b'].append([h, -1 if u >= N else int(U['y0'][u]), *[loc(r, 2) for r in rings(geom(u))]])
            data['m'].append(m and [[loc(f, 3) for f in m[0]], [loc(f, 3) for f in m[1]], *m[2:]])
        try:
            n = lidar.enrich(data)
        except FileNotFoundError as e:
            print('lidar', key, 'missing', e, flush=True)
            continue
        for u, b, m in zip(near, data['b'], data['m']):
            if m and len(m) > 3 and u not in out:
                extra = [[lo, hi, *[glob(r) for r in rs]] for lo, hi, *rs in m[2]]
                out[u] = (extra, b[0], None, None)
        print('lidar', key, n, flush=True)
    return {u: v[:2] for u, v in out.items()}


# ---------- planimetrics per 2 km block
@lru_cache(8)
def plan(kind, i, j):
    path = WORK / 'plan' / f'{kind}_{i}_{j}.json'
    rows = json.loads(path.read_text()) if path.exists() else []
    if kind == 'tree':
        return rows
    g = [shape(r['the_geom']) for r in rows if r.get('the_geom')]
    g = sh.make_valid(to_frame(np.array(g, dtype=object))) if g else np.array([], dtype=object)
    return g, sh.STRtree(g)


_parks = None


def parks():
    global _parks
    if _parks is None:
        g = [shape(p['g']) for p in json.load(open(NYC / 'parks.json')) if p.get('g')]
        g = sh.make_valid(to_frame(np.array(g, dtype=object)))
        _parks = g, sh.STRtree(g)
    return _parks


_land = None


def land_parts():
    global _land
    if _land is None:
        g = sh.get_parts(land())
        _land = g, sh.STRtree(g)
    return _land


def clip(src, box, tol, amin=2):
    g, tree = src
    hit = tree.query(box, predicate='intersects')
    if not len(hit):
        return [], None
    u = sh.union_all(sh.make_valid(g[hit])).intersection(box)
    return polys(u, tol, amin), u


GENUS = {}


def detail(job):
    (i, j), idx, LID = job
    x0, z0 = (i * DT - OFF) * 10, (j * DT - OFF) * 10
    box = tile_box(i, j)
    w = W()
    w.c = [x0, z0]
    w.u(i); w.u(j); w.u(len(idx))
    idx = sorted(idx, key=lambda u: (U['pz'][u], U['px'][u], u))
    stat = defaultdict(int)
    for u in idx:
        m, h = model_for(u)
        extra = None
        if u in LID:
            extra, h = LID[u]
        rs = rings(geom(u))
        if not rs:
            rs = rings(geom(u), 0, 0)
        flag = (1 if m and (m[0] or m[1]) else 0) | (2 if (m and len(m) > 2) or extra else 0) | (4 if U['tall'][u] else 0) | (8 if u >= N else 0)
        w.u(U['px'][u]); w.u(U['pz'][u]); w.u(max(1, h)); w.u(U['y0'][u]); w.u(U['y1'][u]); w.u(flag)
        w.poly(rs)
        if flag & 1:
            w.u(len(m[0]))
            for f in m[0]:
                w.face(f)
            w.walls(m[0], m[1])
        if flag & 2:
            secs = (m[2] if m and len(m) > 2 else []) + (extra or [])
            w.u(len(secs)); w.u(1 if extra else 0)
            for lo, hi, *rr in secs:
                w.u(lo); w.u(hi); w.poly(rr)
        stat['model' if flag & 3 else 'flat'] += 1
    k = FT_ // DT
    bi, bj = i // k, j // k
    lp, lg = clip(land_parts(), box, .8)
    w.polys(lp)
    pk = []
    if lg is not None and not lg.is_empty:
        g, tree = parks()
        hit = tree.query(box, predicate='intersects')
        if len(hit):
            pk = polys(sh.union_all(g[hit]).intersection(lg), .8)
    w.polys(pk)
    for kind in ('road', 'walk'):
        w.polys(clip(plan(kind, bi, bj), box, .3)[0])
    trees = []
    for t in plan('tree', bi, bj):
        if t.get('tpstructure') in ('Retired', 'Stump'):
            continue
        try:
            lon, lat = t['location']['coordinates']
        except Exception:
            continue
        x, z = xz(lon, lat)
        if not (box.bounds[0] <= x < box.bounds[2] and box.bounds[1] <= z < box.bounds[3]):
            continue
        gen = (t.get('genusspecies') or 'unknown').split()[0].lower()
        trees.append((round(z * 10), round(x * 10), int(float(t.get('dbh') or 6)), gen))
    trees.sort()
    w.u(len(trees))
    names = sorted({t[3] for t in trees})
    w.u(len(names))
    for nme in names:
        b = nme.encode()[:40]; w.u(len(b)); w.b += b
    for z, x, dbh, gen in trees:
        w.pt(x, z); w.u(max(0, dbh)); w.u(names.index(gen))
    if not len(idx) and not lp:
        return (i, j), 0, stat
    return (i, j), w.save(OUT / 'd' / f'{i}_{j}.bin', b'NYD1'), stat


def foot(job):
    (i, j), idx = job
    x0, z0 = (i * FT_ - OFF) * 10, (j * FT_ - OFF) * 10
    idx = [u for u in idx if not U['tall'][u]]
    idx.sort(key=lambda u: (U['pz'][u] // 250, U['px'][u] // 250, U['pz'][u], U['px'][u], u))
    w = W(); w.c = [x0, z0]
    w.u(i); w.u(j); w.u(len(idx))
    for u in idx:
        rs = rings(geom(u), .7)[:1] or rings(geom(u), 0, 0)[:1]
        w.u(U['px'][u]); w.u(U['pz'][u]); w.u(max(1, round(U['h'][u] * 10))); w.u(U['y0'][u]); w.u(U['y1'][u])
        w.ring(rs[0])
    return (i, j), w.save(OUT / 'f' / f'{i}_{j}.bin', b'NYF1') if idx else 0


def far(job):
    (i, j), idx = job
    idx = sorted(idx, key=lambda u: (U['pz'][u] // 500, U['px'][u] // 500, U['pz'][u], U['px'][u], u))
    n = len(idx)
    a = np.array(idx)
    cols = [
        (U['px'][a] - i * XT).astype('<u2'), (U['pz'][a] - j * XT).astype('<u2'),
        np.minimum(65535, U['w'][a] * 4).astype('<u2'), np.minimum(65535, U['d'][a] * 4).astype('<u2'),
        np.minimum(65535, U['h'][a] * 4).astype('<u2'),
        np.minimum(255, U['ang'][a] / math.pi * 255).astype('u1'),
        np.where(U['y0'][a] > 0, np.clip(U['y0'][a] - 1799, 1, 255), 0).astype('u1'),
        np.where(U['y1'][a] > 0, np.clip(U['y1'][a] - 1799, 1, 255), 0).astype('u1'),
        U['tall'][a].astype('u1'),
    ]
    head = struct.pack('<II', n, 0)
    w = W(); w.b = bytearray(head + b''.join(c.tobytes() for c in cols))
    size = w.save(OUT / 'x' / f'{i}_{j}.bin', b'NYX1')
    # The skyline: everything 40 m and taller as nested measured sections (three levels, five
    # from 150 m); towers of 200 m and more also keep their full surveyed surfaces.
    w = W(); w.c = [(i * XT - OFF) * 10, (j * XT - OFF) * 10]
    tall = [u for u in idx if U['tall'][u]]
    w.u(i); w.u(j); w.u(len(tall))
    for u in tall:
        m, h = model_for(u)
        secs = None
        if m and m[0]:
            secs = scan.tiers(m[0], h < 1500)
            if not (secs and min(s[0] for s in secs) == 0):
                secs = None
        elif m and len(m) > 2:
            secs = m[2]
        if not secs:
            secs = [[0, h, *rings(geom(u), .6)]]
        full = bool(m and m[0] and m[1] and h >= 2000)
        w.u(U['px'][u]); w.u(U['pz'][u]); w.u(h); w.u(U['y0'][u]); w.u(U['y1'][u])
        w.u((1 if m else 0) | (2 if full else 0) | (8 if u >= N else 0))
        w.poly(rings(geom(u), .6) or rings(geom(u), 0, 0))
        w.u(len(secs))
        for lo, hi, *rr in secs:
            w.u(lo); w.u(hi); w.poly(rr)
        if full:
            w.u(len(m[0]))
            for f in m[0]:
                w.face(f)
            w.walls(m[0], m[1])
    return (i, j), size, (w.save(OUT / 's' / f'{i}_{j}.bin', b'NYS1') if tall else 0)


def main():
    want = set(sys.argv[1:]) or {'d', 'f', 'x'}
    only = None
    if 'only' in want:  # test: d only=<i>_<j>
        want.discard('only')
    index_path = OUT / 'index.json'
    index = json.loads(index_path.read_text()) if index_path.exists() else {}
    ctx = mp.get_context('fork')
    if 'd' in want:
        DG = {k: v for k, v in group(DT).items() if k in detail_tiles()}
        for k in detail_tiles():
            DG.setdefault(k, np.array([], int))
        sel = [a for a in sys.argv[1:] if '_' in a]
        if sel:
            DG = {k: v for k, v in DG.items() if f'{k[0]}_{k[1]}' in sel}
        LID = lidar_pass(DG)
        pickle.dump(LID, open(WORK / 'lidar.pkl', 'wb'))
        jobs = [(k, list(v), {u: LID[u] for u in v if u in LID}) for k, v in sorted(DG.items())]
        sizes, total = {}, defaultdict(int)
        with ctx.Pool(10) as pool:
            for n, (k, size, stat) in enumerate(pool.imap_unordered(detail, jobs, 2)):
                if size:
                    sizes[k] = size
                for a, b in stat.items():
                    total[a] += b
                if n % 50 == 0:
                    print('d', n, len(jobs), sum(sizes.values()) >> 20, 'MB', dict(total), flush=True)
        if not sel:
            index['d'] = ' '.join(f'{i}_{j}' for i, j in sorted(sizes))
            index['dBytes'] = sum(sizes.values())
        print('detail', len(sizes), 'tiles', sum(sizes.values()), dict(total), flush=True)
    if 'f' in want:
        FG = {k: list(v) for k, v in group(FT_).items() if k in foot_tiles()}
        with ctx.Pool(10) as pool:
            sizes = dict((k, s) for k, s in pool.imap_unordered(foot, sorted(FG.items())) if s)
        index['f'] = ' '.join(f'{i}_{j}' for i, j in sorted(sizes)); index['fBytes'] = sum(sizes.values())
        print('foot', len(sizes), sum(sizes.values()), flush=True)
    if 'x' in want:
        XG = {k: list(v) for k, v in group(XT).items()}
        with ctx.Pool(10) as pool:
            res = list(pool.imap_unordered(far, sorted(XG.items())))
        sizes = {k: a for k, a, b in res}; sky = {k: b for k, a, b in res if b}
        index['x'] = ' '.join(f'{i}_{j}' for i, j in sorted(sizes)); index['xBytes'] = sum(sizes.values())
        index['s'] = ' '.join(f'{i}_{j}' for i, j in sorted(sky)); index['sBytes'] = sum(sky.values())
        index['buildings'] = int(len(U['h']))
        print('far', len(sizes), sum(sizes.values()), 'skyline', len(sky), sum(sky.values()), flush=True)
    index.update(v=1, dt=DT, ft=FT_, xt=XT, off=OFF, tall=TALL)
    index_path.parent.mkdir(parents=True, exist_ok=True)
    index_path.write_text(json.dumps(index, separators=(',', ':')))


if __name__ == '__main__':
    main()
