"""Cache NYC Open Data. The CityGML reader targets the pinned OTI export only."""

import hashlib
import json
import math
import re
import sqlite3
import subprocess
import zipfile
import zlib
from pathlib import Path
from urllib.parse import urlencode

ROOT = Path(__file__).resolve().parents[2]
CACHE = ROOT / ".cache/scan"
CACHE.mkdir(parents=True, exist_ok=True)
DATA = ROOT / "data/s"
ARCHIVE = "https://s-media.nyc.gov/agencies/oti/DA_WISE_GML.zip"
SHA = "5df2790e32b9f95fa8d8ed09b726bd37c3b378f246fdef9d481d20622b5d3365"
DB = CACHE / "survey.sqlite"


def download(url, dst):
    if not dst.exists():
        tmp = dst.with_suffix(".partial")
        subprocess.run(
            ["curl", "-fsSL", "--retry", "4", "--max-time", "900", "-o", str(tmp), url], check=True
        )
        tmp.replace(dst)
    return dst


def buildings(stream):
    # Split the 14 GB XML at feature boundaries, never across buildings.
    tail = b""
    while chunk := stream.read(2**20):
        *records, tail = (tail + chunk).split(b"</bldg:Building>")
        yield from records
    assert b"<bldg:Building " not in tail


def index():
    if DB.exists():
        return
    archive = download(ARCHIVE, CACHE / "DA_WISE_GML.zip")
    with archive.open("rb") as f:
        if hashlib.file_digest(f, "sha256").hexdigest() != SHA:
            raise ValueError("Check archive version and integrity before importing")
    tmp = DB.with_suffix(".partial")
    db = sqlite3.connect(tmp)
    db.executescript("DROP TABLE IF EXISTS model; CREATE TABLE model(x,y,bin,doitt,faces);")
    # Index by first ground point. Keep every exterior and interior ring,
    # within its original building and semantic surface. No XML entity expansion.
    tag = re.compile(
        rb"<bldg:(Roof|Wall|Ground)Surface |<gml:(exterior|interior)>\s*<gml:LinearRing>\s*<gml:posList>([^<]+)"
    )
    with zipfile.ZipFile(archive) as z:
        for name in sorted(z.namelist()):
            if not name.endswith(".gml"):
                continue
            count = 0
            with z.open(name) as stream:
                for record in buildings(stream):
                    ids = re.findall(rb"<gen:value>([^<]*)</gen:value>", record[:3000])
                    first = record.split(b"<bldg:boundedBy>", 1)[0]
                    if b'name="BIN"' not in first or b'name="DOITT_ID"' not in first:
                        ids = [b"", b""]
                    lines = []
                    ground = None
                    for surface, boundary, pts in tag.findall(record):
                        if surface:
                            kind = surface[:1]
                        else:
                            if kind == b"G" and not ground:
                                ground = pts.split(None, 2)[:2]
                            lines.append((kind if boundary == b"exterior" else b"I") + pts)
                    if not ground:
                        continue
                    x, y = map(float, ground)
                    db.execute(
                        "INSERT INTO model VALUES(?,?,?,?,?)",
                        (x, y, ids[0].decode(), ids[1].decode(), zlib.compress(b"\n".join(lines), 1)),
                    )
                    count += 1
            db.commit()
            print(name, count, flush=True)
    db.execute("CREATE INDEX location ON model(x,y)")
    db.close()
    tmp.replace(DB)


if __name__ == "__main__":
    index()


def query(dataset, fields, where, order=":id"):
    rows = []
    while True:
        q = urlencode(
            {"$select": fields, "$where": where, "$order": order, "$limit": 50000, "$offset": len(rows)}
        )
        url = f"https://data.cityofnewyork.us/resource/{dataset}.json?{q}"
        filename = dataset + "-" + hashlib.sha256(url.encode()).hexdigest()[:16] + ".json"
        page = json.loads(download(url, CACHE / filename).read_bytes())
        rows.extend(page)
        if len(page) < 50000:
            return rows


def radius(data):
    return math.ceil(max([data["r"]] + [math.hypot(*b[2][:2]) / 10 for b in data["b"]]))


def footprints(data):
    lat, lon = data["c"]
    near, far = data["r"] + 120, radius(data) + 120
    where = f"within_circle(the_geom,{lat},{lon},{near})"
    if far > near:
        where += f" OR (within_circle(the_geom,{lat},{lon},{far}) AND height_roof>60)"
    return query(
        "5zhs-2jue",
        "bin,doitt_id,base_bbl,height_roof,construction_year,simplify(the_geom,0.000001) as g",
        where,
        "objectid",
    )
