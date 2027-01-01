"""Serve _site/ on this computer at http://127.0.0.1:PORT, and let no browser keep a file of it.

    serve.py PORT
"""
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


class Fresh(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


site = Path(__file__).parent.parent / "_site"
ThreadingHTTPServer(("127.0.0.1", int(sys.argv[1])), partial(Fresh, directory=str(site))).serve_forever()
