"""Put the figures of the shorts into the built home page.

    home.py SITE

SITE is the built site (_site/), whose index.html has the line <!-- shorts --> where they go. Each
exploration whose page.json has a "home" part gets one figure: the one of its "full" part, with the still
picture explorations/NAME/full.svg until the runtime is there (public/home.js). "order" is its place, 1 for
the newest short.
"""

import json
import re
import shutil
import sys
from pathlib import Path

site = Path(sys.argv[1])
shorts = []
for path in Path("explorations").glob("*/page.json"):
    page = json.loads(path.read_text())
    if "home" in page:
        shorts.append((page["home"]["order"], path.parent.name, page["home"], page["full"]))

out = ""
for _, name, home, full in sorted(shorts, key=lambda short: short[0]):
    # The still pictures are on one page, so the ids in each get the name of its exploration.
    still = Path("explorations", name, "full.svg").read_text().strip().replace("fm-still-mtp-", f"fm-still-{name}-")
    model = f"{full['model']}.json"
    # Netlify sends a .json file compressed, and a .mtpc file as it is.
    if Path(f"{site}{full['model']}").exists():
        shutil.copyfile(f"{site}{full['model']}", f"{site}{model}")
    out += f"""<section class="fm-stage" id="{name}">
<div class="fm-room" style="--fm-shape: {full['shape']}" data-name="{name}" data-model="{model}" data-canvas="{full['canvas']}" data-alt="{full['alt']}"><div class="fm-still" aria-hidden="true">{still}</div></div>
<div class="fm-words"><span class="fm-kind">{home['kind']}</span><h2>{home['title']}</h2><p>{home['line']}</p></div>
<a class="fm-read" href="/{name}/">Read the explanation <small>{full['minutes']} min</small></a>
</section>
"""
arrows = re.search(r'<pattern id="fm-hand".*?</pattern>', Path("site/content-page.html").read_text(), re.S).group(0)
index = site / "index.html"
text = index.read_text()
assert text.count("<!-- shorts -->") == 1
index.write_text(text.replace("<!-- shorts -->", f'<svg width="0" height="0" style="position: absolute; color-scheme: dark" aria-hidden="true"><defs>{arrows}</defs></svg>\n{out}'))
