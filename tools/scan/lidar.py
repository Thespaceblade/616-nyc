"""NOAA Digital Coast distribution 9306, horizontal EPSG:6347, vertical NAVD88 m."""

import json
import math
import re
from concurrent.futures import ThreadPoolExecutor

import laspy
import numpy as np
import shapely as sh
from pyproj import Transformer
from seed import scales
from source import CACHE, DATA, download

BASE = "https://noaa-nos-coastal-lidar-pds.s3.amazonaws.com/laz/geoid18/9306/"
NY = Transformer.from_crs(4326, 2263, always_xy=True)
UTM = Transformer.from_crs(4326, 6347, always_xy=True)


def tiles(data):
    # Tile names encode the SW corner in truncated kilofeet on a 2500 ft grid.
    manifest = download(BASE + "index.html", CACHE / "laz.html").read_text()
    names = {
        s.split("_")[1].split(".")[0]: s for s in re.findall(r'href="(\d+_\d+\.copc\.laz)"', manifest)
    }
    x, y = NY.transform(*data["c"][::-1])
    for a in range(math.floor((x - 650) / 2500), math.floor((x + 650) / 2500) + 1):
        for b in range(math.floor((y - 650) / 2500), math.floor((y + 650) / 2500) + 1):
            name = names.get(f"{a * 5 // 2 % 1000}{b * 5 // 2}")
            if name:
                yield name


def fetch(name):
    print(name, flush=True)
    return download(BASE + name, CACHE / name)


if __name__ == "__main__":
    names = set()
    for path in sorted(DATA.glob("*.json")):
        data = json.loads(path.read_bytes())
        if path.stem not in ("rebirth43", "expo43", "rebirth", "ferry"):
            names.update(tiles(data))
    print(len(names), flush=True)
    with ThreadPoolExecutor(3) as pool:
        list(pool.map(fetch, sorted(names)))


def cloud(data):
    """Use only elevations and point classifications, never imagery/intensity."""
    x, y = UTM.transform(*data["c"][::-1])
    chunks = []
    for name in tiles(data):
        with laspy.CopcReader.open(download(BASE + name, CACHE / name)) as reader:
            p = reader.query(
                laspy.copc.Bounds(np.array([x - 191, y - 191]), np.array([x + 191, y + 191]))
            )
            take = ((p.classification == 1) | (p.classification == 2)) & (p.withheld == 0)
            if np.any(take):
                chunks.append(
                    np.column_stack([p.x[take], p.y[take], p.z[take], p.classification[take]])
                )
    if not chunks:
        return np.empty((0, 4))
    a = np.concatenate(chunks)
    inv = Transformer.from_crs(6347, 4326, always_xy=True)
    a[:, :2] = (np.column_stack(inv.transform(*a[:, :2].T)) - data["c"][::-1]) * scales(data["c"][0])
    return a


def blocks(points, plane, y, roof):
    """Extract raised flat clusters above a supported horizontal roof plane."""
    from scipy.ndimage import find_objects, label

    upper = points[(points[:, 2] > plane + 1.25) & (points[:, 2] < plane + 11)]
    if len(upper) < 40:
        return []
    grid = np.floor(upper[:, :2] / 0.65).astype(int)
    grid -= grid.min(axis=0)
    counts = np.zeros(grid.max(axis=0) + 1, dtype=int)
    np.add.at(counts, tuple(grid.T), 1)
    regions, _ = label(counts >= 2)
    cluster = regions[tuple(grid.T)]
    result = []
    for k, slices in enumerate(find_objects(regions), 1):
        if min(s.stop - s.start for s in slices) < 2:
            continue
        a = upper[cluster == k]
        if len(a) < 40:
            continue
        lo, h, hi = np.percentile(a[:, 2], [15, 50, 85])
        if hi - lo > 1.05:
            continue
        hull = sh.MultiPoint(a[:, :2]).minimum_rotated_rectangle
        if not 3 < hull.area < min(240, roof.area * 0.36) or len(a) < 5 * hull.area:
            continue
        if sh.minimum_clearance(hull) < 1.2 or not roof.contains(hull):
            continue
        ring = np.rint(np.array(hull.exterior.coords)[:-1] * 10).astype(int).ravel().tolist()
        result.append([y, y + round((h - plane) * 10), ring])
    return result


def enrich(data):
    """Infer relative heights locally. Only horizontal, well sampled decks qualify."""
    from scipy.spatial import cKDTree

    a = cloud(data)
    ground = a[a[:, 3] == 2]
    if not len(ground):
        return 0
    tree = cKDTree(ground[:, :2])
    # A coarse index avoids one full point cloud scan per roof.
    cell = np.floor(a[:, :2] / 10).astype(int)
    key = cell[:, 0] * 100 + cell[:, 1]
    order = key.argsort()
    keys, counts = np.unique(key, return_counts=True)
    tileset = dict(zip(keys, np.split(order, counts.cumsum()[:-1])))
    n = 0
    for i, b in enumerate(data["b"]):
        m = data["m"][i]
        if b[1] == -1 or b[1] > 2017 or b[0] < 90 or (m and len(m) > 2):
            continue
        outer = np.array(b[2]).reshape(-1, 2) / 10
        if np.linalg.norm(outer.mean(axis=0)) > 155:
            continue
        if m:
            decks = [
                (np.array(r).reshape(-1, 3)[:, :2] / 10, r[2])
                for r in m[0]
                if len(r) >= 12 and max(r[2::3]) == min(r[2::3])
            ]
        elif len(b) == 3:
            decks = [(outer, b[0])]
        else:
            continue
        extra = []
        for ring, y in decks:
            roof = sh.Polygon(ring).buffer(0)
            if roof.area < 45 or y < 90 or np.max(np.abs(ring)) > 186:
                continue
            x, z, x1, z1 = np.floor(np.array(roof.bounds) / 10).astype(int)
            idx = [
                tileset[k]
                for u in range(x, x1 + 1)
                for v in range(z, z1 + 1)
                if (k := u * 100 + v) in tileset
            ]
            if not idx:
                continue
            points = a[np.concatenate(idx)]
            points = points[sh.contains_xy(roof.buffer(-0.8), *points[:, :2].T)]
            if len(points) < 150:
                continue
            # Local grade, then require the dominant 25 cm height bin to
            # agree with the survey. Reject trees, edges and mixed returns.
            d, j = tree.query(roof.centroid.coords[0], k=100)
            if d[-1] > 100:
                continue
            grade = np.median(ground[j, 2])
            bins, counts = np.unique(np.rint(points[:, 2] * 4), return_counts=True)
            peak = bins[counts.argmax()] / 4
            surface = points[np.abs(points[:, 2] - peak) < 0.32, 2]
            if len(surface) < 0.4 * len(points) or abs(peak - grade - y / 10) > max(3, 0.045 * y / 10):
                continue
            plane = np.median(surface)
            bottom = y if m else round((plane - grade) * 10)
            extra.extend(blocks(points, plane, bottom, roof))
        if extra:
            if not m:
                # Even a measured flat return alone is not a new model.
                # Require at least one resolved higher structure.
                extra.insert(0, [0, extra[0][0], b[2]])
                m = [[], []]
            data["m"][i] = [*m, extra, "lidar"]
            b[0] = max([b[0] if m[0] else 0] + [s[1] for s in extra])
            n += 1
    return n
