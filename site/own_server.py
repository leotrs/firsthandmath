"""Change the site's copy of RSM's files so that no page asks another server for anything.

    own_server.py FOLDER

FOLDER is the site's copy of RSM's static files (_site/rsm-static/). RSM's own checkout is not changed.

  braiid.css    imports its fonts from Google. These lines are left out: the site has the fonts in
                public/fonts/, and site/compose.py links them.
  libraries.js  loads MathJax and pseudocode.js from this folder, and from a CDN when that fails. The
                addresses of the CDN are emptied, so a file that fails to load is not asked for elsewhere.

The build stops here when RSM has changed and a line is not found, or when a stylesheet of the folder
would still load from another server.
"""
import re
import sys
from pathlib import Path

folder = Path(sys.argv[1])

sheet = folder / "braiid.css"
text, found = re.subn(r"@import url\('https://fonts\.googleapis\.com/[^']*'\);\n?", "", sheet.read_text())
assert found, f"{sheet} does not import fonts from Google any more: check how RSM loads its fonts now"
sheet.write_text(text)

loader = folder / "libraries.js"
text, found = re.subn(r"'https://cdn\.jsdelivr\.net/[^']*'", "''", loader.read_text())
assert found == 2, f"{loader} was expected to name two files on cdn.jsdelivr.net, and names {found}"
loader.write_text(text)

for sheet in folder.rglob("*.css"):
    loads = re.findall(r"""(?:url\(|@import\s+)["']?(?:https?:)?//[^)"'\s]+""", sheet.read_text())
    assert not loads, f"{sheet} would load from another server: {loads}"
