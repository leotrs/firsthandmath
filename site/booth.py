"""The recording booth: a page for a phone with the script of a short and a recorder. It is online at an address
with a secret word, apart from the site, and it uploads each recording to a private store.

    booth.py build            write the booth into _build/booth/, for `just booth` to put online
    booth.py build NAME TEXT  the same, with a page for one sentence of a short that is said again
    booth.py fetch [--wait]   bring new recordings into _takes/ and delete them online; --wait waits for one
"""
import html
import json
import re
import secrets
import shutil
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).parent.parent
OUT = ROOT / "_build" / "booth"
TAKES = ROOT / "_takes"
ADDRESS = "https://booth--firsthandmath.netlify.app"


def word(name: str) -> str:
    """A secret word, made once and kept out of the repository."""
    file = ROOT / "_build" / f"booth-{name}"
    if not file.exists():
        file.parent.mkdir(exist_ok=True)
        size = 8 if name == "send" else 32
        file.write_text("".join(secrets.choice("abcdefghjkmnpqrstuvwxyz23456789") for _ in range(size)))
        file.chmod(0o600)
    return file.read_text().strip()


def script(page: str) -> str:
    """The script of a short, one paragraph for each part, from its recording page."""
    page = re.sub(r'<span data-step="\d+" data-silent>.*?</span>', "", page)
    beats = [b for b in re.findall(r'<div class="beat">.*?<p>(.*?)</p>', page, re.S) if b.strip()]
    return "".join(f"<p>{html.escape(html.unescape(' '.join(re.sub('<.*?>', '', b).split())))}</p>" for b in beats)


def build() -> None:
    send = word("send")
    pages = OUT / "pages"
    if pages.exists():
        shutil.rmtree(pages)
    template = (ROOT / "site" / "booth.html").read_text(encoding="utf-8")
    for short in sorted((ROOT / "site" / "dev").glob("short-*.html")):
        name = short.stem.removeprefix("short-")
        folder = pages / send / name
        folder.mkdir(parents=True)
        text = template.replace("<!-- script -->", script(short.read_text(encoding="utf-8"))).replace("__SEND__", send).replace("__NAME__", name)
        (folder / "index.html").write_text(text, encoding="utf-8")
        print(f"{ADDRESS}/{send}/{name}/")
    if len(sys.argv) > 3:
        # Its recordings are called short-NAMEagain-DATE, so that nothing takes them for the whole short.
        name, sentence = sys.argv[2], sys.argv[3]
        folder = pages / send / f"{name}-again"
        folder.mkdir()
        text = template.replace("<!-- script -->", f"<p>{html.escape(sentence)}</p>").replace("__SEND__", send).replace("__NAME__", f"{name}again")
        (folder / "index.html").write_text(text, encoding="utf-8")
        print(f"{ADDRESS}/{send}/{name}-again/")
    functions = OUT / "functions"
    functions.mkdir(parents=True, exist_ok=True)
    source = (ROOT / "site" / "booth.mjs").read_text(encoding="utf-8")
    (functions / "take.mjs").write_text(source.replace("__SEND__", send).replace("__FETCH__", word("fetch")), encoding="utf-8")
    (OUT / "package.json").write_text(json.dumps({"private": True, "type": "module", "dependencies": {"@netlify/blobs": "10.0.0"}}), encoding="utf-8")


def ask(method: str = "GET", key: str | None = None) -> bytes:
    query = "?" + urllib.parse.urlencode({"key": key}) if key else ""
    request = urllib.request.Request(f"{ADDRESS}/take/{word('fetch')}{query}", method=method, headers={"User-Agent": "booth"})
    with urllib.request.urlopen(request, timeout=60) as answer:
        return answer.read()


def fetch() -> list[Path]:
    takes: dict[str, list[str]] = {}
    for key in json.loads(ask()):
        takes.setdefault(key.split("/")[0], []).append(key)
    found = []
    for name, parts in sorted(takes.items()):
        if len(parts) != int(parts[0][-2:]):
            continue
        TAKES.mkdir(exist_ok=True)
        (TAKES / name).write_bytes(b"".join(ask(key=key) for key in sorted(parts)))
        for key in parts:
            ask("DELETE", key)
        found.append(TAKES / name)
    return found


if __name__ == "__main__":
    if sys.argv[1] == "build":
        build()
    else:
        while True:
            try:
                found = fetch()
            except OSError as e:
                # A moment without a connection is no reason to stop waiting.
                if "--wait" not in sys.argv:
                    raise
                print(f"{time.strftime('%H:%M:%S')} {e}", flush=True)
                found = []
            if found or "--wait" not in sys.argv:
                break
            time.sleep(10)
        print("\n".join(map(str, found)) or "nothing new")
