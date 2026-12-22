import os, threading, time, webbrowser, getpass, sqlite3
from pathlib import Path
from dotenv import load_dotenv
import uvicorn

os.chdir(Path(__file__).resolve().parent)
load_dotenv()
db = Path(os.getenv("NM_DATA", "data")) / "v6.db"
configured = False
if db.exists() and not os.getenv("DATABASE_URL"):
    try:
        with sqlite3.connect(db) as con:
            configured = bool(
                con.execute("SELECT 1 FROM nm_records WHERE key='auth'").fetchone()
            )
    except sqlite3.Error:
        pass
if not configured and len(os.getenv("NM_PASSWORD", "")) < 12:
    while True:
        pwd = getpass.getpass(
            "Yangi admin paroli (kamida 12 belgi, yozuv korinmaydi): "
        )
        if len(pwd) >= 12 and pwd == getpass.getpass("Takrorlang: "):
            os.environ["NM_PASSWORD"] = pwd
            break
server = uvicorn.Server(uvicorn.Config("main:app", host="127.0.0.1", port=8000))


def open_browser():
    while not server.started:
        time.sleep(0.1)
    webbrowser.open("http://127.0.0.1:8000/")


threading.Thread(target=open_browser, daemon=True).start()
server.run()
