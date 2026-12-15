"""Which tiles exist. Detail: 1.75 km around every scene and hot area, plus all of Manhattan.
Footprints (medium ring): every 2 km tile within 4 km of those. Far boxes: citywide."""
import json
import math
from functools import lru_cache

import numpy as np
import shapely as sh
from shapely.geometry import shape

from frame import DT, FT_, KX, KZ, LAT0, LON0, OFF, WORK, xz
from scenes import HOT, SCENES

NYC = WORK.parent / 'nyc'
REACH = 1750


def to_frame(g):
    return sh.transform(g, lambda a: np.c_[(a[:, 0] - LON0) * KX, -(a[:, 1] - LAT0) * KZ])


@lru_cache(None)
def boroughs():
    return {int(b['borocode']): sh.make_valid(to_frame(shape(b['the_geom']))) for b in json.load(open(NYC / 'boro.json'))}


@lru_cache(None)
def land():
    return sh.union_all(list(boroughs().values()))


def _box(tiles, x0, z0, x1, z1, size):
    for i in range(math.floor((x0 + OFF) / size), math.floor((x1 + OFF) / size) + 1):
        for j in range(math.floor((z0 + OFF) / size), math.floor((z1 + OFF) / size) + 1):
            tiles.add((i, j))


@lru_cache(None)
def manhattan_tiles():
    mn = boroughs()[1].buffer(260)
    sh.prepare(mn)
    box = set()
    _box(box, *mn.bounds, DT)
    return {t for t in box if mn.intersects(tile_box(*t))}


@lru_cache(None)
def detail_tiles():
    tiles = set(manhattan_tiles())
    for lat, lon, r in list(SCENES.values()) + list(HOT.values()):
        x, z = xz(lon, lat)
        _box(tiles, x - REACH, z - REACH, x + REACH, z + REACH, DT)
    return tiles


@lru_cache(None)
def foot_tiles():
    """Medium ring: 2.3 km around any scene origin and around every Manhattan tile."""
    out, m = set(), 2300
    for lat, lon, r in list(SCENES.values()) + list(HOT.values()):
        x, z = xz(lon, lat)
        _box(out, x - m, z - m, x + m, z + m, FT_)
    for i, j in manhattan_tiles():
        _box(out, i * DT - OFF - m, j * DT - OFF - m, (i + 1) * DT - OFF + m, (j + 1) * DT - OFF + m, FT_)
    return out


def tile_box(i, j, size=DT):
    return sh.box(i * size - OFF, j * size - OFF, (i + 1) * size - OFF, (j + 1) * size - OFF)
