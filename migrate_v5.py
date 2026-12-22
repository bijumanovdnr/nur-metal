"""Import a trusted offline V5 catalog into an unused V6. Preserve old records in a private archive."""

import sqlite3, json, sys, re
from pathlib import Path
from main import engine, Session, get, put, rows, audit, uid, now, media
from PIL import Image

if len(sys.argv) != 2:
    raise SystemExit('python migrate_v5.py "V5/data"')
old = Path(sys.argv[1]).resolve()
db = sqlite3.connect((old / "nur.db").as_uri() + "?mode=ro", uri=True)
db.row_factory = sqlite3.Row


def read(table):
    return [dict(r) for r in db.execute("select * from " + table)]


with Session(engine) as s, s.begin():
    if (
        rows(s, "o:")
        or rows(s, "s:")
        or rows(s, "a:")
        or any(media.iterdir())
        or len(rows(s, "p:")) != 18
    ):
        raise SystemExit("Yangi baza kerak")
    c = get(s, "settings")
    cfg = read("config")[0]
    c["address"] = cfg["address"]
    number = re.sub(r"\D", "", cfg["phone"])
    if 10 <= len(number) <= 15:
        c["phone"] = c["wa"] = number
    put(s, "settings", c)
    for m in read("models"):
        k = f"NM-{m['id']:03}"
        img = m["img"].lstrip("/")
        if img.startswith("photos/"):
            dest = uid() + ".webp"
            with Image.open(old / "photos" / Path(img).name) as im:
                im.convert("RGB").save(media / dest, quality=88)
            put(s, "f:" + dest, dict(public=True, by="migration", time=now()))
            img = "file/" + dest
        elif not re.fullmatch(r"assets/\d+.webp", img) or not Path(img).exists():
            raise ValueError("V5 image missing")
        put(
            s,
            "p:" + k,
            dict(
                id=k,
                ru=m["ru"],
                kk=m["kk"],
                cat=m["cat"],
                files=["/" + img],
                views=0,
                state="live" if m["visible"] else "hidden",
                details=m["details"] or "",
                rate=m["rate"] or "",
                price=m["price"] or "",
                days=m.get("days") or "",
            ),
        )
    put(
        s,
        "legacy",
        {table: read(table) for table in ("orders", "history", "reviews", "promo")},
    )
    audit(s, "V5 import")
print("OK")
