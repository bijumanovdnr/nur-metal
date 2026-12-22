import base64
import os, json, secrets, time, re, io, zipfile, hashlib, subprocess, tempfile, shutil, threading, logging
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo
from pathlib import Path
from html import escape
from urllib.parse import urlparse
from dotenv import load_dotenv
from fastapi import FastAPI, Request, HTTPException, UploadFile
from fastapi.responses import (
    HTMLResponse,
    FileResponse,
    Response,
    JSONResponse,
    RedirectResponse,
)
from fastapi.staticfiles import StaticFiles
from sqlalchemy import create_engine, Column, String, JSON, select, delete
from sqlalchemy.orm import Session, declarative_base
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError
import pyotp
from PIL import Image, ImageOps
from pillow_heif import register_heif_opener

register_heif_opener(thumbnails=False)

os.chdir(Path(__file__).resolve().parent)
load_dotenv()
root = Path(os.getenv("NM_DATA", "data"))
media = root / "media"
media.mkdir(parents=True, exist_ok=True)
base = (os.getenv("NM_URL") or os.getenv("RENDER_EXTERNAL_URL") or "http://127.0.0.1:8000").rstrip("/")
preview = os.getenv("NM_PREVIEW") == "1"
secure = base.startswith("https://")
url = os.getenv("DATABASE_URL") or "sqlite:///" + str(root / "v6.db")
if url.startswith(("postgres://", "postgresql://")):
    url = "postgresql+psycopg://" + url.split("://", 1)[1]
engine = create_engine(url, pool_pre_ping=True)
Base = declarative_base()


class Row(Base):
    __tablename__ = "nm_records"
    key = Column(String(150), primary_key=True)
    data = Column(JSON, nullable=False)


Base.metadata.create_all(engine)


def get(s, key, default=None):
    row = s.get(Row, key)
    return json.loads(json.dumps(row.data)) if row else default


def put(s, key, data):
    s.merge(Row(key=key, data=data))


def rows(s, prefix):
    return [
        i.data
        for i in s.scalars(
            select(Row).where(Row.key.startswith(prefix)).order_by(Row.key.desc())
        )
    ]


def now():
    return datetime.now(ZoneInfo("Asia/Almaty")).isoformat(timespec="seconds")


def uid():
    return secrets.token_hex(12)


def sha(x):
    return hashlib.sha256(x.encode()).hexdigest()


def digest(d):
    return sha(json.dumps(d, sort_keys=True, ensure_ascii=False))


def check(ok, code=400):
    if not ok:
        raise HTTPException(code)


ph = PasswordHasher()
with Session(engine) as s, s.begin():
    if not get(s, "version"):
        for i, (ru, cat, img, kk) in enumerate(
            json.loads(Path("models.json").read_text("utf8")), 1
        ):
            k = f"NM-{i:03}"
            put(
                s,
                "p:" + k,
                dict(
                    id=k,
                    ru=ru,
                    kk=kk,
                    cat=cat,
                    files=["/" + img],
                    state="live",
                    views=0,
                ),
            )
        put(s, "settings", json.loads(Path("defaults.json").read_text("utf8")))
        put(s, "stats", dict(visit=0, wa=0, tel=0))
        put(s, "version", 1)
    if not get(s, "auth"):
        pw = os.getenv("NM_PASSWORD", "")
        if len(pw) < 12:
            raise RuntimeError("NM_PASSWORD: kamida 12 belgi")
        put(s, "auth", dict(hash=ph.hash(pw), generation=uid()))
app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
app.mount("/assets", StaticFiles(directory="assets"))
lock = threading.RLock()
hits = {}


def limit(key, n):
    t = time.time()
    hits[key] = [x for x in hits.get(key, []) if x > t - 60]
    check(len(hits[key]) < n, 429)
    hits[key].append(t)


def identity(s, r):
    token = r.cookies.get("nm", "")
    if r.url.path.startswith("/owner/"):
        header = r.headers.get("authorization","")
        token = header[7:] if header.startswith("Bearer ") else ""
    key = "s:" + sha(token)
    user = get(s, key, {})
    if user.get("until", 0) < time.time() or bool(user.get("inline")) != r.url.path.startswith("/owner/"):
        user = {}
    admin = user.get("gen") == get(s, "auth")["generation"]
    return key, user, admin


def cookie(resp, token):
    resp.set_cookie(
        "nm", token, httponly=True, secure=secure, samesite="lax", max_age=2592000
    )
    return resp


@app.middleware("http")
async def guard(r, call):
    if r.method == "GET" and r.url.path == "/healthz":
        return Response("ok", media_type="text/plain")
    inline = r.url.path.startswith("/owner/")
    if inline and (r.method != "POST" or r.headers.get("origin") != OWNER_SITE):
        return Response(status_code=403)
    if inline and r.url.path == "/owner/media/upload":
        with Session(engine) as s:
            if not identity(s,r)[2]:
                return Response(status_code=401)
    if preview and not inline:
        path = r.url.path
        public = (r.method == "GET" and path in {
            "/login", "/assets/app.js", "/assets/style.css", "/assets/n.svg"
        }) or (r.method == "POST" and path == "/api/login")
        if not public:
            with Session(engine) as session:
                signed_in = identity(session, r)[2]
            if not signed_in:
                headers = {"Cache-Control": "no-store"}
                if r.method == "GET" and path in {"/", "/ru/", "/admin", "/admin/", "/kk.html"}:
                    return RedirectResponse("/login", status_code=303, headers=headers)
                return Response(status_code=401, headers=headers)
    if r.method == "POST":
        if (
            r.headers.get("x-nm") != "6"
            or (not inline and (r.headers.get("origin", base) != base
            or r.headers.get("sec-fetch-site", "same-origin") not in ["same-origin", "none"]))
        ):
            return Response(status_code=403)
        if (
            not r.headers.get("content-length", "").isdigit()
            or int(r.headers["content-length"]) > 85000000
        ):
            return Response(status_code=413)
    res = await call(r)
    if preview:
        res.headers["X-Robots-Tag"] = "noindex, nofollow"
        res.headers["Cache-Control"] = "private, no-store"
    res.headers.update(
        {
            "X-Content-Type-Options": "nosniff",
            "Referrer-Policy": "no-referrer",
            "X-Frame-Options": "DENY",
            "Content-Security-Policy": "default-src 'self'; img-src 'self' blob: data: https://raw.githubusercontent.com; media-src 'self' blob: https://raw.githubusercontent.com; style-src 'self' 'unsafe-inline'; script-src 'self' https://www.googletagmanager.com; connect-src 'self' https://*.google-analytics.com https://*.google.com; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
        }
    )
    if not r.url.path.startswith("/assets"):
        res.headers["Cache-Control"] = "private, no-store"
    if secure:
        res.headers["Strict-Transport-Security"] = "max-age=31536000"
    return res


def audit(s, op, oid=""):
    put(s, "a:" + now() + uid(), dict(time=now(), op=op, id=oid))


def visible(x):
    return x["state"] == "live" and (x.get("start") or "0") <= now()[:10] <= (
        x.get("end") or "9999"
    )


@app.get("/api/state")
def state(r: Request):
    with lock, Session(engine) as s, s.begin():
        key, u, admin = identity(s, r)
        token = None
        if not u:
            token = secrets.token_urlsafe(32)
            u = dict(owner=uid(), until=time.time() + 2592000)
            put(s, "s:" + sha(token), u)
        staff = admin and r.query_params.get("staff") == "1"
        products = rows(s, "p:")[::-1]
        orders = (
            rows(s, "o:") if staff else [get(s, "o:" + i) for i in u.get("ids", [])]
        )
        reviews = []
        for review in rows(s, "r:"):
            if staff or review.get("published"):
                reviews.append(review)
        if not staff:
            orders = [
                {
                    k: v
                    for k, v in o.items()
                    if k not in ("private", "secret", "costs", "owner")
                }
                for o in orders
                if o
            ]
            products = list(filter(visible, products))
        d = dict(
            catalogReady=bool(staff and os.getenv("NM_CATALOG_TOKEN")),
            admin=admin,
            staff=staff,
            products=products,
            orders=sorted(orders, key=lambda o: o["created"], reverse=True),
            reviews=reviews,
            config=get(s, "settings"),
            today=now()[:10],
            profile=u.get("profile", {}),
            saved=u.get("saved", []),
            fav=u.get("fav", []),
        )
        if not staff:
            d["config"].pop("terms", None)
        if staff:
            d.update(
                legacy=bool(get(s, "legacy")),
                stats=get(s, "stats"),
                audit=rows(s, "a:")[:150],
                otp=bool(os.getenv("NM_TOTP")),
            )
        resp = JSONResponse(d)
        return cookie(resp, token) if token else resp


def quote(p, c, d):
    from decimal import Decimal, ROUND_HALF_UP

    w, h = (Decimal(str(d[k])) for k in ("width", "height"))
    check(
        0 < w <= 100
        and 0 < h <= 100
        and w.as_tuple().exponent >= -2
        and h.as_tuple().exponent >= -2
    )
    area = w * h
    add = sum(
        int(x.rsplit("=", 1)[1])
        for x in c["extras"].splitlines()
        if x and x in d.get("extras", [])
    )
    rate = p.get("rate")
    rates = [rate] if rate else [c["low"], c["high"]] if p["cat"] == "g" else []
    return dict(
        area=float(area),
        prices=[
            int(
                (
                    area * int(v) * (100 - int(p.get("discount") or 0)) / 100 + add
                ).quantize(Decimal(1), rounding=ROUND_HALF_UP)
            )
            for v in rates
        ],
        add=add,
    )


def clean(d):
    check(isinstance(d, dict) and len(json.dumps(d, ensure_ascii=False)) < 60000)
    return {k: str(v).strip()[:5000] for k, v in d.items() if isinstance(v, (int, str))}


def amount(v):
    n = int(v)
    check(0 < n <= 10**12)
    return n


def verified(user, pw):
    try:
        return ph.verify(user["hash"], pw)
    except VerifyMismatchError:
        return False


@app.post("/api/{op}")
def action(op: str, r: Request, d: dict):
    try:
        with lock, Session(engine) as s, s.begin():
            return execute(s, r, op, d)
    except (
        KeyError,
        TypeError,
        ValueError,
        ArithmeticError,
        IndexError,
        AttributeError,
    ):
        raise HTTPException(400)


def execute(s, r, op, d):
    ip = r.client.host
    key, u, admin = identity(s, r)
    if not u and op == "login":
        u = dict(owner=uid())
    check(u, 401)
    limit((ip, "all"), 240)
    auth = get(s, "auth")
    oid = str(d.get("id", ""))
    c = get(s, "settings")
    if op == "delete-product":
        check(admin, 403)
        check(re.fullmatch(r"NM-[A-F0-9]{3,12}", oid) and d.get("confirm") == oid)
        limit((ip, op), 12)
        product = get(s, "p:" + oid)
        check(product is not None, 404)
        check(d.get("kk") == product["kk"] and d.get("ru") == product["ru"], 409)
        # Delete only this item from the published version. Never publish other drafts.
        if get(s, "catalog-head"):
            revision = get(s, "catalog-head")
            check(head() == revision, 409)
            info = gh("/contents/catalog.json?ref=" + revision)
            snapshot = json.loads(base64.b64decode(info["content"]))
            kept = [x for x in snapshot["products"] if x["id"] != oid]
            if len(kept) != len(snapshot["products"]):
                snapshot.update(products=kept, published=now())
                publish_catalog(s, snapshot, removing=True)
        else:
            check(not preview, 409)
        s.execute(delete(Row).where(Row.key == "p:" + oid))
        audit(s, op, oid)
        return {"deleted": oid}
    if op == "publish":
        check(admin, 403)
        limit((ip, op), 6)
        snapshot = catalogue(s)
        publish_catalog(s, snapshot)
        audit(s, op)
        return {"published": snapshot["published"]}
    if op == "login":
        limit((ip, op), 6)
        limit(("admin-login", "total"), 40)
        check(isinstance(d.get("password"), str) and 0 < len(d["password"]) <= 1024, 401)
        otp = os.getenv("NM_TOTP")
        ok = verified(auth, d["password"]) and (
            not otp or pyotp.TOTP(otp).verify(d.get("otp", ""))
        )
        audit(s, "login" if ok else "login-error")
        if not ok:
            return JSONResponse({}, 401)
        restore_public(s)
        token = secrets.token_urlsafe(32)
        u.update(gen=auth["generation"], until=time.time() + 28800)
        put(s, "s:" + sha(token), u)
        s.execute(delete(Row).where(Row.key == key))
        return cookie(JSONResponse({}), token)
    if op == "logout":
        s.execute(delete(Row).where(Row.key == key))
        return {}
    if op in ("profile", "fav", "saved"):
        if op == "profile":
            u[op] = clean(d)
        elif op == "fav":
            u[op] = list(set(u.get(op, [])) ^ {oid})
        else:
            u[op] = ([clean(d)] + u.get(op, []))[:15]
        put(s, key, u)
        return {}
    if op == "event":
        k = d["event"]
        if k == "view":
            p = get(s, "p:" + oid)
            check(p and visible(p))
            p["views"] += 1
            put(s, "p:" + oid, p)
        else:
            stats = get(s, "stats")
            check(k in stats)
            stats[k] += 1
            put(s, "stats", stats)
        return {}
    if op == "recover":
        limit((ip, op), 10)
        o = get(s, "o:" + oid)
        check(o and secrets.compare_digest(o["secret"], sha(d["code"])), 403)
        u["ids"] = list(set(u.get("ids", []) + [oid]))
        put(s, key, u)
        return {}
    if op in ["config", "product", "password", "moderate"]:
        check(admin, 403)
        audit(s, op, oid)
        if op == "password":
            check(verified(auth, d["old"]) and len(d["password"]) >= 12)
            put(s, "device-epoch", uid())
            put(s, "auth", dict(hash=ph.hash(d["password"]), generation=uid()))
        elif op == "moderate":
            v = get(s, "r:" + oid)
            v.update(reply=clean(d)["reply"], published=d.get("published") == True)
            put(s, "r:" + oid, v)
        elif op == "config":
            c.update({k: v for k, v in clean(d).items() if k in c})
            check(
                not c["logo"]
                or re.fullmatch(
                    r"/(?:assets|file)/[a-zA-Z0-9_-]+[.](?:webp|svg)", c["logo"]
                )
            )
            check(
                all(len(line.split("|")) == 4 for line in c["faq"].splitlines() if line)
            )
            check(
                amount(c["high"]) >= amount(c["low"])
                and re.fullmatch(r"\d{10,15}", c["wa"])
                and re.fullmatch(r"\d{10,15}", c["phone"])
            )
            for k, domain in [("tiktok", "tiktok.com"), ("kaspi", "kaspi.kz")]:
                if c[k]:
                    a = urlparse(c[k])
                    check(
                        a.scheme == "https"
                        and (a.hostname == domain or a.hostname.endswith("." + domain))
                        and "\\" not in c[k]
                    )
            for x in c["extras"].splitlines():
                if x:
                    amount(x.rsplit("=", 1)[1])
            for x in c["colors"].splitlines():
                check(re.fullmatch("#[0-9a-fA-F]{6}", x))
            check(c["colors"] and c["cities"] and c["paints"])
            put(s, "settings", c)
        else:
            if oid:
                check(re.fullmatch("NM-[A-F0-9]{3,12}", oid))
                check(get(s, "p:" + oid) is not None, 404)
            if not oid:
                oid = "NM-" + secrets.token_hex(3).upper()
            p = get(s, "p:" + oid, dict(views=0))
            files = d["files"]
            check(
                isinstance(files, list)
                and files
                and all(
                    re.fullmatch(
                        r"/(assets/[\w-]+\.webp|file/[a-f0-9]+\.(webp|mp4))", f
                    )
                    for f in files
                )
            )
            p.update(
                {
                    k: v
                    for k, v in clean(d).items()
                    if k
                    in "cat state kk ru price rate discount days material thick size warranty colors paint details start end".split()
                }
            )
            check(p["cat"] in "g n m c d w work before video appeal promo news".split())
            check(
                all(
                    re.fullmatch("#[0-9a-fA-F]{6}", x)
                    for x in p.get("colors", "").splitlines()
                )
            )
            p.update(files=files, id=oid)
            check(p["kk"] and p["ru"] and int(p.get("discount") or 0) in range(101))
            if p.get("rate"):
                amount(p["rate"])
            if p.get("price"):
                amount(p["price"])
            put(s, "p:" + oid, p)
        return {}
    file = d.get("file", "")
    if file:
        check(op in ("stage", "review", "message", "order"))
        f = get(s, "f:" + Path(file).name)
        check(
            f
            and f["by"] == u["owner"]
            and not f.get("oid")
            and file == "/file/" + Path(file).name
        )
    if op == "order":
        limit((ip, op), 8)
        p = get(s, "p:" + d["model"])
        check(
            isinstance(d.get("extras", []), list)
            and all(x in c["extras"].splitlines() for x in d.get("extras", []))
        )
        check(
            p
            and visible(p)
            and d.get("consent")
            and re.fullmatch(r"\+?[0-9 ()-]{10,25}", d["phone"])
            and 10 <= len(re.sub(r"\D", "", d["phone"])) <= 15
            and d["name"].strip()
        )
        oid = "N" + secrets.token_hex(5).upper()
        code = secrets.token_urlsafe(24)
        detail = {
            k: v
            for k, v in clean(d).items()
            if k
            in "name phone city address model width height color material thick paint design note when file consent".split()
        }
        detail.update(
            extras=d.get("extras", []),
            kk=p["kk"],
            ru=p["ru"],
            image=p["files"][0],
            days=p.get("days") or c["days"],
            **quote(p, c, d),
        )
        o = dict(
            id=oid,
            secret=sha(code),
            detail=detail,
            created=now(),
            step=0,
            events=[dict(step=0, time=now())],
            chat=[],
            docs=[],
            payments=[],
            costs=[],
            total=0,
            due="",
            private="",
            reviewed=False,
        )
        u["ids"] = u.get("ids", []) + [oid]
        put(s, key, u)
    else:
        o = get(s, "o:" + oid)
        check(o and (admin or oid in u.get("ids", [])), 403)
        staff = admin and d.get("staff") == True
        if staff:
            audit(s, op, oid)
        else:
            check(oid in u.get("ids", []), 403)
        if op == "message":
            limit((ip, op), 35)
            body = clean(d).get("body", "")
            check(body or file)
            o["chat"].append(
                dict(
                    body=body,
                    file=file,
                    time=now(),
                    staff=staff,
                    seen=False,
                    history=[],
                )
            )
        elif op == "read":
            for m in o["chat"]:
                if m["staff"] != staff:
                    m["seen"] = True
        elif op == "edit":
            m = o["chat"][int(d["index"])]
            check(m["staff"] == staff and d["body"].strip(), 403)
            m["history"].append([now(), m["body"]])
            m.update(body=clean(d)["body"], seen=False)
        elif op == "approve":
            doc = o["docs"][-1]
            check(
                not staff
                and not doc.get("approved")
                and digest(doc["body"]) == doc["hash"] == d["hash"]
            )
            doc["approved"] = now()
            audit(s, "approve " + doc["hash"], oid)
        elif op == "review":
            check(
                not staff
                and o["step"] == 10
                and not o["reviewed"]
                and 1 <= int(d["stars"]) <= 5
                and d["body"].strip()
            )
            put(
                s,
                "r:" + oid,
                dict(
                    id=oid,
                    model=o["detail"]["model"],
                    stars=int(d["stars"]),
                    body=clean(d)["body"],
                    file=file,
                ),
            )
            o["reviewed"] = True
        else:
            check(staff, 403)
            if op == "stage":
                step = int(d["step"])
                check(0 <= step <= 10)
                if step == 4:
                    check(o["docs"] and o["docs"][-1].get("approved"))
                if d["due"]:
                    datetime.strptime(d["due"], "%Y-%m-%d")
                if int(d["total"] or 0) != o["total"]:
                    audit(s, "total " + str(o["total"]) + " -> " + str(d["total"]), oid)
                o.update(
                    step=step,
                    due=d["due"],
                    private=clean(d)["private"],
                    total=int(d["total"] or 0),
                )
                check(o["total"] >= sum(x["amount"] for x in o["payments"]))
                o["events"].append(dict(step=step, time=now(), file=file))
            elif op == "money":
                k = d["kind"]
                n = amount(d["amount"])
                check(
                    k
                    in [
                        "advance",
                        "payment",
                        "refund",
                        "metal",
                        "labor",
                        "delivery",
                        "other",
                    ]
                    and d["confirm"]
                )
                payment = k in ["advance", "payment", "refund"]
                if k == "refund":
                    n = -n
                if payment:
                    check(
                        0 <= sum(x["amount"] for x in o["payments"]) + n <= o["total"]
                    )
                o["payments" if payment else "costs"].append(
                    dict(kind=k, time=now(), amount=n, note=clean(d).get("note", ""))
                )
                audit(s, k + " " + str(n), oid)
            elif op == "document":
                check(o["total"] and d["terms"].strip())
                check(o["due"] and d["start"])
                body = dict(
                    number=oid + "-" + str(len(o["docs"]) + 1),
                    time=now(),
                    detail=o["detail"],
                    total=o["total"],
                    paid=sum(x["amount"] for x in o["payments"]),
                    due=o["due"],
                    terms=clean(d)["terms"],
                    company=c["company"],
                    phone=c["phone"],
                    start=d["start"],
                    warranty=c["warranty"],
                )
                o["docs"].append(dict(body=body, hash=digest(body)))
            else:
                raise HTTPException(404)
    if file:
        f["oid"] = oid
        put(s, "f:" + Path(file).name, f)
    put(s, "o:" + oid, o)
    return dict(id=oid, code=code) if op == "order" else {}


@app.post("/upload")
def upload(r: Request, file: UploadFile, public: bool = False):
    with Session(engine) as s:
        _, u, admin = identity(s, r)
        check(u and (admin or not public), 403)
        limit((r.client.host, "upload"), 18 if admin else 4)
    check(file.size and file.size <= 80000000, 413)
    name = uid()
    head = file.file.read(32)
    file.file.seek(0)
    if head.startswith(b"%PDF-") and not public:
        name += ".pdf"
        with open(media / name, "wb") as out:
            shutil.copyfileobj(file.file, out)
    elif (head[4:8] == b"ftyp" and head[8:12] not in {
        b"heic", b"heix", b"hevc", b"hevx", b"mif1", b"msf1", b"heis", b"hevm", b"heim"
    }) or head.startswith(bytes.fromhex("1a45dfa3")):
        name += ".mp4"
        ff = shutil.which("ffmpeg")
        if not ff:
            import imageio_ffmpeg

            ff = imageio_ffmpeg.get_ffmpeg_exe()
        with tempfile.TemporaryDirectory() as tmp:
            src = Path(tmp) / "in"
            with open(src, "wb") as out:
                shutil.copyfileobj(file.file, out)
            try:
                subprocess.run(
                    [
                        ff,
                        "-v",
                        "error",
                        "-nostdin",
                        "-protocol_whitelist",
                        "file",
                        "-f",
                        "mov" if head[4:8] == b"ftyp" else "matroska",
                        "-i",
                        str(src),
                        "-map",
                        "0:v:0",
                        "-map",
                        "0:a:0?",
                        "-vf",
                        "scale=1280:1280:force_original_aspect_ratio=decrease:force_divisible_by=2",
                        "-pix_fmt",
                        "yuv420p",
                        "-c:v",
                        "libx264",
                        "-threads",
                        "2",
                        "-preset",
                        "veryfast",
                        "-crf",
                        "25",
                        "-c:a",
                        "aac",
                        "-movflags",
                        "+faststart",
                        str(media / name),
                    ],
                    check=True,
                    timeout=240,
                )
            except (subprocess.SubprocessError, OSError):
                (media / name).unlink(missing_ok=True)
                raise HTTPException(415)
    else:
        name += ".webp"
        try:
            with Image.open(file.file, formats=["JPEG", "PNG", "WEBP", "HEIF"]) as im:
                check(im.width * im.height <= 36000000)
                im.thumbnail((1920, 1920))
                ImageOps.exif_transpose(im).convert("RGB").save(
                    media / name, quality=86
                )
        except (OSError, ValueError, RuntimeError, Image.DecompressionBombError):
            raise HTTPException(415)
    with lock, Session(engine) as s, s.begin():
        put(s, "f:" + name, dict(by=u["owner"], public=public, time=now()))
    return dict(file="/file/" + name)


@app.get("/file/{name}")
def file(name: str, r: Request):
    with Session(engine) as s:
        if re.fullmatch(r"[a-f0-9]+\.(webp|mp4)", name) and get(s, "remote:" + name):
            return RedirectResponse(RAW + "/published/" + name)
        f = get(s, "f:" + name)
        check(f, 404)
        _, u, a = identity(s, r)
        review = get(s, "r:" + f.get("oid", ""), {})
        check(
            f["public"]
            or a
            or f["by"] == u.get("owner")
            or f.get("oid") in u.get("ids", [])
            or (review.get("published") and review.get("file") == "/file/" + name),
            403,
        )
        return FileResponse(
            media / name, filename="document.pdf" if name.endswith(".pdf") else None
        )


@app.get("/admin/backup")
def backup(r: Request):
    with lock, Session(engine) as s:
        check(identity(s, r)[2], 403)
        buf = tempfile.SpooledTemporaryFile(max_size=5000000)
        with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as z:
            z.writestr(
                "records.json",
                json.dumps(
                    {
                        x.key: x.data
                        for x in s.scalars(select(Row))
                        if not x.key.startswith("s:")
                    }
                ),
            )
            for f in media.iterdir():
                if f.is_file():
                    z.write(f, "media/" + f.name)
        buf.seek(0)
        from fastapi.responses import StreamingResponse

        def chunks():
            with buf:
                while block := buf.read(65536):
                    yield block

        return StreamingResponse(
            chunks(),
            media_type="application/zip",
            headers={"Content-Disposition": "attachment; filename=backup.zip"},
        )


@app.get("/admin/report.xlsx")
def excel(r: Request):
    from openpyxl import Workbook

    with Session(engine) as s:
        check(identity(s, r)[2], 403)
        book = Workbook()
        ws = book.active
        ws.append(["ID", "Күні / Дата", "Түрі / Тип", "₸", "Ескерту / Заметка"])
        orders = book.create_sheet("Тапсырыстар")
        orders.append(
            [
                "ID",
                "Баға / Цена",
                "Төлем / Оплата",
                "Қалдық / Остаток",
                "Шығын / Расход",
                "Нәтиже / Итог",
            ]
        )
        for o in rows(s, "o:"):
            paid = sum(x["amount"] for x in o["payments"])
            cost = sum(x["amount"] for x in o["costs"])
            orders.append(
                [o["id"], o["total"], paid, o["total"] - paid, cost, paid - cost]
            )
            for x in o["payments"] + o["costs"]:
                ws.append([o["id"], x["time"], x["kind"], x["amount"], "'" + x["note"]])
        buf = io.BytesIO()
        book.save(buf)
        return Response(
            buf.getvalue(),
            media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        )


@app.get("/robots.txt")
def robots():
    return Response(
        "User-agent: *\nDisallow: /admin/\nDisallow: /api/\nDisallow: /file/\nSitemap: "
        + base
        + "/sitemap.xml",
        media_type="text/plain",
    )


@app.get("/sitemap.xml")
def sitemap():
    return Response(
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
        + "".join("<url><loc>" + base + x + "</loc></url>" for x in ["/", "/ru/"])
        + "</urlset>",
        media_type="application/xml",
    )


@app.get("/google8f09b77cfb146895.html")
def verify():
    return FileResponse("google8f09b77cfb146895.html")


@app.get("/admin/")
@app.get("/login")
@app.get("/ru/")
@app.get("/")
def home(r: Request):
    if r.url.path == "/login":
        with Session(engine) as s:
            if identity(s, r)[2]:
                return RedirectResponse("/admin/", status_code=303)
        otp = "1" if os.getenv("NM_TOTP") else "0"
        return HTMLResponse(f"""<!doctype html><html lang="kk" data-otp="{otp}">
        <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
        <meta name="robots" content="noindex"><title>NUR METAL · Admin</title>
        <link rel="stylesheet" href="/assets/style.css"><link rel="icon" href="/assets/n.svg">
        <script defer src="/assets/app.js?v=simple2"></script>
        <body><main id="app"></main><dialog></dialog><aside role="status"></aside><div id="paper"></div></body></html>""")
    with Session(engine) as s:
        if r.url.path == "/admin/" and not identity(s, r)[2]:
            return RedirectResponse("/login")
        c = get(s, "settings")
        ru = r.url.path == "/ru/"
        title = (
            (
                "Ворота на заказ Шымкент • Навесы и сварочные работы"
                if ru
                else "Қақпа жасау • Шымкент, Алматы | Темір қақпа және бастырма"
            )
            + " | "
            + c["company"]
        )
        desc = (
            "Металлические ворота Шымкент, изготовление ворот Алматы. Навесы Шымкент. Доставка и монтаж."
            if ru
            else "Қақпа Шымкент және Алматы. Бастырма, дәнекерлеу жұмыстары. Жеткізу мен орнату бағаға кіреді."
        )
        schema = [
            {
                "@context": "https://schema.org",
                "@type": "LocalBusiness",
                "name": c["company"],
                "url": base,
                "telephone": "+" + c["phone"],
                "areaServed": c["cities"].splitlines(),
            }
        ]
        for p in rows(s, "p:"):
            if visible(p) and p["cat"] in ["g", "n", "m", "c", "d", "w"]:
                schema.append(
                    {
                        "@context": "https://schema.org",
                        "@type": "Product",
                        "name": p["ru" if ru else "kk"],
                        "sku": p["id"],
                        "image": base + p["files"][0],
                    }
                )
        html = Path("front.html").read_text("utf8")
        for k, v in dict(
            title=title,
            desc=desc,
            base=base,
            path="/ru/" if ru else "/",
            lang="ru" if ru else "kk",
        ).items():
            html = html.replace("@" + k + "@", escape(v))
        return HTMLResponse(
            html.replace("/assets/app.js", "/assets/app.js?v=simple2").replace(
                "@schema@",
                json.dumps(schema, ensure_ascii=False).replace("<", r"\u003c"),
            )
        )


@app.get("/admin/legacy")
def legacy(r: Request):
    with Session(engine) as s:
        check(identity(s, r)[2], 403)
        return Response(
            json.dumps(get(s, "legacy", {}), ensure_ascii=False, indent=2),
            media_type="application/json",
            headers={"Content-Disposition": "attachment; filename=V5.json"},
        )


@app.get("/kk.html")
def kk():
    return RedirectResponse("/", 301)

# Only a deliberate, authenticated publication changes the public catalogue.
PUBLIC_CONFIG = "company phone wa kaspi tiktok logo cities address hours experience days low high colors paints materials extras warranty faq".split()
PUBLIC_ITEM = "id cat kk ru price rate discount days material thick size warranty colors paint details files".split()


def catalogue(s):
    def asset(path):
        if re.fullmatch(r"/assets/[\w-]+\.(webp|svg)", path):
            return path
        check(re.fullmatch(r"/file/[a-f0-9]+\.(webp|mp4)", path))
        name = Path(path).name
        check(get(s, "remote:" + name) or (get(s, "f:" + name, {}).get("public") and (media / name).is_file()))
        return "/published/" + name

    settings = get(s, "settings")
    config = {k: settings[k] for k in PUBLIC_CONFIG}
    if config["logo"]:
        config["logo"] = asset(config["logo"])
    products = []
    for p in reversed(rows(s, "p:")):
        if visible(p):
            item = {k: p[k] for k in PUBLIC_ITEM if k in p}
            item["files"] = [asset(path) for path in p["files"]]
            products.append(item)
    check(any(p["cat"] in ("g","n","m","c","d","w") for p in products))
    return dict(config=config, products=products, published=now())



# A separate branch keeps the public catalogue independent of app deployments.
from urllib.request import Request as GitRequest, urlopen
from urllib.error import HTTPError, URLError

REPO = "bijumanovdnr/nur-metal"
RAW = "https://raw.githubusercontent.com/" + REPO + "/catalog"
BRANCH = "catalog"


def gh(path, data=None, method=None):
    token = os.getenv("NM_CATALOG_TOKEN", "").strip()
    headers = {"Accept": "application/vnd.github+json", "Content-Type": "application/json"}
    if token:
        headers["Authorization"] = "Bearer " + token
    request = GitRequest("https://api.github.com/repos/" + REPO + path,
                         data=None if data is None else json.dumps(data).encode(),
                         headers=headers, method=method)
    try:
        with urlopen(request, timeout=22) as response:
            return json.load(response)
    except HTTPError as exc:
        raise HTTPException(409 if exc.code in (409, 422) else 424 if exc.code in (401,403,404) else 502) from None
    except (URLError, OSError, ValueError):
        raise HTTPException(502) from None


def head():
    return gh("/git/ref/heads/" + BRANCH)["object"]["sha"]


def restore_public(s):
    if get(s, "catalog-head"):
        return
    revision = head()
    info = gh("/contents/catalog.json?ref=" + revision)
    snap = json.loads(base64.b64decode(info["content"]))
    def restore_file(path):
        if path.startswith("/published/"):
            name = Path(path).name
            check(re.fullmatch(r"[a-f0-9]+\.(webp|mp4)", name))
            put(s, "remote:" + name, True)
            return "/file/" + name
        return path
    c = get(s, "settings")
    c.update({k: snap["config"][k] for k in PUBLIC_CONFIG})
    c["logo"] = restore_file(c["logo"])
    put(s, "settings", c)
    s.execute(delete(Row).where(Row.key.startswith("p:")))
    for p in snap["products"]:
        p["files"] = [restore_file(f) for f in p["files"]]
        put(s, "p:" + p["id"], dict(p, state="live", views=0))
    put(s, "catalog-head", revision)


def publish_catalog(s, snapshot, *, removing=False):
    check(os.getenv("NM_CATALOG_TOKEN", "").strip(), 424)
    revision = get(s, "catalog-head")
    check(revision and head() == revision, 409)
    tree = gh("/git/commits/" + revision)["tree"]["sha"]
    content = json.dumps(snapshot, ensure_ascii=False)
    check(len(content.encode()) < 950000, 413)
    changes = [dict(path="catalog.json", mode="100644", type="blob", content=content)]
    files = {snapshot["config"]["logo"]}
    for p in snapshot["products"]:
        files.update(p["files"])
    for path in ([] if removing else sorted(files)):
        if not path.startswith("/published/"):
            continue
        name = Path(path).name
        if get(s, "remote:" + name):
            continue
        check((media / name).stat().st_size <= 16000000, 413)
        encoded = base64.b64encode((media / name).read_bytes()).decode()
        blob = gh("/git/blobs", dict(content=encoded, encoding="base64"))
        changes.append(dict(path="published/" + name, mode="100644", type="blob", sha=blob["sha"]))
        put(s, "remote:" + name, True)
    updated = gh("/git/trees", dict(base_tree=tree, tree=changes))
    commit = gh("/git/commits", dict(tree=updated["sha"], parents=[revision],
                                   message="Remove NUR METAL item" if removing else "Publish NUR METAL catalogue"))
    gh("/git/refs/heads/" + BRANCH, dict(sha=commit["sha"], force=False), "PATCH")
    put(s, "catalog-head", commit["sha"])

# Same-page catalogue tools. A stored device certificate requires a fresh proof
# from the non-exportable browser key. Only short sessions can edit the catalogue.
from cryptography.fernet import Fernet, InvalidToken
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives.asymmetric.utils import encode_dss_signature
from cryptography.hazmat.primitives import hashes
from cryptography.exceptions import InvalidSignature
from fastapi.middleware.cors import CORSMiddleware

OWNER_SITE = "https://nur-metal.onrender.com"
YEAR = 365 * 86400
challenges = {}
app.add_middleware(CORSMiddleware, allow_origins=[OWNER_SITE], allow_methods=["POST"],
                   allow_headers=["X-NM", "Authorization", "Content-Type"], max_age=600)


def owner_cipher():
    k = os.getenv("NM_DEVICE_KEY")
    check(k, 503)
    return Fernet(k.encode())


def device_epoch(s):
    # Rotating either Render credential invalidates remembered devices.
    return digest([os.getenv("NM_PASSWORD"), os.getenv("NM_TOTP"), get(s, "device-epoch", "")])


def owner_snapshot(s):
    c = get(s, "settings")
    return dict(config={k: c[k] for k in PUBLIC_CONFIG},
                products=[{k:p[k] for k in PUBLIC_ITEM if k in p}
                          for p in reversed(rows(s, "p:")) if visible(p)])


def owner_session(s, end):
    restore_public(s)
    token = secrets.token_urlsafe(32)
    until = min(time.time()+1800, end)
    put(s, "s:"+sha(token), dict(owner=uid(), gen=get(s,"auth")["generation"],
                                 until=until, inline=True))
    return dict(access=token, until=until, expires=end, **owner_snapshot(s))


def owner_auth(s, r):
    key, user, admin = identity(s, r)
    check(admin and user.get("inline"), 401)
    return key


@app.post("/owner/media/upload")
def owner_upload(r: Request, file: UploadFile):
    with Session(engine) as s:
        owner_auth(s, r)
    result = upload(r, file, True)
    check((media / Path(result["file"]).name).stat().st_size <= 16000000, 413)
    return result


@app.post("/owner/{op}")
def owner_action(op: str, r: Request, d: dict):
    with lock, Session(engine) as s, s.begin():
        ip = r.client.host
        if op == "challenge":
            limit((ip,"challenge"), 50)
            t = time.time()
            for k in list(challenges):
                if challenges[k] <= t:
                    del challenges[k]
            check(len(challenges)<2000, 429)
            nonce = secrets.token_urlsafe(32)
            challenges[nonce] = t+90
            return {"nonce":nonce}
        if op == "login":
            limit((ip,"login"),6)
            limit(("admin-login","total"),40)
            pw = d.get("password")
            otp = os.getenv("NM_TOTP")
            check(isinstance(pw,str) and 0<len(pw)<=1024 and verified(get(s,"auth"),pw)
                  and (not otp or pyotp.TOTP(otp).verify(str(d.get("otp","")))),401)
            end = int(time.time()) + YEAR
            cert = None
            if d.get("pub"):
                pub = d["pub"]
                check(isinstance(pub,str) and re.fullmatch("[0-9a-f]{130}",pub))
                try:
                    ec.EllipticCurvePublicKey.from_encoded_point(ec.SECP256R1(),bytes.fromhex(pub))
                except ValueError:
                    raise HTTPException(400)
                cert = owner_cipher().encrypt(json.dumps([pub,device_epoch(s),end]).encode()).decode()
            audit(s,"device-login")
            return dict(certificate=cert, **owner_session(s,end))
        if op == "resume":
            limit((ip,"resume"),50)
            nonce = d.get("nonce")
            check(isinstance(nonce,str) and challenges.pop(nonce,0)>time.time(),401)
            try:
                pub, epoch, end = json.loads(owner_cipher().decrypt(d["certificate"].encode(),ttl=YEAR))
                check(epoch==device_epoch(s) and end>time.time(),401)
                public = ec.EllipticCurvePublicKey.from_encoded_point(ec.SECP256R1(),bytes.fromhex(pub))
                sig = bytes.fromhex(d["signature"])
                check(len(sig)==64,401)
                proof = encode_dss_signature(int.from_bytes(sig[:32],"big"),int.from_bytes(sig[32:],"big"))
                public.verify(proof,("NUR-METAL:"+nonce).encode(),ec.ECDSA(hashes.SHA256()))
            except (InvalidSignature,InvalidToken,KeyError,TypeError,ValueError,AttributeError):
                raise HTTPException(401)
            return owner_session(s,end)
        key = owner_auth(s,r)
        if op == "logout":
            s.execute(delete(Row).where(Row.key==key))
            return {}
        if op == "state":
            return owner_snapshot(s)
        check(op in ("product","config","delete-product"),404)
        try:
            if op == "config":
                d = {k:v for k,v in d.items() if k in ("phone","wa","low","high","days","hours","address")}
            if op == "product":
                check(d.get("state")=="live")
                if d.get("id"):
                    check(get(s,"p:"+d["id"]) is not None,404)
                for path in d["files"]:
                    if path.startswith("/file/"):
                        name = Path(path).name
                        check(get(s,"remote:"+name) or get(s,"f:"+name,{}).get("public"),403)
            execute(s,r,op,d)
            s.flush()
            if op != "delete-product":
                execute(s,r,"publish",{})
                s.flush()
            return owner_snapshot(s)
        except (KeyError,ValueError,TypeError,AttributeError,IndexError,ArithmeticError):
            raise HTTPException(400)
