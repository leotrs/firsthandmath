// Makes the thumbnail of each short from its own figure: a short title, the figure with the hand on it,
// and the address of the site (version D, chosen by the author on 2026-11-26), 2160 by 3840 pixels, the
// size that YouTube recommends for a Short, in the site's light colors.
//
//   node site/thumbnails.mjs [URL]
//
// URL serves the built site (_site/, with `just site` run), http://localhost:8790 by default. The pictures
// are written to thumbnails/short-NAME.png.
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";

const [url = "http://localhost:8790"] = process.argv.slice(2);
const mtp = process.env.MATHTERPIECE ?? join(process.env.HOME, "aris/mathterpiece");
const { chromium } = createRequire(join(mtp, "web/package.json"))("playwright");

// The step of the short whose figure is shown, how far down the figure starts, in points, and how much
// it is enlarged.
const SHORTS = [
  { name: "inversion", title: "Inversion", subtitle: "in a circle", step: 13, top: 60, scale: 1.4 },
  { name: "naming", title: "A naming problem", subtitle: "linear independence", step: 1, top: 170, scale: 1 },
  { name: "cubic", title: "Tangents to a cubic", subtitle: "and the areas that they cut off", step: 7, top: 125, scale: 1 },
];

mkdirSync("thumbnails", { recursive: true });
const browser = await chromium.launch();
for (const { name, title, subtitle, step, top, scale } of SHORTS) {
  const page = await browser.newPage({ viewport: { width: 405, height: 720 }, deviceScaleFactor: 16 / 3, colorScheme: "light" });
  await page.goto(`${url}/dev/short-${name}/?render`);
  await page.waitForFunction(() => document.getElementById("short")?.hasAttribute("data-mtp-ready") && document.querySelector('mtp-stepper [data-mtp-input="next"]'));
  await page.waitForTimeout(800);
  for (let k = 0; k < step; k++) {
    await page.evaluate(() => document.querySelector('mtp-stepper [data-mtp-input="next"]').click());
    await page.waitForTimeout(150);
    await page.waitForFunction(() => !document.querySelector("mtp-stepper").hasAttribute("data-mtp-playing"), null, { timeout: 30000 });
  }
  await page.addStyleTag({ content: `
    .frame { color-scheme: light !important; padding-top: ${top}px !important; }
    .frame mtp-canvas { width: 86% !important; margin: 0 7% !important; transform: scale(${scale}); }
    .caption { display: none; }
    .thumb { position: absolute; left: 0; right: 0; text-align: center; font-family: var(--fm-serif); }
    .thumb b { display: block; font-weight: 600; font-size: 40px; line-height: 1.15; }
    .thumb span { font-size: 23px; }
    .thumb.address { bottom: 40px; font: 600 19px/1 var(--fm-sans); color: var(--fm-quiet); }` });
  await page.evaluate(([title, subtitle]) => {
    document.querySelector(".frame").insertAdjacentHTML("beforeend",
      `<div class="thumb" style="top: 44px"><b>${title}</b><span>${subtitle}</span></div><div class="thumb address">firsthandmath.com</div>`);
  }, [title, subtitle]);
  await page.waitForTimeout(600);
  await page.screenshot({ path: `thumbnails/short-${name}.png` });
  await page.close();
}
await browser.close();
