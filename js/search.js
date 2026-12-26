/* One search for the whole site: words, grammar topics, book chapters, stories, everyday questions, verbs. */
import { $, T, data, esc, figure, icon, norm } from "./lib.js";

const HREF = {
  soz: (r) => r.startsWith("vocab/") ? `#/vocab/${r.split("/")[1]}/w/${r.split("/")[2]}` : r.startsWith("unit-") ? `#/unit/${+r.slice(5, 7)}/w/${r.split("/")[1]}` : `#/lugat/${r}`,
  mavzu: (r) => `#/mavzu/${r}`,
  kitob: (r) => `#/kitob/${r.replace(/-(\d+)$/, "/$1")}`,
  hikoya: (r) => `#/kitob/hikoyalar/${+r.slice(5)}`,
  savol: (r) => `#/phrases/${r}`,
  fel: (r) => `#/verbs/${r}`
};
const GROUPS = [["soz", "So‘zlar", 8], ["fel", "Noto‘g‘ri fe’llar", 4], ["mavzu", "Mavzular", 6], ["matn", "Kitob va hikoyalar", 6], ["savol", "Kundalik savollar", 4]];

let rows;
const ready = async () => {
  if (!rows) {
    rows = (await data("search")).map((r) => ({ ...r, e: norm(r.en), u: norm(r.uz) }));
  }
  return rows;
};

const starts = (text, q) => text.startsWith(q) ? 1 : new RegExp(`(^|[^a-z])${q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`).test(text) ? 2 : 0;

export async function find(q) {
  q = norm(q).trim().replace(/\s+/g, " ");
  if (!q) return [];
  const all = await ready();
  const out = [];
  for (const r of all) {
    let s = 0;
    if (r.e === q) s = 100;
    else if (r.u === q || r.u.split(/[,;(]\s*/).some((x) => x.trim() === q)) s = 90;
    else if (starts(r.e, q)) s = starts(r.e, q) === 1 ? 80 : 65;
    else if (starts(r.u, q)) s = starts(r.u, q) === 1 ? 70 : 60;
    else if (r.e.includes(q) || r.u.includes(q)) s = q.length > 2 ? 40 : 0;
    else if (q.length > 2 && starts(r.k, q)) s = 20;
    if (s) out.push([s - Math.min(r.en.length, 40) / 100, r]);
  }
  return out.sort((a, b) => b[0] - a[0]).map((x) => x[1]);
}

/* A word tapped in a book: exact entry, or the entry behind a plain ending (-s, -ed, -ing). */
export async function lookup(token) {
  const w = norm(token).replace(/[^a-z-]/g, "");
  if (!w) return null;
  const all = (await ready()).filter((r) => r.t === "soz");
  const tries = [w, w.replace(/s$/, ""), w.replace(/es$/, ""), w.replace(/ies$/, "y"), w.replace(/ed$/, ""), w.replace(/d$/, ""), w.replace(/ied$/, "y"), w.replace(/ing$/, ""), w.replace(/ing$/, "e"), w.replace(/(.)\1(ed|ing)$/, "$1")];
  for (const t of tries) { const r = all.find((x) => x.e === t); if (r) return { ...r, href: HREF.soz(r.ref) }; }
  return null;
}

const dlg = () => $("#search");
let active = -1, seq = 0;

async function show() {
  const q = $("#q").value;
  const box = $("#hits");
  const mine = ++seq;
  if (!q.trim()) { box.innerHTML = `<p class="hint">Inglizcha yoki o‘zbekcha yozing. Masalan: <button type="button" data-try="qo‘rqmoq">qo‘rqmoq</button> <button type="button" data-try="wait">wait</button> <button type="button" data-try="passive">passive</button></p>`; active = -1; return; }
  let hits;
  try { hits = await find(q); } catch { if (mine === seq) box.innerHTML = `<p class="hint">Qidiruv yuklanmadi. Internetni tekshirib, yana yozing.</p>`; return; }
  if (mine !== seq) return;
  active = -1;
  if (!hits.length) { box.innerHTML = `<p class="hint">“${esc(q)}” topilmadi. So‘zning boshini yozib ko‘ring.</p>`; return; }
  box.innerHTML = GROUPS.map(([t, label, max]) => {
    const all = hits.filter((h) => t === "matn" ? h.t === "kitob" || h.t === "hikoya" : h.t === t);
    if (!all.length) return "";
    return `<section><h3>${label} <small>${all.length}</small></h3><ul>${all.slice(0, max).map((h) => hit(h)).join("")}</ul>${all.length > max ? `<button class="link" type="button" data-more="${t}">Yana ${all.length - max} ta</button>` : ""}</section>`;
  }).join("");
  box.onclick = (e) => {
    const m = e.target.closest("[data-more]")?.dataset.more;
    if (!m) return;
    const all = hits.filter((h) => m === "matn" ? h.t === "kitob" || h.t === "hikoya" : h.t === m);
    e.target.closest("section").querySelector("ul").innerHTML = all.map(hit).join("");
    e.target.remove();
  };
}

const hit = (h) => `<li><a href="${HREF[h.t](h.ref)}">${h.i ? figure(h.i) : `<span class="ph">${icon({ mavzu: "route", fel: "table" }[h.t] || "list")}</span>`}<span><b lang="en">${T(h.en)}</b><span>${T(h.uz)}</span></span><small>${T(h.where)}</small></a></li>`;

export function openSearch() {
  const d = dlg();
  if (d.open) return;
  d.showModal();
  $("#q").select();
  show();
  ready().catch(() => {});
}

export function initSearch() {
  const d = dlg();
  $("#q").addEventListener("input", show);
  d.addEventListener("click", (e) => {
    if (e.target === d || e.target.closest("[data-close]") || e.target.closest("a")) d.close();
    const t = e.target.closest("[data-try]");
    if (t) { $("#q").value = t.dataset.try; show(); $("#q").focus(); }
  });
  d.addEventListener("keydown", (e) => {
    const links = [...d.querySelectorAll("#hits a")];
    if ((e.key === "ArrowDown" || e.key === "ArrowUp") && links.length) {
      e.preventDefault();
      active = (active + (e.key === "ArrowDown" ? 1 : -1) + links.length) % links.length;
      links.forEach((a, i) => a.classList.toggle("on", i === active));
      links[active].scrollIntoView({ block: "nearest" });
    }
    if (e.key === "Enter" && e.target.id === "q" && links.length) { e.preventDefault(); links[Math.max(active, 0)].click(); }
  });
  document.addEventListener("keydown", (e) => {
    if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !e.target.closest("input, textarea"))) { e.preventDefault(); openSearch(); }
  });
}
