"""Uses a disposable database only."""

import os, tempfile, secrets, io, zipfile
from fastapi.testclient import TestClient
from pathlib import Path

tmp = tempfile.TemporaryDirectory()
os.environ.update(
    NM_DATA=tmp.name,
    NM_PASSWORD=secrets.token_urlsafe(20),
    NM_TOTP="",
    DATABASE_URL="",
    NM_URL="http://127.0.0.1:8000",
)
from main import app, engine


def client():
    c = TestClient(app, headers={"x-nm": "6"})
    assert len(c.get("/api/state").json()["products"]) == 18
    return c


def post(c, op, **data):
    r = c.post("/api/" + op, json=data)
    assert r.status_code == 200, (op, r.text)
    return r.json()


a, b, c = client(), client(), client()
assert b.get("/admin/", follow_redirects=False).status_code == 307
assert b.get("/admin/backup").status_code == 403
assert TestClient(app).post("/api/login", json={}).status_code == 403
assert a.get("/ru/").status_code == 200
post(a, "login", password=os.environ["NM_PASSWORD"])
assert a.get("/admin/").status_code == 200
print("PASS auth, CSRF, admin access, RU")
img = b.post(
    "/upload", files={"file": ("test.webp", Path("assets/173.webp").read_bytes())}
).json()["file"]
assert c.get(img).status_code == 403
assert c.post("/upload", files={"file": ("fake.jpg", b"not-image")}).status_code == 415
order = post(
    b,
    "order",
    model="NM-001",
    width="4",
    height="2",
    name="Test",
    phone="70000000000",
    consent=True,
    file=img,
)
oid = order["id"]


def view():
    return b.get("/api/state").json()["orders"][0]


assert view()["detail"]["prices"] == [144000, 360000] and "secret" not in view()
assert not c.get("/api/state").json()["orders"]
assert c.post("/api/message", json={"id": oid, "body": "x"}).status_code == 403
assert b.post("/api/stage", json={"id": oid, "staff": True}).status_code == 403
post(c, "recover", **order)
assert c.get(img).status_code == 200
print("PASS image, rejected invalid image, quote, guest isolation, recovery")
post(b, "message", id=oid, body="hello")
post(b, "edit", id=oid, index=0, body="hello again")
post(a, "read", id=oid, staff=True)
assert view()["chat"][0]["seen"] and view()["chat"][0]["history"]


def staff(op, **d):
    return post(a, op, id=oid, staff=True, **d)


staff("stage", step=3, private="private", due="2027-01-15", total="200000")
assert "private" not in view()
assert (
    b.post("/api/review", json={"id": oid, "body": "review", "stars": 4}).status_code
    == 400
)
staff("money", kind="advance", amount="30000", confirm=True)
staff("money", kind="metal", amount="15000", confirm=True)
assert "costs" not in view()
staff("document", terms="Test", start="2027-01-01")
post(b, "approve", id=oid, hash=view()["docs"][0]["hash"])
staff("document", terms="Test2", start="2027-01-01")
assert view()["docs"][0]["approved"] and not view()["docs"][1].get("approved")
staff("stage", step=10, private="", due="", total=200000)
post(b, "review", id=oid, body="review", stars=4)
post(a, "moderate", id=oid, reply="Thanks", published=True)
assert len(b.get("/api/state").json()["reviews"]) == 1
print(
    "PASS chat, revisions, admin notes, contract versions, payments, review moderation"
)
for path in ["/admin/backup", "/admin/report.xlsx"]:
    assert zipfile.ZipFile(io.BytesIO(a.get(path).content)).testzip() is None
post(
    a,
    "product",
    cat="promo",
    kk="KZ",
    ru="RU",
    state="live",
    end="2020-01-01",
    files=["/assets/173.webp"],
)
assert len(b.get("/api/state").json()["products"]) == 18
print("PASS backup, xlsx, promotion expiry")
engine.dispose()

import subprocess, sys

backup = Path(tmp.name) / "backup.zip"
backup.write_bytes(a.get("/admin/backup").content)
restored = Path(tmp.name) / "restore"
subprocess.run(
    [sys.executable, "restore.py", str(backup)],
    env={**os.environ, "NM_DATA": str(restored)},
    check=True,
)
import sqlite3

with sqlite3.connect(restored / "v6.db") as conn:
    assert (
        conn.execute("select count(*) from nm_records where key like 'o:%'").fetchone()[
            0
        ]
        == 1
    )
assert len(list((restored / "media").iterdir())) == 1
print("PASS restored order and media")
tmp.cleanup()
