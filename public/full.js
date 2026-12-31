// A viewer of a short comes to the page of its morsel at #play, and finds the figure of the short over
// the full screen, as in the last frame of the video. The page is under it. The figure has a model of its
// own, so nothing that is changed here changes the figure on the page.
(() => {
  const root = document.documentElement;
  const HASH = "#play";
  const asked = () => location.hash === HASH;
  // In the head, before anything is drawn, so that the page is not seen first.
  root.classList.toggle("fm-full-on", asked());

  const HAND = ["M8 13v-8.5a1.5 1.5 0 0 1 3 0v7.5", "M11 11.5v-2a1.5 1.5 0 1 1 3 0v2.5", "M14 10.5a1.5 1.5 0 0 1 3 0v1.5",
    "M17 11.5a1.5 1.5 0 0 1 3 0v4.5a6 6 0 0 1 -6 6h-2h.208a6 6 0 0 1 -5.012 -2.7a69.74 69.74 0 0 1 -.196 -.3c-.312 -.479 -1.407 -2.388 -3.286 -5.728a1.5 1.5 0 0 1 .536 -2.022a1.867 1.867 0 0 1 2.28 .28l1.47 1.47"];
  const hand = (color, width) => `<g style="stroke: var(${color})" stroke-width="${width}">${HAND.map((d) => `<path d="${d}"/>`).join("")}</g>`;
  const finger = `<svg width="0" height="0" style="position: absolute" aria-hidden="true"><defs><pattern id="fm-finger" patternContentUnits="objectBoundingBox" width="1" height="1"><g transform="translate(0.3186 0.5573) scale(0.0191 -0.0191)" fill="none" stroke-linecap="round" stroke-linejoin="round">${hand("--fm-paper", 5)}${hand("--fm-ink", 2)}</g></pattern></defs></svg>`;

  let layer = null;
  const show = () => {
    const on = asked() && document.querySelector("#fm-full") !== null;
    root.classList.toggle("fm-full-on", on);
    if (on && !layer) {
      layer = document.querySelector("#fm-full").content.firstElementChild.cloneNode(true);
      layer.insertAdjacentHTML("beforeend", finger);
      layer.querySelector(".fm-full-read").addEventListener("click", (e) => {
        e.preventDefault();
        // The browser's Back button leads to the figure again.
        history.pushState(null, "", location.pathname + location.search);
        show();
        scrollTo(0, 0);
      });
      document.body.append(layer);
    }
    for (const part of document.body.children) if (part !== layer) part.toggleAttribute("inert", on);
  };
  addEventListener("DOMContentLoaded", show);
  addEventListener("popstate", show);
  addEventListener("hashchange", show);
})();
