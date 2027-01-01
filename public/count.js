// Counts visits with GoatCounter (firsthandmath.goatcounter.com): which pages are opened, where readers
// come from, whether they move a figure, and how long a page is open in front of them. Nothing is stored
// in the browser, and no number or name that could identify a reader is sent. This replaces GoatCounter's
// own script, which would be loaded from another server and also sends the width of the screen.
(() => {
  // The page of a full-screen figure loads the page of the morsel, with this script, under the figure.
  if (window.fmCounts) return;
  window.fmCounts = true;
  if (location.hostname !== "firsthandmath.com" || navigator.webdriver) return;

  const send = (path, event) => {
    const data = new URLSearchParams({ p: path, t: event ? path : document.title, rnd: Math.random().toString(36).slice(2, 7) });
    if (event) data.set("e", "true");
    else if (from) data.set("r", from);
    navigator.sendBeacon?.(`https://firsthandmath.goatcounter.com/count?${data}`);
  };

  // Apps often don't pass on where a reader comes from, so the link on YouTube is firsthandmath.com/?ref=youtube.
  // public/full.js takes it out of the address of a full-screen figure and keeps it in fmFrom.
  const named = window.fmFrom || new URLSearchParams(location.search).get("ref");
  const outside = document.referrer && new URL(document.referrer).host !== location.host ? document.referrer : "";
  const from = (named || outside).slice(0, 200);

  // The full-screen figure of a morsel counts as a page of its own.
  const address = () => location.pathname + (location.hash === "#play" ? "full/" : "");
  const STAYS = [[10, "10 seconds"], [60, "1 minute"], [180, "3 minutes"], [600, "10 minutes"]];
  let here = null;
  let seconds = 0;
  let moved = new Set();
  const arrive = () => {
    if (address() === here) return;
    here = address();
    seconds = 0;
    moved = new Set();
    send(here);
  };
  const start = () => {
    // This page is about to be replaced by the page of its full-screen figure, which counts itself.
    if (location.hash === "#play" && !document.querySelector(".fm-full")) return;
    arrive();
    addEventListener("fm-page", arrive);
    setInterval(() => {
      if (document.visibilityState !== "visible") return;
      seconds += 1;
      const stay = STAYS.find(([after]) => after === seconds);
      if (stay) send(`stayed ${stay[1]} on ${here}`, true);
    }, 1000);
    const inFigure = (e) => e.composedPath().find((el) => el.localName?.startsWith("mtp-"));
    const move = (figure) => {
      const name = figure.closest(".fm-room")?.dataset.name;
      const what = `moved ${name ? `the ${name} figure` : "a figure"} on ${here}`;
      if (moved.has(what)) return;
      moved.add(what);
      send(what, true);
    };
    // The runtime prevents the browser's own action only when a press takes hold of something, so a finger
    // that scrolls the page over a figure is not counted.
    let held = null;
    addEventListener("pointerdown", (e) => {
      const figure = e.defaultPrevented && inFigure(e);
      held = figure ? { figure, x: e.clientX, y: e.clientY } : null;
    });
    addEventListener("pointermove", (e) => {
      if (!held || Math.hypot(e.clientX - held.x, e.clientY - held.y) < 8) return;
      move(held.figure);
      held = null;
    }, true);
    for (const end of ["pointerup", "pointercancel"]) addEventListener(end, () => { held = null; }, true);
    addEventListener("input", (e) => { const figure = inFigure(e); if (figure) move(figure); }, true);
    addEventListener("keydown", (e) => { const figure = e.key.startsWith("Arrow") && inFigure(e); if (figure) move(figure); }, true);
  };
  // A browser can load a page ahead of time that the reader never opens.
  if (document.visibilityState === "visible") start();
  else document.addEventListener("visibilitychange", start, { once: true });
})();
