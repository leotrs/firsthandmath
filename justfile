# Firsthand Math. The site is built into _site/:
#   just site          the site's own pages (public/) and the one copy of the mathterpiece runtime
#   just build NAME    one exploration, explorations/NAME/, into _site/NAME/
#   just dev NAME      serve the site and rebuild NAME on every change
#   just all           the site and every exploration
#   just deploy        build everything and publish _site/ to Netlify
#   just preview       build everything and publish _site/ to a draft address on Netlify
#   just short NAME    the dev page of one short, where its narration is recorded
#   just statics NAME  capture NAME's widgets once each is ready, for RSM's tooltips
#   just still NAME    the still picture of NAME's full-screen figure, for the first second on a phone
#   just fonts         get the fonts from Google Fonts into public/fonts/ again (site/fonts.py says when)
# Every tool runs through uv from the local development checkouts of mathterpiece and RSM.
# Each exploration is a folder holding NAME.rsm, its figures' .mtp files, figs/*.html placing
# them, and page.json with its colophon.

mtp := env("MATHTERPIECE", home_directory() / "aris/mathterpiece")
rsm := env("RSM", home_directory() / "aris/rsm")

site:
    mkdir -p _site
    cp -R public/. _site/
    # The figures of the shorts, on the home page. Their models come with `just build NAME`.
    uv run --no-project python site/home.py _site
    # The runtime is built from the local mathterpiece checkout, so the site runs its current source.
    cd {{mtp}}/web && pnpm build >/dev/null
    cp {{mtp}}/web/dist/mathterpiece.js _site/mathterpiece.js
    # The empty content page, to look at while it is designed.
    mkdir -p _site/content-page
    cp site/content-page.html _site/content-page/index.html
    # Dev-only pages, such as a short's script beside its page and frame; never deployed.
    mkdir -p _site/dev
    cp site/dev/short.css site/dev/short.js _site/dev/
    # One copy of RSM's scripts, styles and MathJax for every page, from the local RSM checkout.
    mkdir -p _site/rsm-static
    cp -R {{rsm}}/rsm/static/. _site/rsm-static/
    # RSM's build puts BRAIID's stylesheet in static/ too, from its own folder.
    cp {{rsm}}/braiid/braiid.css _site/rsm-static/braiid.css
    # No page asks another server for anything: RSM's files would, for fonts and as a fallback for MathJax.
    uv run --no-project python site/own_server.py _site/rsm-static

# The dev page of one short, with its figure when that is not one of an exploration's.
short name:
    #!/usr/bin/env bash
    set -euo pipefail
    mkdir -p _site/dev/short-{{name}}
    cp site/dev/short-{{name}}.html _site/dev/short-{{name}}/index.html
    if [ -f site/dev/short-{{name}}.mtp ]; then
      mkdir -p _build/dev
      cp house.mtp site/dev/short-{{name}}.mtp _build/dev/
      uv run --project {{mtp}} mtp compile _build/dev/short-{{name}}.mtp -o _site/dev/short-{{name}}/short-{{name}}.mtpc
    fi
    uv run --no-project python site/stamp.py _site _site/dev/short-{{name}}/index.html

build name:
    #!/usr/bin/env bash
    set -euo pipefail
    dir=explorations/{{name}}
    stage=_build/{{name}}
    mkdir -p "$stage" "_site/{{name}}"
    cp -R "$dir"/. "$stage"/
    # A figure imports house.mtp from its own folder.
    cp house.mtp "$stage"/
    for fig in "$stage"/*.mtp; do
      [ "$(basename "$fig")" = house.mtp ] && continue
      uv run --project {{mtp}} mtp compile "$fig" -o "$stage/figs/$(basename "$fig" .mtp).mtpc"
    done
    # RSM writes the page, its assets and its own copy of static/ into the build folder. Only the
    # page's assets go to the site; static/ is served once, at /rsm-static/ (just site).
    # A morsel or an opinion is too short for RSM's sidebar (BRAND.md). A digestion keeps it.
    bar=
    if grep -qE '^  :eyebrow: (Morsel|Opinion)' "$dir/{{name}}.rsm"; then bar=--no-sidebar; fi
    (cd "$stage" && uv run --project {{rsm}} rsm build {{name}}.rsm $bar --css ../../theme/page.css -o out/index.html)
    mkdir -p "_site/{{name}}/assets"
    cp -R "$stage"/out/assets/. "_site/{{name}}/assets/"
    # The page shows the figure of its short over the full screen (public/full.js). A short with a
    # figure of its own has it in site/dev/, and the page's assets get a compiled copy.
    if [ -f site/dev/short-{{name}}.mtp ]; then
      mkdir -p _build/dev "_site/{{name}}/assets/figs"
      cp house.mtp site/dev/short-{{name}}.mtp _build/dev/
      uv run --project {{mtp}} mtp compile _build/dev/short-{{name}}.mtp -o "_site/{{name}}/assets/figs/short-{{name}}.mtpc"
    fi
    uv run --no-project python site/compose.py site/content-page.html "$dir"/page.json "$stage"/out/index.html "_site/{{name}}/index.html"

# The site's own pages and every exploration.
all:
    #!/usr/bin/env bash
    set -euo pipefail
    # From an empty _site/, so that nothing left from an earlier build is published.
    if [ -d _site ]; then rm -r _site; fi
    just site
    for dir in explorations/*/; do just build "$(basename "$dir")"; done
    # After the explorations, since the short on inversion loads a figure of its exploration.
    for name in inversion naming cubic; do just short $name; done

# Build everything and publish it to the Netlify site this folder is linked to (netlify link).
deploy: check-statics all
    # The empty content page and the dev pages are only for working on the site.
    rm -r _site/content-page _site/dev
    npx -y netlify-cli@27.16.2 deploy --dir _site --prod

# Build everything and publish it to a draft address on Netlify, apart from the live site, to
# look at on a phone or send to someone. Each run gets a new address, printed at the end.
preview: check-statics all
    rm -r _site/content-page _site/dev
    npx -y netlify-cli@27.16.2 deploy --dir _site --json | uv run --no-project python -c "import json, sys; print(json.load(sys.stdin)['deploy_url'])"

# Capture each widget of NAME once it is ready, light and dark, into its figs/ folder: the
# pictures RSM shows in a reference's tooltip and in place of the figure without JavaScript.
statics name:
    #!/usr/bin/env bash
    set -euo pipefail
    [ -f _site/mathterpiece.js ] || just site
    just build {{name}}
    uv run --no-project python -m http.server 8797 --directory _site >/dev/null 2>&1 &
    server=$!
    trap 'kill $server' EXIT
    sleep 1
    MATHTERPIECE={{mtp}} node site/statics.mjs {{name}} http://localhost:8797
    rm _site/{{name}}/statics-capture.html

# Make the still picture of NAME's full-screen figure, explorations/NAME/full.svg, which the page shows
# until the runtime is there (public/full.js). To run again after every change to that figure.
still name:
    #!/usr/bin/env bash
    set -euo pipefail
    [ -f _site/mathterpiece.js ] || just site
    just build {{name}}
    uv run --no-project python -m http.server 8798 --directory _site >/dev/null 2>&1 &
    server=$!
    trap 'kill $server' EXIT
    sleep 1
    MATHTERPIECE={{mtp}} node site/still.mjs {{name}} http://localhost:8798
    rm _site/{{name}}/still-capture.html
    # The page has the picture in its head, so it is built again.
    just build {{name}}

# Get the site's fonts from Google Fonts into public/fonts/, and write the rules that name them. The pages
# load them from the site's own server. Only for a new family, style, letter or version (site/fonts.py).
fonts:
    uv run --no-project python site/fonts.py

# Refuse to publish while a widget's static pictures are older than its figure.
check-statics:
    uv run --no-project python site/check_statics.py

# Serve the site, rebuild NAME on every change to it, and reload the open pages.
dev name:
    uv run --no-project --with livereload python site/dev.py {{name}}

# Put the recording booth online, apart from the site, at an address with a secret word. It prints one address
# for each short, to open on a phone.
booth *again:
    uv run --no-project python site/booth.py build {{again}}
    cd _build/booth && npm install --silent --no-audit --no-fund
    npx -y netlify-cli@27.16.2 deploy --alias booth --dir _build/booth/pages --functions _build/booth/functions

# Bring the recordings from the booth into _takes/.
takes *wait:
    uv run --no-project python site/booth.py fetch {{wait}}

# The video of a recording from the phone: find the phrases in the voice, then draw the figure in time with them.
# Needs `just serve`.
video take:
    uv run --no-project --python 3.12 --with faster-whisper --with numpy python site/align.py {{take}}
    node site/render-short.mjs {{without_extension(take)}}.json

# Serve the built site.
serve port="8896":
    uv run --no-project python site/serve.py {{port}}
