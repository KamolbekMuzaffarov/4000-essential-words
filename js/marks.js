/* Everything a reader leaves on a page: highlights, underlines, strikes, notes, bookmarks, pen strokes.
   One record per page, one entry per mark. Deleted marks stay as tombstones so that two devices can be
   merged without a deleted mark coming back. */
import { store } from "./lib.js";

const PREFIX = "re-marks:";
const pages = new Map();
const listeners = new Set();

const read = (page) => {
  if (!pages.has(page)) {
    let v = {};
    try { v = JSON.parse(store.get(PREFIX + page) || "{}"); } catch { v = {}; }
    pages.set(page, v);
  }
  return pages.get(page);
};

function write(page, from) {
  const ok = store.set(PREFIX + page, JSON.stringify(read(page)));
  listeners.forEach((fn) => fn(page, from, ok));
  return ok;
}

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const onMarks = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
export const list = (page) => Object.values(read(page)).filter((m) => !m.del);
export const raw = (page) => read(page);

/* Applies several changes at once and returns the changes that undo them. */
export function change(page, puts = [], drops = []) {
  const all = read(page);
  const undo = { puts: [], drops: [] };
  const t = Date.now();
  for (const id of drops) {
    if (!all[id] || all[id].del) continue;
    undo.puts.push({ ...all[id] });
    all[id] = { id, del: 1, t };
  }
  for (const m of puts) {
    const old = all[m.id];
    if (old && !old.del) undo.puts.push({ ...old }); else undo.drops.push(m.id);
    all[m.id] = { ...m, t };
  }
  write(page, "user");
  return undo;
}

/* Newest version of every mark wins. Returns true if anything here changed. */
export function merge(page, incoming, from = "cloud") {
  const all = read(page);
  let changed = false;
  for (const [id, m] of Object.entries(incoming || {})) {
    if (!m || typeof m !== "object") continue;
    if (!all[id] || (m.t || 0) > (all[id].t || 0)) { all[id] = m; changed = true; }
  }
  if (changed) write(page, from);
  return changed;
}

/* Removes a page from this browser only (after signing out). */
export function forget(page) {
  store.del(PREFIX + page);
  pages.delete(page);
  listeners.forEach((fn) => fn(page, "cloud", true));
}

export const markedPages = () => store.keys().filter((k) => k.startsWith(PREFIX)).map((k) => k.slice(PREFIX.length));
export const exportAll = () => Object.fromEntries(markedPages().map((p) => [p, read(p)]));

window.addEventListener("storage", (e) => {
  if (!e.key?.startsWith(PREFIX)) return;
  const page = e.key.slice(PREFIX.length);
  pages.delete(page);
  listeners.forEach((fn) => fn(page, "tab", true));
});
