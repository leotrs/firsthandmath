"""Place an exploration page that RSM built inside the content page shell.

    compose.py SHELL PAGE_JSON RSM_HTML OUT_HTML

OUT_HTML is the shell with RSM's head added to the shell's head, RSM's body in the
shell's body slot, and the colophon filled from PAGE_JSON. The page's kind (Morsel, Digestion) and its date line are RSM's eyebrow and date, in the page's source.

For a page with a "full" part in PAGE_JSON it also writes full/index.html beside OUT_HTML, the page of the
figure of the page's short, and a copy of that figure's compiled model beside the model, with .json after
its name.
"""
import json
import re
import shutil
import sys
from pathlib import Path

shell_path, page_path, rsm_path, out_path = sys.argv[1:5]
shell = open(shell_path).read()
page = json.load(open(page_path))
rsm = open(rsm_path).read()

head = re.search(r"<head>(.*?)</head>", rsm, re.S).group(1)
title = re.search(r"<title>(.*?)</title>", head, re.S)
head = re.sub(r"<title>.*?</title>", "", head, flags=re.S)
# RSM links its scripts and styles relative to the page, in static/; the site serves one copy of
# them for every page, at /rsm-static/.
head = re.sub(r"""(["'(])(?:\./)?static/""", r"\1/rsm-static/", head)
body = re.search(r"<body([^>]*)>(.*)</body>", rsm, re.S)

out = shell
# RSM's styles come first, so the shell's own stylesheet wins for the shell's markup.
out = out.replace('<link rel="stylesheet" href="/base.css">', head.strip() + '\n<link rel="stylesheet" href="/base.css">')
if title:
    out = re.sub(r"<title>.*?</title>", f"<title>{title.group(1)} · Firsthand Math</title>", out, flags=re.S)
# RSM's styles and scripts read attributes it puts on <body>.
out = out.replace("<body>", f"<body{body.group(1)}>", 1)
out = out.replace('<div class="fm-body"></div>', f'<div class="fm-body">{body.group(2)}</div>')
# A page first published elsewhere names that copy as the original, for search engines.
if page.get("canonical"):
    out = out.replace("</head>", f'<link rel="canonical" href="{page["canonical"]}">\n</head>', 1)
# The figure of the page's short, over the full screen (public/full.js). The figure has a small page of
# its own, full/index.html beside the page, with its styles, its script and a still picture inside it, so
# that a phone shows it with the first bytes. The page itself only gets the few lines that send a reader
# who asks for the figure there, before every other file of the page.
if full := page.get("full"):
    public = Path(__file__).parent.parent / "public"
    css = re.sub(r"/\*.*?\*/", "", (public / "full.css").read_text(), flags=re.S)
    css = re.sub(r"\n\s*", "\n", css).strip()
    bare = lambda js: "\n".join(line.strip() for line in js.splitlines() if line.strip() and not line.strip().startswith("//"))
    js = (public / "full.js").read_text()
    first = js.split("// site/compose.py cuts the file here")[0] + "})();"
    out = re.sub(r"<title>.*?</title>", lambda title: f"{title.group(0)}\n<script data-fm-full>\n{bare(first)}\n</script>", out, count=1, flags=re.S)
    # A picture of the figure as it opens, made by `just still NAME`, to show until the runtime is there.
    still = Path(page_path).parent / "full.svg"
    still = f'<div class="fm-full-still" aria-hidden="true">{still.read_text().strip()}</div>' if still.exists() else ""
    # The arrows on a disk that the reader drags, as in the shell, under another id: the shell comes
    # later, under the figure.
    arrows = re.search(r'<pattern id="fm-hand".*?</pattern>', shell, re.S).group(0).replace("fm-hand", "fm-full-arrows")
    icons = "\n".join(re.findall(r'<link rel="(?:icon|apple-touch-icon)"[^>]*>', shell))
    name = re.search(r"<title>.*?</title>", out, re.S).group(0)
    # Netlify sends a .json file compressed, and a .mtpc file as it is, 10 times as large.
    site = Path(out_path).resolve().parent.parent
    shutil.copyfile(f"{site}{full['model']}", f"{site}{full['model']}.json")
    figure = f"""<!doctype html>
<html lang="en" class="fm-full-on">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
{name}
<meta name="robots" content="noindex">
{icons}
<style>
{css}
</style>
<script type="module" async fetchpriority="high" src="/mathterpiece.js"></script>
<script defer fetchpriority="low" src="/count.js"></script>
</head>
<body>
<section class="fm-full" role="dialog" aria-label="{full['name']}" data-model="{full['model']}.json" data-canvas="{full['canvas']}" data-alt="{full['alt']}">
<svg width="0" height="0" style="position: absolute" aria-hidden="true"><defs>{arrows}</defs></svg>
<p class="fm-full-hint">{full['hint']}</p>
<div class="fm-full-figure" style="--fm-full-shape: {full['shape']}">{still}</div>
<div class="fm-full-ways"><a class="fm-full-read" href="../">Read the explanation <small>{full['minutes']} min</small></a><a class="fm-full-back" href="{full['video']}">Back to YouTube</a></div>
</section>
<script>
{bare(js)}
</script>
</body>
</html>
"""
    (Path(out_path).parent / "full").mkdir(exist_ok=True)
    (Path(out_path).parent / "full" / "index.html").write_text(figure)
out = out.replace("<dd>Citation</dd>", f'<dd>{page["cite"]}</dd>')
out = out.replace("<dd>Source</dd>", f'<dd>{page["source"]}</dd>')
out = out.replace("<dd>Licence</dd>", f'<dd>{page["licence"]}</dd>')
open(out_path, "w").write(out)
