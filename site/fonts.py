"""Get the fonts of the site from Google Fonts into public/fonts/, and write the rules that name them.

    just fonts

The pages load every font from the site's own server, so that no reader's address goes to Google. This
script is the only place that asks Google, on the computer of the person who runs it. It is run again for a
new family, style or letter, or for a new version of a font. The site's build does not run it: the files
that it writes are in the repository.

It writes:
  public/fonts/*.woff2     the font files, each with its version in its name, since public/_headers lets a
                           browser keep them for a year
  public/fonts/OFL-*.txt   the licence of each family (SIL Open Font License)
  public/base.css          the rules for the site's own pages, between two marked comments
  public/fonts/rsm.css     the rules for what RSM's stylesheet asks for (site/compose.py links it)
  public/full.css          the rules for the figure over the full screen, between two marked comments
and it puts the new names into the <link rel="preload"> lines of public/ and site/content-page.html.

Each family and style has one file for each set of letters (Latin, Greek, Cyrillic, ...), as Google splits
them, and a browser loads only the sets that a page has letters of (unicode-range). The files are variable
fonts, with the weights and the optical sizes in one file.
"""
import hashlib
import re
import urllib.parse
import urllib.request
from pathlib import Path

root = Path(__file__).parent.parent
fonts = root / "public" / "fonts"

# Google sends woff2 files, split into sets of letters, only to a browser that it knows to read them.
BROWSER = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36"
GOOGLE = "https://fonts.googleapis.com/css2?display=swap&"

# The site's own pages: the text (Source Serif 4) and the headings, buttons and labels (Source Sans 3).
SITE = "family=Source+Serif+4:ital,opsz,wght@0,8..60,400..600;1,8..60,400..600&family=Source+Sans+3:wght@400..700"
# What RSM's stylesheet (BRAIID) asks Google for, less what no page shows: Montserrat in italic, and Source
# Code Pro, the font for code. RSM's sidebar, menus and tooltips are in Source Sans 3 and Montserrat, and a
# reader can choose Atkinson Hyperlegible for the text in RSM's reading settings. A page with code needs
# "&family=Source+Code+Pro:ital,wght@0,200..900;1,200..900" here. Without it, code is in the reader's own
# monospace font.
RSM = ("family=Montserrat:wght@100..900&family=Source+Sans+3:ital,wght@0,200..900;1,200..900"
       "&family=Source+Serif+4:ital,opsz,wght@0,8..60,200..900;1,8..60,200..900"
       "&family=Atkinson+Hyperlegible:ital,wght@0,400;0,700;1,400;1,700")
# The figure over the full screen is drawn before anything else of its page, on a phone that came from a
# video. It gets only the letters and signs of the hint, the buttons and the names in a figure, at one
# weight of the serif: 77 KB in place of 275 KB. The page under the figure loads the whole fonts later.
FIRST = ("family=Source+Serif+4:ital,opsz,wght@0,8..60,400;1,8..60,400&family=Source+Sans+3:wght@400;500;600&text="
         + urllib.parse.quote(" ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.,:;!?'()+-=/×−·′"))


got = {}


def get(url):
    if url not in got:
        got[url] = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": BROWSER})).read()
    return got[url]


written = set()
licences = {}


def rules(query, first=False):
    """Google's rules for QUERY, with each font file saved in public/fonts/ and named in place of Google's."""
    css = get(GOOGLE + query).decode()
    out = []
    for part, body in re.findall(r"(?:/\* ([\w-]+) \*/\s*)?@font-face \{(.*?)\}", css, re.S):
        face = dict(re.findall(r"([\w-]+):\s*([^;]+);", body))
        url = re.search(r"url\((https://fonts\.gstatic\.com/[^)]+)\)", face["src"]).group(1)
        family = face["font-family"].strip("'\"")
        slug = family.lower().replace(" ", "-")
        if first:
            data = get(url)
            name = f"first-{slug}-{face['font-style']}-{hashlib.sha256(data).hexdigest()[:8]}.woff2"
            (fonts / name).write_bytes(data)
        else:
            folder, version = re.search(r"/s/(\w+)/(v\d+)/", url).groups()
            licences[slug] = folder
            # A family without a variable font has one file for each weight.
            weight = f"-{face['font-weight']}" if " " not in face["font-weight"] else ""
            name = f"{slug}-{face['font-style']}{weight}-{part}-{version}.woff2"
            if not (fonts / name).exists():
                (fonts / name).write_bytes(get(url))
        written.add(name)
        face["font-family"] = f'"{family}"'
        face["src"] = f'url("/fonts/{name}") format("woff2")'
        out.append("@font-face { " + " ".join(f"{key}: {value};" for key, value in face.items()) + " }")
    return "\n".join(out)


def between(path, start, end, text):
    """Replace what PATH has between the comments that hold START and END."""
    old = path.read_text()
    new, found = re.subn(rf"(/\*[^*]*{re.escape(start)}[^*]*\*/\n).*?(/\*[^*]*{re.escape(end)}[^*]*\*/)", lambda m: m.group(1) + text + "\n" + m.group(2), old, flags=re.S)
    assert found == 1, f"{path} must have one comment with '{start}' and one with '{end}'"
    path.write_text(new)


fonts.mkdir(exist_ok=True)
between(root / "public" / "base.css", "site/fonts.py writes", "end of the fonts", rules(SITE))
(fonts / "rsm.css").write_text(
    "/* The fonts that RSM's stylesheet asks Google for, from the site's own server. Written by site/fonts.py. */\n"
    + rules(RSM) + "\n")
between(root / "public" / "full.css", "site/fonts.py writes", "end of the fonts", rules(FIRST, first=True))

for slug, folder in licences.items():
    (fonts / f"OFL-{slug}.txt").write_bytes(get(f"https://raw.githubusercontent.com/google/fonts/main/ofl/{folder}/OFL.txt"))

# A page names the files that its first screen needs, so that the browser asks for them at once.
pages = [*(root / "public").rglob("*.html"), root / "site" / "content-page.html"]
for page in pages:
    old = page.read_text()
    new = old
    for name in written:
        stem = re.sub(r"-v\d+\.woff2$", "", name)
        new = re.sub(rf"/fonts/{re.escape(stem)}-v\d+\.woff2", f"/fonts/{name}", new)
    if new != old:
        page.write_text(new)

for path in sorted(fonts.glob("*.woff2")):
    print(f"{path.stat().st_size / 1024:7.1f} KB  {path.name}" + ("" if path.name in written else "   NOT NAMED BY ANY RULE: an older file, to delete"))
