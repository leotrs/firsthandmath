"""Record the voice of a short on a phone. The phone opens a page of this computer over the Wi-Fi, and the
page sends the recording back, into _takes/.

    just booth

A phone gives a page its microphone only over HTTPS, so this makes a certificate of its own, and the phone
warns about it once. The address holds a secret word, and every other address gives nothing.
"""
import html
import re
import secrets
import socket
import ssl
import subprocess
import sys
from datetime import datetime
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).parent.parent
KEEP = ROOT / "_build" / "booth"
TAKES = ROOT / "_takes"
PORT = 8897
LARGEST = 200_000_000
ENDINGS = {"audio/mp4": "m4a", "audio/webm": "webm", "audio/ogg": "ogg", "audio/mpeg": "mp3", "audio/x-m4a": "m4a", "audio/aac": "aac", "audio/wav": "wav"}


def own_address() -> str:
    # No packet is sent: this only asks the system which of its addresses leads out.
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
        s.connect(("192.0.2.1", 9))
        return s.getsockname()[0]


def certificate(address: str) -> tuple[Path, Path]:
    cert, key = KEEP / f"{address}.pem", KEEP / f"{address}.key"
    if not cert.exists():
        subprocess.run(
            ["openssl", "req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "365", "-keyout", str(key), "-out", str(cert),
             "-subj", "/CN=Recording booth", "-addext", f"subjectAltName=IP:{address}", "-addext", "extendedKeyUsage=serverAuth"],
            check=True, capture_output=True,
        )
        key.chmod(0o600)
    return cert, key


def script(name: str) -> str:
    """The script of a short, one paragraph for each part, from its recording page."""
    page = (ROOT / "site" / "dev" / f"short-{name}.html").read_text(encoding="utf-8")
    beats = re.findall(r'<div class="beat">.*?<p>(.*?)</p>', page, re.S)
    return "".join(f"<p>{html.escape(html.unescape(' '.join(re.sub('<.*?>', '', b).split())))}</p>" for b in beats)


class Booth(BaseHTTPRequestHandler):
    def name(self) -> str | None:
        m = re.fullmatch(rf"/{WORD}/([a-z]+)", self.path)
        return m[1] if m and (ROOT / "site" / "dev" / f"short-{m[1]}.html").exists() else None

    def answer(self, status: int, body: str = "", kind: str = "text/plain") -> None:
        data = body.encode()
        self.send_response(status)
        self.send_header("Content-Type", f"{kind}; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self) -> None:
        name = self.name()
        if not name:
            return self.answer(404)
        page = (ROOT / "site" / "booth.html").read_text(encoding="utf-8")
        self.answer(200, page.replace("<!-- script -->", script(name)), "text/html")

    def do_POST(self) -> None:
        name = self.name()
        size = int(self.headers.get("Content-Length") or 0)
        ending = ENDINGS.get((self.headers.get("Content-Type") or "").split(";")[0].strip())
        if not name or not ending or not 0 < size <= LARGEST:
            return self.answer(400)
        TAKES.mkdir(exist_ok=True)
        file = TAKES / f"short-{name}-{datetime.now():%Y%m%d-%H%M%S}.{ending}"
        part = file.with_suffix(".part")
        with part.open("wb") as out:
            while size:
                block = self.rfile.read(min(size, 1 << 16))
                if not block:
                    part.unlink()
                    return None
                out.write(block)
                size -= len(block)
        part.rename(file)
        print("recording", file, flush=True)
        self.answer(200, file.name)

    def log_message(self, *_) -> None:
        pass


KEEP.mkdir(parents=True, exist_ok=True)
word = KEEP / "word"
if not word.exists():
    word.write_text("".join(secrets.choice("abcdefghjkmnpqrstuvwxyz23456789") for _ in range(8)))
WORD = word.read_text().strip()

if __name__ == "__main__":
    address = sys.argv[1] if len(sys.argv) > 1 else own_address()
    context = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    context.load_cert_chain(*certificate(address))
    server = ThreadingHTTPServer((address, PORT), Booth)
    server.socket = context.wrap_socket(server.socket, server_side=True, do_handshake_on_connect=False)
    for page in sorted((ROOT / "site" / "dev").glob("short-*.html")):
        print(f"https://{address}:{PORT}/{WORD}/{page.stem.removeprefix('short-')}", flush=True)
    server.serve_forever()
