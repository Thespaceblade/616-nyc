"""Compare a prior git revision with generated data, using realCity's lot centre."""

import json
import math
import subprocess
import sys
from collections import Counter

from source import DATA, ROOT


def analyse(data):
    counts = Counter()
    models = data.get("m") or [None] * len(data["b"])
    assert len(models) == len(data["b"])
    for b, m in zip(data["b"], models):
        p = b[2]
        inside = math.hypot(sum(p[::2]), sum(p[1::2])) * 0.2 / len(p) <= data["r"]
        counts["all"] += 1
        counts["near"] += inside
        if not m:
            continue
        counts["models"] += 1
        counts["in"] += inside
        if len(m) == 4:
            counts["lidar"] += 1
            counts["blocks"] += sum(s[0] > 0 for s in m[2])
        if len(m) >= 3 and not m[0]:
            counts["tiers"] += 1
        heights = {y for f in m[0] for y in f[2::3]}
        if len(m) >= 3:
            heights.update(s[1] for s in m[2])
        counts["multi"] += inside and len(heights) > 1
    return counts


def share(n, d):
    return f"{n}/{d} ({100 * n / d:.1f}%)" if d else "—"


def main(rev):
    print(
        "| Scene data | In radius before | In radius after | Fallback after | Multiple roof elevations | All lots before | All lots after | LiDAR lots |"
    )
    print("|---|---:|---:|---:|---:|---:|---:|---:|")
    totals = [Counter(), Counter()]

    def row(name, a, b):
        print(
            f"| {name} | {share(a['in'], a['near'])} | {share(b['in'], b['near'])} | {b['near'] - b['in']} | {b['multi']} | {share(a['models'], a['all'])} | {share(b['models'], b['all'])} | {b['lidar']} |"
        )

    files = subprocess.check_output(
        ["git", "ls-tree", "-r", "--name-only", rev, "data/s"], cwd=ROOT, text=True
    ).splitlines()
    for path in sorted(DATA.glob("*.json")):
        key = "data/s/" + path.name
        before = (
            analyse(json.loads(subprocess.check_output(["git", "show", rev + ":" + key], cwd=ROOT)))
            if key in files
            else Counter()
        )
        after = analyse(json.loads(path.read_bytes()))
        row(path.stem, before, after)
        if before:
            totals[0].update(before)
            totals[1].update(after)
    row("Same files", *totals)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "HEAD")
