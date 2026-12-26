/* Small shared helpers: escaping, storage, data loading, pronunciation. */
import { icon } from "./icons.js";
export { icon };

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
/* Source text uses straight quotes; show proper ones. */
export const curly = (s) => String(s ?? "").replace(/"([^"]*)"/g, "“$1”").replace(/'/g, "’");
export const T = (s) => esc(curly(s));
/* *word* in the source text is the word being taught. */
export const starred = (s, tag = "b") => T(s).replace(/\*([^*]+)\*/g, `<${tag}>$1</${tag}>`);
/* [x] marks the letters that change in an irregular verb. */
export const bracketed = (s) => T(s).replace(/\[([^\]]+)\]/g, "<mark>$1</mark>");

export const norm = (s) => String(s).toLowerCase().replace(/[‘’ʻʼ'`]/g, "");

export const store = {
  get(key, fallback = null) { try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; } },
  set(key, val) { try { localStorage.setItem(key, val); return true; } catch { return false; } },
  del(key) { try { localStorage.removeItem(key); } catch { /* storage unavailable */ } },
  keys() { try { return Object.keys(localStorage); } catch { return []; } }
};

const cache = new Map();
export function data(path) {
  if (!cache.has(path)) {
    const p = fetch(`content/${path}.json`).then((r) => { if (!r.ok) throw new Error(`${path}: ${r.status}`); return r.json(); });
    p.catch(() => cache.delete(path));
    cache.set(path, p);
  }
  return cache.get(path);
}

let toastTimer;
export function toast(text) {
  const el = $("#toast");
  el.textContent = text;
  el.classList.add("on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("on"), 3200);
}

/* ---------- pronunciation ----------
   Recorded clips work everywhere, including browsers inside Telegram or Instagram.
   Text without a clip is read by the browser's own voice. */
const synth = "speechSynthesis" in window && "SpeechSynthesisUtterance" in window ? speechSynthesis : null;
let voices = [];
if (synth) {
  const load = () => { voices = synth.getVoices(); };
  load();
  synth.addEventListener?.("voiceschanged", load);
}
const voice = () =>
  voices.find((v) => /^en[-_]US/i.test(v.lang) && /google|samantha|aria|jenny|natural/i.test(v.name)) ||
  voices.find((v) => /^en[-_](US|GB)/i.test(v.lang)) || voices.find((v) => /^en/i.test(v.lang));

const player = new Audio();
let turn = 0;
let onStop = null;

export function stopAudio() {
  turn++;
  player.pause();
  synth?.cancel();
  $$(".speaking").forEach((b) => b.classList.remove("speaking"));
  onStop?.();
  onStop = null;
}

export function speak(text, { clip, button, onWord, onEnd } = {}) {
  stopAudio();
  const mine = ++turn;
  button?.classList.add("speaking");
  onStop = onEnd || null;
  const finish = () => { if (mine === turn) stopAudio(); };
  const say = () => {
    if (mine !== turn) return;
    if (!synth) { finish(); toast("Bu brauzerda ovoz yo‘q. Saytni Chrome yoki Safari’da oching."); return; }
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-US";
    u.rate = 0.9;
    const v = voice();
    if (v) u.voice = v;
    if (onWord) u.onboundary = (e) => { if (mine === turn && e.name !== "sentence") onWord(e.charIndex); };
    u.onend = u.onerror = finish;
    synth.speak(u);
  };
  if (!clip) { say(); return; }
  let fell = false;
  const fallback = () => { if (!fell) { fell = true; say(); } };
  player.onended = finish;
  player.onerror = fallback;
  player.src = clip;
  player.play().catch(fallback);
}

export const sayBtn = (text, clip, cls = "") =>
  `<button class="say ${cls}" type="button" data-say="${esc(text)}"${clip ? ` data-clip="${esc(clip)}"` : ""} aria-label="Tinglash: ${esc(text)}">${icon("volume-2")}</button>`;

/* A photograph. Files kept on Wikimedia Commons are asked for with CORS so the service worker can store them.
   One that does not load gives way to a plain hatched tile (see the error listener below). */
export const figure = (src, alt = "", { eager = false, w = 500, h = 375, cls = "" } = {}) => src
  ? `<img src="${esc(src)}" alt="${esc(alt)}" width="${w}" height="${h}" class="${cls}${h > w ? " tall" : ""}"${/^https/.test(src) ? ' crossorigin="anonymous" referrerpolicy="no-referrer"' : ""} ${eager ? "" : 'loading="lazy"'} decoding="async">`
  : `<span class="no-pic ${cls}"></span>`;
document.addEventListener("error", (e) => {
  if (e.target.tagName !== "IMG") return;
  const s = document.createElement("span");
  s.className = `no-pic ${e.target.className}`;
  e.target.replaceWith(s);
}, true);

export const credit = (img) =>
  `<a class="credit" href="${esc(img.source)}" target="_blank" rel="noopener noreferrer">Surat: ${esc(img.artist || "Wikimedia Commons")}, ${esc(img.license)}</a>`;

/* What this reader has already opened, kept on the device: words by "set/word", chapters by page id. */
const SEEN = "re-seen";
export const seen = () => { try { return new Set(JSON.parse(store.get(SEEN) || "[]")); } catch { return new Set(); } };
export const see = (id) => { const s = seen(); if (!s.has(id)) { s.add(id); store.set(SEEN, JSON.stringify([...s])); } };

/* A row of choices with one white pill on the chosen one. */
export const segment = (name, options, on, label) =>
  `<div class="seg" role="group" aria-label="${esc(label)}">${options.map(([k, l, ic]) => `<button type="button" data-seg="${name}" data-v="${k}" aria-pressed="${String(k) === String(on)}">${ic ? icon(ic) : ""}<span>${T(l)}</span></button>`).join("")}</div>`;

export const pager = (prev, next) => `
  <nav class="pager" aria-label="Oldingi va keyingi">
    ${prev ? `<a href="${prev[0]}">${icon("arrow-left")}<span>${T(prev[1])}</span></a>` : "<span></span>"}
    ${next ? `<a href="${next[0]}" class="next"><span>${T(next[1])}</span>${icon("arrow-right")}</a>` : ""}
  </nav>`;

export const crumbs = (...items) => `<nav class="crumbs" aria-label="Yo‘l">${items.map(([href, label]) => `<a href="${href}">${T(label)}</a>`).join("<span aria-hidden=\"true\">/</span>")}</nav>`;
