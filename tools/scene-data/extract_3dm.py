"""Extract building footprint, roof and facade polylines from the NYC DCP 3D model (.3dm per
community district) into compact pickles of lon/lat/z(metres).
Usage: python3 -I tools/scene-data/extract_3dm.py <dir with nyc_3dmodel_*.zip>"""
import sys, os, glob, zipfile, pickle, numpy as np, rhino3dm
from pyproj import Transformer
D = sys.argv[1]
tr = Transformer.from_crs('EPSG:2263', 'EPSG:4326', always_xy=True)
FT = 0.3048006096
for z in sorted(glob.glob(os.path.join(D, '*.zip'))):
    name = os.path.basename(z)[:-4]
    out = os.path.join(D, name + '.pkl')
    if os.path.exists(out): continue
    with zipfile.ZipFile(z) as zf:
        member = next(n for n in zf.namelist() if n.lower().endswith('.3dm'))
        zf.extract(member, D)
    path = os.path.join(D, member)
    m = rhino3dm.File3dm.Read(path)
    L = {i: l.FullPath for i, l in enumerate(m.Layers)}
    want = {'Buildings::Building_FootPrint': 'fp', 'Buildings::Building_RoofTop': 'roof', 'Buildings::Building_Facade': 'fac'}
    res = {k: [] for k in want.values()}
    for o in m.Objects:
        k = want.get(L.get(o.Attributes.LayerIndex))
        if not k: continue
        g = o.Geometry
        if not hasattr(g, 'PointCount') or g.PointCount < 3: continue
        res[k].append(np.array([[g.Point(i).X, g.Point(i).Y, g.Point(i).Z] for i in range(g.PointCount)], dtype=np.float64))
    for k, polys in res.items():
        if not polys: continue
        allp = np.concatenate(polys); lon, lat = tr.transform(allp[:, 0], allp[:, 1])
        allp[:, 0], allp[:, 1], allp[:, 2] = lon, lat, allp[:, 2] * FT
        o = 0; conv = []
        for p in polys: conv.append(allp[o:o + len(p)].copy()); o += len(p)
        res[k] = conv
    pickle.dump(res, open(out, 'wb'))
    os.remove(path)
    print(name, {k: len(v) for k, v in res.items()}, flush=True)
