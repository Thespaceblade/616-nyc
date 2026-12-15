"""Shared frame, tile grid and the compact varint container for 616 NYC's shared city.

Global frame: metres east (x) and south (z) of City Hall (LAT0, LON0), the frame of
data/land.json. Building reference points P are whole metres offset by 32000 so they
fit uint16. A building belongs to exactly one tile of every grid, the one containing P;
every layer (detail, footprints, far boxes) classifies by the same P, so nothing is
drawn twice or dropped where layers meet.
"""
import gzip
import math
import os
from pathlib import Path

LAT0, LON0 = 40.7128, -74.0060
KX = math.cos(math.radians(LAT0)) * 111320.0
KZ = 110574.0
OFF = 32000          # P = floor(metres) + OFF
DT, FT_, XT = 500, 2000, 4000   # detail, footprint and far tile sizes (m)
ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'data' / 't'
WORK = Path(os.environ.get('CITYWORK', '/private/tmp/claude-501/s/104617870132/scratchpad/citywork'))
SCAN = ROOT / '.cache' / 'scan'


def xz(lon, lat):
    return (lon - LON0) * KX, -(lat - LAT0) * KZ


class W:
    """Zigzag varint stream. Coordinates are written as deltas from a running cursor."""

    def __init__(self):
        self.b = bytearray()
        self.c = [0, 0]

    def u(self, n):
        n = int(n)
        assert n >= 0, n
        b = self.b
        while n >= 128:
            b.append(n & 127 | 128)
            n >>= 7
        b.append(n)

    def s(self, n):
        n = int(n)
        self.u(2 * n if n >= 0 else -2 * n - 1)

    def pt(self, x, z):
        x, z = int(x), int(z)
        self.s(x - self.c[0]); self.s(z - self.c[1])
        self.c = [x, z]

    def ring(self, flat):
        """flat [x, z, x, z, ...] ints."""
        self.u(len(flat) // 2)
        for i in range(0, len(flat), 2):
            self.pt(flat[i], flat[i + 1])

    def poly(self, rings):
        self.u(len(rings))
        for r in rings:
            self.ring(r)

    def polys(self, list_):
        self.u(len(list_))
        for p in list_:
            self.poly(p)

    def face(self, flat):
        """flat [x, z, y, ...] ints, y relative to the building's ground."""
        self.u(len(flat) // 3)
        y0 = 0
        for i in range(0, len(flat), 3):
            self.pt(flat[i], flat[i + 1])
            self.s(flat[i + 2] - y0); y0 = flat[i + 2]

    def walls(self, roofs, walls):
        """Most survey walls hang from one roof edge: store the edge and the two foot heights."""
        edges = {}
        for r, f in enumerate(roofs):
            v = [tuple(f[i:i + 3]) for i in range(0, len(f), 3)]
            for i in range(len(v)):
                a, b = v[i], v[(i + 1) % len(v)]
                edges.setdefault((a, b), (r, i, 0)); edges.setdefault((b, a), (r, i, 1))
        self.u(len(walls))
        last = 0
        for f in walls:
            v = [tuple(f[i:i + 3]) for i in range(0, len(f), 3)]
            code = None
            if len(v) == 4:
                for k in range(4):
                    p = v[k:] + v[:k]
                    # p = [A_bot, B_bot, B_top, A_top] or its mirror [A_top, B_top, B_bot, A_bot]
                    for orient, (ab, bb, bt, at) in ((0, p), (1, (p[3], p[2], p[1], p[0]))):
                        if ab[:2] == at[:2] and bb[:2] == bt[:2] and (at, bt) in edges and ab[2] >= 0 and bb[2] >= 0:
                            code = (orient, edges[(at, bt)], ab[2], bb[2])
                            break
                    if code:
                        break
            if not code:
                self.u(0); self.face(f)
                continue
            orient, (r, i, d), ya, yb = code
            self.u(1 + orient + 2 * d); self.s(r - last); self.u(i); self.u(ya); self.u(yb)
            last = r

    def save(self, path, magic):
        path.parent.mkdir(parents=True, exist_ok=True)
        raw = magic + bytes(self.b)
        # mtime=0 keeps rebuilt tiles byte-identical for git.
        path.write_bytes(gzip.compress(raw, 9, mtime=0))
        return path.stat().st_size
