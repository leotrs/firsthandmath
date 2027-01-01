"""Refuse to publish a widget whose static picture is older than its figure.

    check_statics.py

A widget's pictures (figs/X-*.png, made by `just statics`) show its figure X.mtp at its starting
position, or in a state listed in figs/X.states.json. When X.mtp has changed since, the pictures may show
an old figure, so this lists them and fails.

The same holds for the still picture of a page's full-screen figure (full.svg, made by `just still`): its
figure is the model named in the "full" part of page.json, written in the page's folder or in site/dev/.
"""
import json
import sys
from pathlib import Path

stale = []
for figure in sorted(Path("explorations").glob("*/*.mtp")):
    for picture in sorted((figure.parent / "figs").glob(f"{figure.stem}-*.png")):
        if picture.stat().st_mtime < figure.stat().st_mtime:
            stale.append((picture, "statics"))
for page in sorted(Path("explorations").glob("*/page.json")):
    full = json.loads(page.read_text()).get("full")
    if not full:
        continue
    source = Path(full["model"]).with_suffix(".mtp").name
    figure = next(f for f in (page.parent / source, Path("site/dev") / source) if f.exists())
    picture = page.parent / "full.svg"
    if not picture.exists() or picture.stat().st_mtime < figure.stat().st_mtime:
        stale.append((picture, "still"))
if stale:
    print("Pictures missing or older than their figures; run `just statics NAME` or `just still NAME`:")
    for picture, recipe in stale:
        print(f"  {picture}  (just {recipe} {picture.parts[1]})")
    sys.exit(1)
