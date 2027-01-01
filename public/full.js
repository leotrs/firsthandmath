// A viewer of a short comes to the page of its morsel, and finds the figure of the short over the full
// screen, as in the last frame of the video. The figure has a page of its own, /NAME/full/, with nothing
// in it but the hint, the buttons, a still picture of the figure and this script, so that a phone shows
// it with the first bytes. The live figure comes as soon as the runtime is there, and only then this
// script puts the page of the morsel under the figure. The figure has a model of its own, so nothing that
// is changed here changes the figure on the page.
//
// site/compose.py puts this file in both pages: the first part in the page of the morsel, and all of it in
// the page of the figure. After a change here, build the pages again (just build NAME).
(() => {
  // The address of the full-screen figure is known only in these three lines. Today it is the address of
  // the page with #play after it. asked() is true at the address of the figure, under() returns the
  // address of the page, and SHOWN is the address of the figure, written from the folder of the figure's
  // own page. For /inversion/?full=t: a test of location.search, location.pathname, and "../?full=t". The
  // address must stay in the folder of the page, since the page links to its own files from there.
  const asked = () => location.hash === "#play";
  const under = () => location.pathname + location.search;
  const SHOWN = "../#play";

  const layer = document.querySelector(".fm-full");
  if (!layer) {
    // On the page of the morsel: a reader who asks for the figure is sent to the figure's page.
    const go = () => {
      if (!asked()) return;
      // The browser has begun to load the files of this page, and would go on until the server answers
      // with the figure's page. On a slow connection that delays the figure by 0.3 s (measured).
      stop();
      // For public/count.js: on the figure's page the browser names this page as the one before it.
      const outside = document.referrer && new URL(document.referrer).host !== location.host ? document.referrer : "";
      const from = new URLSearchParams(location.search).get("ref") || outside;
      location.replace("full/" + (from ? `?ref=${encodeURIComponent(from)}` : ""));
    };
    go();
    addEventListener("hashchange", go);
    addEventListener("popstate", go);
    return;
  }
  // site/compose.py cuts the file here: the page of the morsel gets the lines above, and the page of the
  // figure gets all of them.
  window.fmFrom = new URLSearchParams(location.search).get("ref");
  history.replaceState(null, "", SHOWN);

  // The page is put under the figure this long after the figure is drawn, in ms. The scripts of the page
  // keep a slow phone busy for seconds, and the hand that shows what to drag would move in jumps.
  const PAUSE = 4500;

  const root = document.documentElement;
  const set = layer.dataset;
  const read = layer.querySelector(".fm-full-read");
  // The link was written for the address of this file, which is one folder deeper than the address shown.
  read.href = under();
  const wait = (ms) => new Promise((go) => setTimeout(go, ms));
  const loaded = (el) => new Promise((go) => {
    el.addEventListener("load", go, { once: true });
    el.addEventListener("error", go, { once: true });
  });

  const HAND = ["M8 13v-8.5a1.5 1.5 0 0 1 3 0v7.5", "M11 11.5v-2a1.5 1.5 0 1 1 3 0v2.5", "M14 10.5a1.5 1.5 0 0 1 3 0v1.5",
    "M17 11.5a1.5 1.5 0 0 1 3 0v4.5a6 6 0 0 1 -6 6h-2h.208a6 6 0 0 1 -5.012 -2.7a69.74 69.74 0 0 1 -.196 -.3c-.312 -.479 -1.407 -2.388 -3.286 -5.728a1.5 1.5 0 0 1 .536 -2.022a1.867 1.867 0 0 1 2.28 .28l1.47 1.47"];
  const hand = (color, width) => `<g style="stroke: var(${color})" stroke-width="${width}">${HAND.map((d) => `<path d="${d}"/>`).join("")}</g>`;
  layer.insertAdjacentHTML("beforeend", `<svg width="0" height="0" style="position: absolute" aria-hidden="true"><defs><pattern id="fm-finger" patternContentUnits="objectBoundingBox" width="1" height="1"><g transform="translate(0.3186 0.5573) scale(0.0191 -0.0191)" fill="none" stroke-linecap="round" stroke-linejoin="round">${hand("--fm-paper", 5)}${hand("--fm-ink", 2)}</g></pattern></defs></svg>`);

  let still = layer.querySelector(".fm-full-still");
  let held = false;
  let arrived = false;

  // The runtime draws names, dots and arrowheads at a fixed number of screen pixels, and the still picture
  // has them at the size for the width at which it was made. Here they get the size for this screen.
  const fit = () => {
    const svg = still?.querySelector("svg");
    const width = still?.getBoundingClientRect().width;
    if (!svg || !width) return;
    const unit = svg.viewBox.baseVal.width / width;
    for (const g of svg.querySelectorAll("[data-mtp-fixed-size]")) {
      const at = g.getAttribute("transform").match(/[-\d.e]+/g);
      g.setAttribute("transform", `matrix(${unit} 0 0 ${unit} ${at[4]} ${at[5]})`);
    }
    for (const head of svg.querySelectorAll("marker[data-mtp-head-px]")) {
      head.setAttribute("markerWidth", head.dataset.mtpHeadPx * unit);
      head.setAttribute("markerHeight", head.dataset.mtpHeadPx * unit);
    }
  };

  // The model is fetched at once, at the same time as the runtime, and written into the page, where the
  // runtime reads it.
  const live = async () => {
    const answer = await fetch(set.model, { priority: "high" });
    if (!answer.ok) throw new Error(answer.status);
    const data = document.createElement("script");
    data.type = "application/json";
    data.id = "fm-full-data";
    data.textContent = await answer.text();
    const model = document.createElement("mtp-model");
    model.id = "fm-full-model";
    model.setAttribute("src", "#fm-full-data");
    const canvas = document.createElement("mtp-canvas");
    for (const [name, value] of [["model", "fm-full-model"], ["name", set.canvas], ["role", "img"], ["aria-label", set.alt]]) canvas.setAttribute(name, value);
    const drawn = () => {
      if (!canvas.hasAttribute("data-mtp-ready")) return;
      watch.disconnect();
      still?.remove();
      still = null;
      place(PAUSE).catch(() => {});
    };
    const watch = new MutationObserver(drawn);
    watch.observe(canvas, { attributes: true, attributeFilter: ["data-mtp-ready"] });
    layer.prepend(data, model);
    layer.querySelector(".fm-full-figure").prepend(canvas);
    drawn();
  };

  const show = () => {
    const on = asked();
    if (!on && !arrived) {
      // The reader asks for the page before it is there.
      read.setAttribute("aria-busy", "true");
      place(0).then(show, () => location.reload());
      return;
    }
    const was = root.classList.contains("fm-full-on");
    root.classList.toggle("fm-full-on", on);
    read.removeAttribute("aria-busy");
    for (const part of document.body.children) if (part !== layer) part.toggleAttribute("inert", on);
    if (was && !on) scrollTo(0, 0);
    // For public/count.js.
    dispatchEvent(new Event("fm-page"));
  };

  // The page is fetched as text, and its files are asked for ahead of time, without running anything.
  let got = null;
  const fetched = () => (got ??= fetch(under()).then((answer) => (answer.ok ? answer.text() : Promise.reject(new Error(answer.status)))).then((text) => {
    const page = new DOMParser().parseFromString(text, "text/html");
    const ahead = (rel, href, as) => {
      const link = document.createElement("link");
      link.rel = rel;
      link.href = href;
      if (as) link.as = as;
      document.head.append(link);
    };
    for (const link of page.querySelectorAll('link[rel~="stylesheet"][href]')) ahead("preload", link.href, "style");
    for (const link of page.querySelectorAll('link[rel="preload"]:not([onload])')) document.head.append(document.importNode(link));
    for (const script of page.querySelectorAll("script[src]")) {
      if (script.type === "module") ahead("modulepreload", script.src);
      else ahead("preload", script.src, "script");
    }
    for (const script of page.querySelectorAll('script[type="module"]:not([src])')) {
      for (const [, from] of script.textContent.matchAll(/\bfrom\s*["']([^"']+)["']/g)) ahead("modulepreload", from);
    }
    for (const img of page.querySelectorAll('img[src]:not([loading="lazy"])')) ahead("preload", img.src, "image");
    return page;
  }));

  // The page is put under the figure in the order in which a browser would have built it: its styles and
  // its text, then its scripts one after the other, then the two events that scripts wait for. Those two
  // events of the figure's own page are over by then, and document.readyState is "complete". The scripts of
  // the page read readyState, so until the page is whole it has the values that a browser gives while it
  // loads a page.
  let state = "loading";
  const turn = (to) => {
    state = to;
    document.dispatchEvent(new Event("readystatechange"));
  };
  const put = async (page) => {
    if (document.readyState !== "complete") await new Promise((go) => addEventListener("load", go, { once: true }));
    Object.defineProperty(document, "readyState", { configurable: true, get: () => state });
    turn("loading");
    const scripts = [];
    const runs = (script) => /^(module|text\/javascript|application\/javascript)?$/i.test(script.type);
    // A script from a page that was read as text never runs, so each one is made again.
    const again = (script) => {
      const copy = document.createElement("script");
      for (const a of script.attributes) copy.setAttribute(a.name, a.value);
      copy.textContent = script.textContent;
      return copy;
    };
    const sheets = [];
    for (let part = page.querySelector("script[data-fm-full]").nextElementSibling; part; part = part.nextElementSibling) {
      if (part.localName === "script" && runs(part)) {
        const copy = again(part);
        scripts.push([copy, () => document.head.append(copy)]);
        continue;
      }
      const copy = document.importNode(part, true);
      if (copy.localName === "link" && copy.relList.contains("stylesheet")) sheets.push(loaded(copy));
      document.head.append(copy);
    }
    for (const a of page.body.attributes) document.body.setAttribute(a.name, a.value);
    const text = document.createDocumentFragment();
    for (const part of page.body.childNodes) text.append(document.importNode(part, true));
    for (const script of text.querySelectorAll("script")) {
      if (!runs(script)) continue;
      const copy = again(script);
      scripts.push([copy, () => script.replaceWith(copy)]);
    }
    for (const part of text.children) part.toggleAttribute("inert", true);
    document.body.insertBefore(text, layer);
    await Promise.race([Promise.all(sheets), wait(10000)]);
    // A browser runs a module, or a script with defer, after all the others.
    const late = [];
    for (const [script, add] of scripts) {
      if (script.type === "module" || script.defer) {
        late.push([script, add]);
        continue;
      }
      const run = script.src && !script.hasAttribute("async") ? loaded(script) : null;
      add();
      await run;
    }
    finish(late).catch(() => {});
    arrived = true;
  };

  const finish = async (late) => {
    for (const [script, add] of late) {
      // In the order of the page, and not as each one arrives.
      script.async = false;
      add();
    }
    await new Promise((go) => {
      addEventListener("fm-full-run", go, { once: true });
      const last = document.createElement("script");
      last.type = "module";
      last.async = false;
      last.textContent = 'dispatchEvent(new Event("fm-full-run"))';
      document.head.append(last);
    });
    turn("interactive");
    document.dispatchEvent(new Event("DOMContentLoaded", { bubbles: true }));
    const pictures = [...document.images].filter((img) => !img.complete && img.loading !== "lazy");
    await Promise.race([Promise.all(pictures.map(loaded)), wait(15000)]);
    turn("complete");
    dispatchEvent(new Event("load"));
    delete document.readyState;
  };

  // The files of the page are fetched at once. The page is put under the figure after the pause, and not
  // while the reader drags something in the figure. For a reader who presses Read it is put there at once.
  let placed = null;
  let asks = false;
  let hurry = () => {};
  const place = (pause) => {
    fetched().catch(() => {});
    if (pause === 0) {
      asks = true;
      hurry();
    }
    return (placed ??= (async () => {
      if (!asks) await Promise.race([wait(pause), new Promise((go) => { hurry = go; })]);
      while (held && !asks) await wait(300);
      return put(await fetched());
    })());
  };

  read.addEventListener("click", (e) => {
    e.preventDefault();
    if (!asked()) return;
    // The browser's Back button leads to the figure again.
    history.pushState(null, "", under());
    show();
  });
  layer.addEventListener("pointerdown", () => { held = true; }, true);
  for (const end of ["pointerup", "pointercancel"]) addEventListener(end, () => { held = false; }, true);
  addEventListener("popstate", show);
  addEventListener("hashchange", show);
  fit();
  new ResizeObserver(fit).observe(still ?? layer);
  // Without a figure the page is loaded at once.
  live().catch(() => place(0).catch(() => {}));
})();
