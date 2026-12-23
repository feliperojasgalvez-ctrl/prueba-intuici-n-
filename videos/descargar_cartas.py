"""Descarga de Wikimedia Commons los 22 arcanos originales de Rider-Waite (dominio público)."""

import pathlib
import re, time, json, html, hashlib, urllib.request, urllib.error

D = pathlib.Path(__file__).parent / "cartas"
D.mkdir(exist_ok=True)
J = D / "origen.json"
N = "00_Fool 01_Magician 02_High_Priestess 03_Empress 04_Emperor 05_Hierophant 06_Lovers 07_Chariot 08_Strength 09_Hermit 10_Wheel_of_Fortune 11_Justice 12_Hanged_Man 13_Death 14_Temperance 15_Devil 16_Tower 17_Star 18_Moon 19_Sun 20_Judgement 21_World".split()


def get(u):
    for k in range(8):
        try:
            return urllib.request.urlopen(
                urllib.request.Request(u, headers={"User-Agent": "video-generator/1.0 (Python-urllib)"}),
                timeout=40,
            ).read()
        except urllib.error.HTTPError as e:
            if e.code != 429:
                raise
            time.sleep(min(int(e.headers.get("retry-after") or 10), 60) + 1)
    raise RuntimeError("429 persistente")


O = json.loads(J.read_text()) if J.exists() else {}
for n in N:
    if n[:2] in O:
        continue
    try:
        p = "https://commons.wikimedia.org/wiki/File:RWS_Tarot_" + n + ".jpg"
        h = get(p).decode()
        u = re.search(r'class="fullImageLink".*?href="(https://upload\.wikimedia\.org/[^"]+)"', h, re.S)[1]
        t = html.unescape(
            re.sub(
                r"\s+", " ", re.sub(r"<[^>]+>", " ", re.sub(r"<(script|style).*?</\1>", "", h, flags=re.S))
            )
        )
        pd = ("publicdomain/mark/1.0" in h, "public domain in the United States" in t)
        src = (re.search(r" Source (.{0,90})", t) or [0, ""])[1]
        d = (re.search(r" Date (.{0,30})", t) or [0, ""])[1]
        assert all(pd), "licencia no confirmada"
        b = get(u)
        assert b[:2] == b"\xff\xd8"
        (D / f"{n[:2]}.jpg").write_bytes(b)
        O[n[:2]] = dict(pagina=p, url=u, pd=pd, fuente=src, fecha=d, sha1=hashlib.sha1(b).hexdigest())
        print(n, len(b) // 1024, "KB", pd, d[:12], "|", src[:60], flush=True)
    except Exception as e:
        print(n, "ERROR", repr(e), flush=True)
    J.write_text(json.dumps(O, indent=1))
    time.sleep(0.7)
