// Makes the still picture of an exploration's full-screen figure: the figure as it opens, as the SVG that
// the runtime draws. The page shows it until the runtime is there (public/full.js).
//
//   node site/still.mjs NAME URL
//
// URL serves the built site (_site/), with NAME built. The figure is the model and the canvas of the
// "full" part of explorations/NAME/page.json, and the picture goes to explorations/NAME/full.svg. It is
// taken at the moment the canvas is ready (mathterpiece docs/canvas-lifecycle.md), before its on-ready
// moves anything.
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";

const [name, url] = process.argv.slice(2);
const mtp = process.env.MATHTERPIECE ?? join(process.env.HOME, "aris/mathterpiece");
const { chromium } = createRequire(join(mtp, "web/package.json"))("playwright");

const full = JSON.parse(readFileSync(join("explorations", name, "page.json"), "utf8")).full;
if (!full) {
  console.log(`explorations/${name}/page.json has no "full" part`);
  process.exit(1);
}

// The figure is placed once the fonts are there, in case the runtime measures a name. The width is that of
// a phone. public/full.js fits the parts that have a fixed size on the screen to any other width.
const page = `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="/base.css">
<script type="module" src="/mathterpiece.js"></script><style>body{margin:0} mtp-canvas{display:block;width:330px}</style></head><body>
<script type="module">
await Promise.all(['italic 20px "Source Serif 4"', '20px "Source Serif 4"', '14px "Source Sans 3"'].map((font) => document.fonts.load(font)));
document.body.insertAdjacentHTML("beforeend", '<mtp-model id="still" src="${full.model}"></mtp-model><mtp-canvas model="still" name="${full.canvas}"></mtp-canvas>');
</script></body></html>`;
writeFileSync(join("_site", name, "still-capture.html"), page);

const browser = await chromium.launch();
const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
p.on("pageerror", (e) => console.log("ERROR", String(e)));
await p.addInitScript(() => {
  window.still = new Promise((done) => {
    new MutationObserver((changes) => {
      const canvas = changes.map((change) => change.target).find((el) => el.localName === "mtp-canvas" && el.hasAttribute("data-mtp-ready"));
      if (!canvas) return;
      const svg = canvas.querySelector("svg").cloneNode(true);
      // A shape that is not seen in this state, and what only the runtime reads, only make the page larger.
      for (const unseen of svg.querySelectorAll('[opacity="0"]')) unseen.remove();
      for (const el of svg.querySelectorAll("*")) {
        el.removeAttribute("data-mtp-id");
        el.removeAttribute("pointer-events");
        el.style.removeProperty("cursor");
        if (el.getAttribute("style") === "") el.removeAttribute("style");
      }
      done(svg.outerHTML);
    }).observe(document, { attributes: true, subtree: true, attributeFilter: ["data-mtp-ready"] });
  });
});
await p.goto(`${url}/${name}/still-capture.html`);
const svg = await p.evaluate(() => window.still);
await browser.close();

// The live figure is in the page beside the picture for a moment, and the runtime gives its parts the same ids.
const out = join("explorations", name, "full.svg");
writeFileSync(out, svg.replace(/(id="|url\((?:&quot;)?#)mtp-/g, "$1fm-still-mtp-") + "\n");
console.log(out, svg.length, "bytes");
