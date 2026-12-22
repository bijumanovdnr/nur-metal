import sys, zipfile, json, shutil, re
from main import Session, engine, rows, put, media, Row, select

if len(sys.argv) != 2:
    raise SystemExit("python restore.py backup.zip")
with zipfile.ZipFile(sys.argv[1]) as z, Session(engine) as s, s.begin():
    records = json.loads(z.read("records.json"))
    if (
        records.get("version") != 1
        or any(media.iterdir())
        or any(
            x.key not in ["version", "settings", "auth", "stats"]
            and not x.key.startswith("p:")
            for x in s.scalars(select(Row))
        )
    ):
        raise SystemExit("Faqat yangi, bo‘sh V6 bazasiga tiklang")
    if any(
        x.data.get("views")
        for x in s.scalars(select(Row).where(Row.key.startswith("p:")))
    ):
        raise SystemExit("Baza ishlatilgan")
    for k, v in records.items():
        if not k.startswith("s:"):
            put(s, k, v)
    for path in z.namelist():
        if re.fullmatch(r"media/[a-f0-9]+\.(webp|pdf|mp4)", path):
            with z.open(path) as src, open(media / path.split("/")[1], "xb") as dst:
                shutil.copyfileobj(src, dst)
print("OK")
