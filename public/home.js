// The live figures of the home page. The page has a still picture of each one (site/home.py), so that a phone
// shows the first figure with the first bytes. The live figure takes its place once it is drawn.
(() => {
  const HAND = ["M8 13v-8.5a1.5 1.5 0 0 1 3 0v7.5", "M11 11.5v-2a1.5 1.5 0 1 1 3 0v2.5", "M14 10.5a1.5 1.5 0 0 1 3 0v1.5",
    "M17 11.5a1.5 1.5 0 0 1 3 0v4.5a6 6 0 0 1 -6 6h-2h.208a6 6 0 0 1 -5.012 -2.7a69.74 69.74 0 0 1 -.196 -.3c-.312 -.479 -1.407 -2.388 -3.286 -5.728a1.5 1.5 0 0 1 .536 -2.022a1.867 1.867 0 0 1 2.28 .28l1.47 1.47"];
  const hand = (color, width) => `<g style="stroke: var(${color})" stroke-width="${width}">${HAND.map((d) => `<path d="${d}"/>`).join("")}</g>`;
  // Inside the first figure, to get its dark colors.
  document.querySelector(".fm-stage").insertAdjacentHTML("beforeend", `<svg width="0" height="0" style="position: absolute" aria-hidden="true"><defs><pattern id="fm-finger" patternContentUnits="objectBoundingBox" width="1" height="1"><g transform="translate(0.3186 0.5573) scale(0.0191 -0.0191)" fill="none" stroke-linecap="round" stroke-linejoin="round">${hand("--fm-paper", 5)}${hand("--fm-ink", 2)}</g></pattern></defs></svg>`);

  // Names, dots and arrowheads have a fixed size on the screen, and the still picture has them at the size
  // for the width at which it was made (public/full.js does the same).
  const fit = (still) => {
    const svg = still.querySelector("svg");
    const width = still.getBoundingClientRect().width;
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

  const live = (room) => {
    const { name, model: src, canvas: view, alt } = room.dataset;
    const model = document.createElement("mtp-model");
    model.id = `home-${name}`;
    model.setAttribute("src", src);
    const canvas = document.createElement("mtp-canvas");
    for (const [key, value] of [["model", model.id], ["name", view], ["role", "img"], ["aria-label", alt]]) canvas.setAttribute(key, value);
    return new Promise((drawn) => {
      const ready = () => {
        if (!canvas.hasAttribute("data-mtp-ready")) return;
        watch.disconnect();
        room.querySelector(".fm-still")?.remove();
        drawn();
      };
      const watch = new MutationObserver(ready);
      watch.observe(canvas, { attributes: true, attributeFilter: ["data-mtp-ready"] });
      room.append(model, canvas);
      ready();
    });
  };

  const rooms = [...document.querySelectorAll(".fm-room")];
  for (const still of document.querySelectorAll(".fm-still")) {
    fit(still);
    new ResizeObserver(() => fit(still)).observe(still);
  }
  // The other figures wait for the first one, which the reader sees. One further down is not ready before
  // it comes into view, so the rest do not wait for each other.
  live(rooms[0]).then(() => rooms.slice(1).forEach(live));
})();
