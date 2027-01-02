// The dev page of a short (short-*.html). The page holds the frame with the figure, and the script, one
// phrase for each step of the figure's stepper. The body's data-short is the short's name, which its
// recordings get, and data-title is its title on YouTube.

// YouTube's controls, drawn over the frame.
document.querySelector(".frame").insertAdjacentHTML("beforeend", `<div class="yt" aria-hidden="true">
<div class="band top"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10a7 7 0 1 0 14 0a7 7 0 1 0 -14 0"/><path d="M21 21l-6 -6"/></svg><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0"/><path d="M11 19a1 1 0 1 0 2 0a1 1 0 1 0 -2 0"/><path d="M11 5a1 1 0 1 0 2 0a1 1 0 1 0 -2 0"/></svg></div>
<div class="band bottom"></div>
<div class="side"><span><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 11v8a1 1 0 0 1 -1 1h-2a1 1 0 0 1 -1 -1v-7a1 1 0 0 1 1 -1h3a4 4 0 0 0 4 -4v-1a2 2 0 0 1 4 0v5h3a2 2 0 0 1 2 2l-1 5a2 3 0 0 1 -2 2h-7a3 3 0 0 1 -3 -3"/></svg>12K</span><span><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 13v-8a1 1 0 0 0 -1 -1h-2a1 1 0 0 0 -1 1v7a1 1 0 0 0 1 1h3a4 4 0 0 1 4 4v1a2 2 0 0 0 4 0v-5h3a2 2 0 0 0 2 -2l-1 -5a2 3 0 0 0 -2 -2h-7a3 3 0 0 0 -3 3"/></svg>Dislike</span><span><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 9h8"/><path d="M8 13h6"/><path d="M18 4a3 3 0 0 1 3 3v8a3 3 0 0 1 -3 3h-5l-5 3v-3h-2a3 3 0 0 1 -3 -3v-8a3 3 0 0 1 3 -3h12z"/></svg>345</span><span><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 4v4c-6.575 1.028 -9.02 6.788 -10 12c-.037 .206 5.384 -5.962 10 -6v4l8 -7l-8 -7z"/></svg>Share</span><span><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12v-3a3 3 0 0 1 3 -3h13m-3 -3l3 3l-3 3"/><path d="M20 12v3a3 3 0 0 1 -3 3h-13m3 3l-3 -3l3 -3"/></svg>Remix</span></div>
<div class="who"><i></i>@FirsthandMath<b>Subscribe</b></div>
<div class="title">${document.body.dataset.title}</div>
<div class="sound"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17a3 3 0 1 0 6 0a3 3 0 0 0 -6 0"/><path d="M13 17a3 3 0 1 0 6 0a3 3 0 0 0 -6 0"/><path d="M9 17v-13h10v13"/><path d="M9 8h10"/></svg>Original audio</div>
<div class="disc"></div>
<div class="bar"></div>
</div>`);

// The hand that drags things in a short is part of the picture. mathterpiece cannot draw it yet, so a
// figure has an empty circle of radius 44.5, and the page fills that with the hand, its fingertip at the
// center. It is Tabler's icon hand-finger (MIT licence, tabler.io/icons), under it a wider copy in the
// color of the paper. The figure's y axis points up, so the icon is flipped. It is in the frame, to get
// the frame's dark colors.
const HAND = ["M8 13v-8.5a1.5 1.5 0 0 1 3 0v7.5", "M11 11.5v-2a1.5 1.5 0 1 1 3 0v2.5", "M14 10.5a1.5 1.5 0 0 1 3 0v1.5",
  "M17 11.5a1.5 1.5 0 0 1 3 0v4.5a6 6 0 0 1 -6 6h-2h.208a6 6 0 0 1 -5.012 -2.7a69.74 69.74 0 0 1 -.196 -.3c-.312 -.479 -1.407 -2.388 -3.286 -5.728a1.5 1.5 0 0 1 .536 -2.022a1.867 1.867 0 0 1 2.28 .28l1.47 1.47"];
const hand = (color, width) => `<g style="stroke: var(${color})" stroke-width="${width}">${HAND.map((d) => `<path d="${d}"/>`).join("")}</g>`;
document.querySelector(".frame").insertAdjacentHTML("beforeend", `<svg width="0" height="0" style="position: absolute" aria-hidden="true"><defs>
<pattern id="fm-finger" patternContentUnits="objectBoundingBox" width="1" height="1"><g transform="translate(0.3186 0.5573) scale(0.0191 -0.0191)"
  fill="none" stroke-linecap="round" stroke-linejoin="round">${hand("--fm-paper", 5)}${hand("--fm-ink", 2)}</g></pattern></defs></svg>`);

const render = new URLSearchParams(location.search).has("render");
document.documentElement.classList.toggle("render", render);

// A faint trail behind a point while the hand drags it: where the point was in the last TRAIL ms. The disk
// that the hand holds is drawn just before the hand's circle in the figure, and it is hidden while the hand
// moves a slider, which has no trail. The frame is scaled on this page, so positions are divided by its scale.
const TRAIL = 450;
const trail = document.createElementNS("http://www.w3.org/2000/svg", "svg");
trail.setAttribute("style", "position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none");
trail.innerHTML = `<polyline fill="none" stroke-width="5" stroke-opacity=".35" stroke-linecap="round" stroke-linejoin="round"/>`;
document.querySelector(".frame").append(trail);
let past = [];
const shown = (el) => {
  let opacity = 1;
  for (let e = el; e && e.localName !== "svg"; e = e.parentElement) opacity *= Number(getComputedStyle(e).opacity);
  return opacity;
};
const follow = (now) => {
  requestAnimationFrame(follow);
  const disk = [...document.querySelectorAll('.frame mtp-canvas circle[r="44.5"]')]
    .map((hand) => hand.previousElementSibling).find((d) => d?.localName === "circle" && shown(d) > 0.5);
  past = disk ? past.filter((q) => now - q.t < TRAIL) : [];
  if (disk) {
    const box = disk.getBoundingClientRect();
    const frame = document.querySelector(".frame").getBoundingClientRect();
    const scale = frame.width / 405;
    const x = (box.left + box.width / 2 - frame.left) / scale;
    const y = (box.top + box.height / 2 - frame.top) / scale;
    // A step that starts early ends the drag at once, and the point jumps: no trail across the jump.
    const before = past.at(-1);
    if (before && Math.hypot(x - before.x, y - before.y) > 30) past = [];
    past.push({ t: now, x, y });
    trail.firstChild.style.stroke = getComputedStyle(disk).fill;
  }
  trail.firstChild.setAttribute("points", past.map((q) => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(" "));
};
requestAnimationFrame(follow);

// Word counts and spoken times, so the script's length is seen while it is edited.
// Leo's pace in the longer phrases of his recordings.
const WPM = 190;
let words = 0;
for (const beat of document.querySelectorAll(".beat")) {
  const n = beat.querySelector("p").textContent.trim().split(/\s+/).length;
  words += n;
  beat.querySelector(".t").textContent = `${n} words · ${Math.round((n / WPM) * 60)} s`;
}
document.querySelector(".total").textContent = `Total: ${words} words · about ${Math.round((words / WPM) * 60)} s`;

// The phrases follow the stepper's step, which it reports in its data-mtp-step attribute.
const stepper = document.querySelector("mtp-stepper");
const stepNow = () => Number(stepper.getAttribute("data-mtp-step") ?? 0);
const mark = () => {
  const at = stepNow();
  for (const phrase of document.querySelectorAll(".script [data-step]")) {
    const k = Number(phrase.dataset.step);
    phrase.classList.toggle("now", k === at);
    phrase.classList.toggle("next", k === at + 1);
  }
  if (!render) document.querySelector(".script .now")?.scrollIntoView({ block: "nearest", behavior: "smooth" });
};
new MutationObserver(mark).observe(stepper, { attributes: true, attributeFilter: ["data-mtp-step"] });
mark();

// YouTube's controls over the frame, a switch remembered between visits. ?render never shows them.
const ytSwitch = document.querySelector(".ytswitch input");
try { ytSwitch.checked = localStorage.getItem("short-dev-yt") === "1"; } catch {}
const showYt = () => document.documentElement.classList.toggle("show-yt", ytSwitch.checked && !render);
ytSwitch.addEventListener("change", () => {
  try { localStorage.setItem("short-dev-yt", ytSwitch.checked ? "1" : "0"); } catch {}
  showYt();
  ytSwitch.blur();
});
showYt();

// The frame takes the height its column has, scaled from 405 by 720 points; the column is as
// wide as the scaled frame.
const stage = document.querySelector(".stage");
const frame = document.querySelector(".frame");
const fit = () => {
  if (render) return;
  const s = stage.clientHeight / 720;
  frame.style.setProperty("--s", String(s));
  stage.style.width = `${405 * s}px`;
};
// Watched on the stage itself, since the stepper under it takes its height only once drawn.
new ResizeObserver(fit).observe(stage);
fit();

// Captions: each step's phrase cut into pieces of at most CHUNK words, at punctuation where it
// can be, each shown for a share of the step's time in proportion to its letters. The video and
// this page both use captionAt, so the frame here shows the captions the video shows. A step's
// time runs to the next change of step; for the last one so far, to the end of the take, or,
// while you speak, to its estimated length at WPM words a minute.
const CHUNK = 7;
// Two lines of a caption hold this many letters. A longer piece is cut at its last comma, or else before the
// word that is too much.
const LETTERS = 44;
const phrases = Object.fromEntries([...document.querySelectorAll(".script [data-step]")].map((s) => [s.dataset.step, s.textContent.replace(/\s+/g, " ").trim()]));
const last = Math.max(...Object.keys(phrases).map(Number));
const count = (text) => text.split(" ").length;
const pieces = (text) => {
  const out = [];
  let piece = [];
  for (const w of text.split(" ")) {
    if ([...piece, w].join(" ").length > LETTERS) {
      const comma = piece.findLastIndex((p) => /[,.:]$/.test(p));
      out.push(piece.splice(0, comma > 0 ? comma + 1 : piece.length).join(" "));
    }
    piece.push(w);
    if (piece.length >= CHUNK || (piece.length >= 4 && /[,.:]$/.test(w))) {
      out.push(piece.join(" "));
      piece = [];
    }
  }
  if (piece.length) out.push(piece.join(" "));
  // One or two words alone are gone before they are read, so the last two pieces share their words.
  if (out.length > 1 && count(out.at(-1)) < 3) {
    const both = out.splice(-2).join(" ").split(" ");
    const half = Math.ceil(both.length / 2);
    out.push(both.slice(0, half).join(" "), both.slice(half).join(" "));
  }
  return out;
};
const captionAt = (steps, duration, t) => {
  const i = steps.findLastIndex((s) => s.t <= t);
  const span = steps[i];
  if (!span || span.step === 0) return ["", false];
  const text = phrases[span.step];
  if (span.step === last) return [text, true];
  const end = steps[i + 1]?.t ?? duration ?? span.t + (count(text) / WPM) * 60000;
  const into = (t - span.t) / Math.max(end - span.t, 1);
  // By letters and not by words, so that a caption with long words stays long enough to be read.
  const parts = pieces(text);
  const letters = parts.join("").length;
  let seen = 0;
  for (const part of parts) {
    seen += part.length;
    if (into < seen / letters) return [part, false];
  }
  return [parts.at(-1), false];
};
const caption = document.querySelector(".caption");
const show = ([text, end]) => {
  if (caption.textContent !== text) caption.textContent = text;
  caption.classList.toggle("end", end);
};
// For the renderer, which sets the time itself.
window.__showCaption = (take, t) => show(captionAt(take.steps, take.duration, t));

// While you speak: every change of step, timed from page load, and the caption it gives now.
const live = [];
new MutationObserver(() => live.push({ t: performance.now(), step: stepNow() })).observe(stepper, { attributes: true, attributeFilter: ["data-mtp-step"] });
if (!render) setInterval(() => show(captionAt(live, undefined, performance.now())), 50);

// Recording: the microphone, and the time of every change of step, from the moment Record is
// pressed. Stop saves the sound and the times as two files with the same name.
const panel = document.querySelector(".record");
const button = panel.querySelector("button");
const status = panel.querySelector(".status");
let recorder = null, chunks = [], steps = [], start = 0, timer = 0;
const stamp = () => new Date().toISOString().slice(0, 19).replace(/[-:]/g, "").replace("T", "-");
const save = (blob, name) => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};
new MutationObserver(() => {
  if (recorder) steps.push({ t: Math.round(performance.now() - start), step: stepNow() });
}).observe(stepper, { attributes: true, attributeFilter: ["data-mtp-step"] });
// Every take starts from a fresh page, before the first step: no input of the stepper leads back
// there, so a press of Record after a step has played reloads the page, which then starts
// recording by itself.
const fresh = new URLSearchParams(location.search).has("take");
const take = async () => {
  const mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: false } });
  recorder = new MediaRecorder(mic, { mimeType: "audio/webm;codecs=opus", audioBitsPerSecond: 192000 });
  chunks = [];
  steps = [];
  recorder.ondataavailable = (e) => chunks.push(e.data);
  recorder.onstop = () => {
    const duration = Math.round(performance.now() - start);
    mic.getTracks().forEach((t) => t.stop());
    const name = `${document.body.dataset.short}-${stamp()}`;
    save(new Blob(chunks, { type: "audio/webm" }), `${name}.webm`);
    save(new Blob([JSON.stringify({ duration, steps }, null, 2)], { type: "application/json" }), `${name}.json`);
    recorder = null;
    clearInterval(timer);
    panel.classList.remove("on");
    button.textContent = "Record";
    status.textContent = `Saved ${name}.webm and .json to Downloads.`;
  };
  recorder.start();
  start = performance.now();
  panel.classList.add("on");
  button.textContent = "Stop";
  timer = setInterval(() => {
    const s = Math.floor((performance.now() - start) / 1000);
    status.textContent = `Recording ${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")} · step ${stepNow()} of ${last}`;
  }, 250);
  button.blur();
};
button.addEventListener("click", () => {
  if (recorder) {
    recorder.stop();
    return;
  }
  if (stepNow() > 0) location.search = "?take";
  else take();
});
if (fresh) {
  history.replaceState(null, "", location.pathname);
  take();
}
