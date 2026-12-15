"""Stage 3: join the 2014 survey to today's footprints, citywide.

For every footprint: the survey buildings that model it (owner), or the survey complex it was
subdivided from (child). Survey buildings with no surviving footprint become "gone" records:
standing in 2014, demolished since. Rules follow tools/scan/scan.py.

Output WORK/match.pkl: owner (list of (score, survey index) per footprint), child (survey index or -1),
gone (survey indices), gone_until (year each was last standing), top (model height per footprint, m).
"""
import pickle
import sys
from collections import defaultdict

import numpy as np
import shapely as sh

from frame import WORK

SHIFT = (0.12, 0.91)  # median footprint -> survey offset (m), from tools/scan


def ids(a, b):
    """BIN and DOITT_ID swap columns between delivery areas. Compare as sets."""
    return {v for v in (a, b) if v and not v.endswith('000000')}


def main():
    T = pickle.load(open(WORK / 'table.pkl', 'rb'))
    S = pickle.load(open(WORK / 'survey.pkl', 'rb'))
    lots = sh.from_wkb(T['wkb'])
    lots_s = sh.transform(lots, lambda a: a + SHIFT)
    surv = sh.from_wkb(S['wkb'])
    sarea, larea = sh.area(surv), sh.area(lots_s)
    tree = sh.STRtree(lots_s)
    si, li = tree.query(surv, predicate='intersects')
    print('pairs', len(si), flush=True)
    inter = np.zeros(len(si))
    step = 400000
    for k in range(0, len(si), step):
        inter[k:k + step] = sh.area(sh.intersection(surv[si[k:k + step]], lots_s[li[k:k + step]]))
    keep = inter >= 1
    si, li, inter = si[keep], li[keep], inter[keep]
    y = T['y']
    lid = [ids(a, b) for a, b in zip(T['bin'], T['doitt'])]
    sid = [ids(a, b) for a, b in zip(S['bin'], S['doitt'])]
    owner = defaultdict(list)
    child = np.full(len(lots), -1)
    gone, until = [], []
    order = np.argsort(si, kind='stable')
    si, li, inter = si[order], li[order], inter[order]
    cuts = np.searchsorted(si, np.arange(len(surv) + 1))
    old_cover = np.zeros(len(surv))
    for s in range(len(surv)):
        a, b = cuts[s], cuts[s + 1]
        best, own, kids, newer = 0, None, [], []
        for k in range(a, b):
            i, area = li[k], inter[k]
            same = bool(sid[s] & lid[i])
            if y[i] > 2014 and not same:
                newer.append(y[i])
                continue
            old_cover[s] += area
            if area < 0.64 * sarea[s]:
                if area > 0.89 * larea[i] and y[i] <= 2014:
                    kids.append(i)
                continue
            score = area / (sarea[s] + larea[i] - area) + 0.2 * same
            if score > best:
                best, own = score, i
        if own is not None:
            owner[own].append((best, s))
        elif kids:
            for i in kids:
                child[i] = s
        elif old_cover[s] < 0.3 * sarea[s] and sarea[s] >= 12 and S['top'][s] >= 2.5:
            gone.append(s)
            until.append(max(2014, min(newer) - 2) if newer else 2018)
    print('owners', len(owner), 'children', int((child >= 0).sum()), 'gone', len(gone), flush=True)
    pickle.dump(dict(owner=dict(owner), child=child, gone=np.array(gone), until=np.array(until)),
                open(WORK / 'match.pkl', 'wb'), protocol=5)


if __name__ == '__main__':
    main()
