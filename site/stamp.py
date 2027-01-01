"""Put a mark of its content after the address of each file that the page of a short loads.

    stamp.py SITE PAGE

A browser keeps files for a while without asking for them again, so a recording page with a new script
was once shown with the old figure. With a new mark the address is new, and the browser has to ask.
"""
import hashlib
import re
import sys
from pathlib import Path

site, page = Path(sys.argv[1]), Path(sys.argv[2])


def marked(match: re.Match) -> str:
    file = site / match[2].lstrip("/")
    assert file.exists(), f"{page} loads {match[2]}, which is not built: run `just build NAME` first"
    return f'{match[1]}="{match[2]}?v={hashlib.sha256(file.read_bytes()).hexdigest()[:10]}"'


text = page.read_text(encoding="utf-8")
page.write_text(re.sub(r'\b(src|href)="(/[^"?]+\.(?:mtpc|js|css))"', marked, text), encoding="utf-8")
