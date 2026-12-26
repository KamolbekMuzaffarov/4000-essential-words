/* Kitoblar: books and stories as live text. Marker, underline, strike, pen, eraser, notes, bookmarks. */
import { $, $$, T, crumbs, curly, data, esc, credit, figure, icon, pager, sayBtn, see, seen, speak, starred, stopAudio, store, toast } from "./lib.js";
import { change, list, markedPages, newId, onMarks } from "./marks.js";
import { Ink } from "./ink.js";
import { bindExercises, exercise } from "./topics.js";
import { lookup } from "./search.js";
import { account } from "./account.js";
import { scheme } from "./schemes.js";

const STORIES = { id: "hikoyalar", title_en: "Thirty Short Stories", title_uz: "O‘ttizta qisqa hikoya" };

const cover = (b, i) => `<span class="cover c${i % 4}">${figure(b.cover, "", { eager: true })}<span><small>${b.level}</small><b lang="en">${T(b.title_en)}</b></span></span>`;
const readMark = (on) => on ? `<span class="done">${icon("check")}<span class="sr">Ochilgan</span></span>` : "";

export async function booksHome() {
  const ix = await data("index");
  const s = seen();
  return `<header class="head with-tools"><div><h1 tabindex="-1">Kitoblar</h1><p class="lead">Qog‘oz kitobdagidek o‘qing: bo‘yang, tagiga chizing, qalamda chizing, eslatma yozing, xatcho‘p qo‘ying.</p></div><a class="chip" href="#/belgilar">${icon("bookmark")}Mening belgilarim</a></header>
    <ul class="shelf">${ix.kitob.map((b, i) => { const n = b.list.filter((c) => s.has(c.id)).length; return `<li><a class="book pane" href="#/kitob/${b.id}">${cover(b, i)}<span class="about"><b>${T(b.title_uz)}</b><span>${T(b.about_uz)}</span><span class="steps" role="img" aria-label="${b.chapters} bobdan ${n} tasi ochilgan">${b.list.map((c) => `<i${s.has(c.id) ? ' class="on"' : ""}></i>`).join("")}</span><small>${b.chapters} bob, ${b.level} daraja</small></span></a></li>`; }).join("")}</ul>
    <section class="pane block"><div class="sec"><h2>${STORIES.title_uz}</h2><small>Har biri bitta unitdagi so‘zlar bilan yozilgan</small></div>
      <ol class="tales">${ix.unitlar.map((u) => `<li><a href="#/kitob/hikoyalar/${u.number}">${figure(u.cover)}<span><b lang="en">${T(u.story_en)}</b><span>${T(u.story_uz)}</span></span>${readMark(s.has(`${u.id}-s`))}<small>${u.number}</small></a></li>`).join("")}</ol></section>`;
}

export async function bookPage(id) {
  const ix = await data("index");
  const b = ix.kitob.find((x) => x.id === id);
  if (!b) return null;
  const s = seen();
  const next = b.list.find((c) => !s.has(c.id)) || b.list[0];
  return `${crumbs(["#/kitob", "Kitoblar"])}
    <div class="book-top">${cover(b, ix.kitob.indexOf(b))}
      <div class="head"><h1 tabindex="-1" lang="en">${T(b.title_en)}</h1><p class="lead">${T(b.title_uz)}. ${T(b.about_uz)}</p><a class="btn" href="#/kitob/${b.id}/${next.n}">${icon("book-open")}${next.n > 1 ? `${next.n}-bobdan davom etish` : "O‘qishni boshlash"}</a></div></div>
    <section class="pane"><ol class="tales">${b.list.map((c) => `<li><a href="#/kitob/${b.id}/${c.n}">${figure(c.cover)}<span><b lang="en">${T(c.title_en)}</b><span>${T(c.title_uz)}</span></span>${list(c.id).some((m) => m.k === "bm") ? icon("bookmark", "filled") : ""}${readMark(s.has(c.id))}<small>${c.n}</small></a></li>`).join("")}</ol></section>`;
}

async function chapter(book, n) {
  const ix = await data("index");
  if (book === "hikoyalar") {
    if (!(n >= 1 && n <= ix.unitlar.length)) return null;
    const d = await data(`lugat/unit-${String(n).padStart(2, "0")}`);
    return { c: { ...d.story, n }, b: STORIES, total: ix.unitlar.length, words: d.words };
  }
  const meta = ix.kitob.find((x) => x.id === book);
  if (!meta) return null;
  const b = await data(`kitob/${book}`);
  const c = b.chapters.find((x) => x.n === n);
  return c && { c, b, total: b.chapters.length };
}

/* ---------- text into tappable words ---------- */
function tokens(p, links) {
  const out = [];
  p.en.split(/(\*[^*]+\*)/).forEach((part) => {
    const star = /^\*.+\*$/.test(part);
    const text = star ? part.slice(1, -1) : part;
    const link = star ? links.get(text.toLowerCase()) : null;
    text.split(/(\s+)/).forEach((t) => {
      if (!t) return;
      if (/^\s+$/.test(t)) { if (out.length) out[out.length - 1].space = true; return; }
      const last = out[out.length - 1];
      if (last && !last.space) { last.parts.push({ t, star }); last.link ||= link; } else out.push({ parts: [{ t, star }], link, space: false });
    });
  });
  return out;
}

const COLORS = [["y", "Sariq"], ["g", "Yashil"], ["b", "Ko‘k"], ["p", "Pushti"]];
const PENS = [["1", "Qora"], ["2", "Ko‘k"], ["3", "Qizil"], ["4", "Yashil"]];
const TOOLS = [["read", "mouse-pointer-2", "O‘qish"], ["hl", "highlighter", "Bo‘yash"], ["ul", "underline", "Tagiga chizish"], ["st", "strikethrough", "Ustidan chizish"], ["pen", "pencil", "Qalam"], ["note", "sticky-note", "Eslatma"], ["erase", "eraser", "O‘chirg‘ich"]];

export async function readerPage(book, n) {
  const ch = await chapter(book, n);
  if (!ch) return null;
  const { c, b, total } = ch;
  const links = new Map(c.words.map((w) => [w.text.toLowerCase(), `${w.set}/${w.id}`]));
  const paras = c.paragraphs.map((p) => ({ ...p, toks: tokens(p, links) }));
  const href = (k) => `#/kitob/${book}/${k}`;
  const strip = await wordStrip(c.words);
  const size = +store.get("re-size", "1");
  const html = `
    <div class="reader" data-size="${size}" data-tool="read">
      <div class="r-bar">${crumbs(["#/kitob", "Kitoblar"], [book === "hikoyalar" ? "#/kitob" : `#/kitob/${book}`, b.title_uz])}
        <div class="r-opts"><button type="button" class="chip" data-act="uz" aria-pressed="${store.get("re-uz") === "1"}">${icon("languages")}<span>O‘zbekcha</span></button>
          <button type="button" class="round sm" data-act="smaller" aria-label="Matnni kichraytirish">A−</button><button type="button" class="round sm" data-act="bigger" aria-label="Matnni kattalashtirish">A+</button></div></div>
      ${strip ? `<section class="before"><h2>Avval so‘zlarni ko‘ring</h2><ul>${strip}</ul></section>` : ""}
      <div class="desk">
        <div class="kit" role="toolbar" aria-label="Kitob asboblari">
          <div class="kit-tools">${TOOLS.map(([k, ic, l]) => `<button type="button" data-tool="${k}" aria-pressed="${k === "read"}" title="${l}" aria-label="${l}">${icon(ic)}</button>`).join("")}
            <button type="button" data-act="undo" title="Ortga qaytarish" aria-label="Ortga qaytarish" disabled>${icon("undo-2")}</button></div>
          <div class="kit-colors" id="kit-colors"></div>
        </div>
        <article class="page" id="page" lang="en">
          <header class="running"><span>${T(b.title_en)}</span><span>${n} / ${total}</span></header>
          <button type="button" class="ribbon" data-act="bookmark" aria-pressed="false" aria-label="Xatcho‘p" title="Xatcho‘p">${icon("bookmark")}</button>
          <div class="page-pic" data-at="img">${figure(c.photo.big || c.photo.src, "", { eager: true, w: c.photo.w, h: c.photo.h })}</div>
          <h1 tabindex="-1">${T(c.title_en)}</h1><p class="sub" lang="uz">${T(c.title_uz)}</p>
          ${paras.map((p) => `<div class="para" data-p="${p.id}"><p class="txt">${p.toks.map((t, i) => `<span class="w${t.link ? " dict" : ""}" data-i="${i}"${t.link ? ` data-ref="${t.link}"` : ""}>${t.parts.map((x) => x.star ? `<b>${T(x.t)}</b>` : T(x.t)).join("")}</span>${t.space && i < p.toks.length - 1 ? `<span class="sp" data-i="${i}"> </span>` : ""}`).join("")}</p>
            <div class="p-tools" lang="uz"><button type="button" data-act="listen" aria-label="Xatboshini tinglash">${icon("volume-2")}</button><button type="button" data-act="p-uz" aria-label="Xatboshi tarjimasi">${icon("languages")}</button></div>
            <p class="tr" lang="uz">${T(p.uz)}</p><div class="notes" lang="uz"></div></div>`).join("")}
          <div lang="uz">${credit(c.photo)}</div><footer class="folio"><span class="owner"></span><span>${n}</span></footer>
        </article>
      </div>
      <section class="block after"><h2>Tushundingizmi?</h2><ol class="exs">${c.questions.map(exercise).join("")}</ol></section>
      ${pager(n > 1 ? [href(n - 1), "Oldingi bet"] : [book === "hikoyalar" ? "#/kitob" : `#/kitob/${book}`, "Mundarija"], n < total ? [href(n + 1), "Keyingi bet"] : ["#/kitob", "Boshqa kitob"])}
    </div>`;
  store.set("re-last", JSON.stringify({ href: href(n), en: c.title_en, uz: c.title_uz, book: b.title_uz, image: c.photo.src }));
  see(c.id);
  return { html, ch, paras };
}

async function wordStrip(ws) {
  const seen = new Set(), out = [];
  for (const w of ws) {
    const ref = `${w.set}/${w.id}`;
    if (seen.has(ref)) continue;
    seen.add(ref);
    const d = await data(`lugat/${w.set}`);
    const x = d.words.find((y) => y.id === w.id);
    if (x) out.push(`<li><button type="button" data-say="${esc(x.en)}"${x.au ? ` data-clip="${x.au}"` : ""}>${x.photo ? figure(x.photo.src) : `<span class="no-pic letter" lang="en">${T(x.en[0])}</span>`}<b lang="en">${T(x.en)}</b><span>${T(x.uz)}</span></button></li>`);
  }
  return out.join("");
}

export function bindReader(root, { ch, paras }) {
  const page = ch.c.id;
  const R = $(".reader", root), sheet = $("#page", root), pop = $("#pop");
  let tool = "read", hue = store.get("re-hue", "y"), pen = store.get("re-pen", "2"), sel = null, history = [];
  const P = new Map(paras.map((p) => [p.id, p]));
  const ws = $$(".w", sheet);
  ws.forEach((el, g) => { el.g = g; el.p = el.closest(".para").dataset.p; el.i = +el.dataset.i; });
  const ink = new Ink(sheet, page, {
    anchorAt(x, y) {
      const r = sheet.getBoundingClientRect(), pic = $(".page-pic", sheet).getBoundingClientRect();
      const X = x + r.left, Y = y + r.top;
      if (Y < pic.bottom && Y > pic.top) return "img";
      let best = null, d = Infinity;
      for (const w of ws) { const b = w.getBoundingClientRect(); const k = Math.hypot(Math.max(b.left - X, 0, X - b.right), Math.max(b.top - Y, 0, Y - b.bottom) * 1.5); if (k < d) { d = k; best = w; } }
      return best ? `${best.p}:${best.i}` : "img";
    },
    anchorBox(at) {
      const r = sheet.getBoundingClientRect();
      const [p, i] = at.split(":");
      const el = at === "img" ? $(".page-pic", sheet) : $(`.para[data-p="${CSS.escape(p)}"] .w[data-i="${+i}"]`, sheet);
      if (!el) return null;
      const b = el.getBoundingClientRect();
      return { x: b.left - r.left, y: b.top - r.top, u: at === "img" ? b.width / 40 : parseFloat(getComputedStyle(el).fontSize) };
    },
    onChange: (u) => remember(u)
  });
  ink.color = pen;

  /* ---------- drawing the marks ---------- */
  const quote = (p, a, b) => curly(P.get(p).toks.slice(a, b + 1).map((t) => t.parts.map((x) => x.t).join("")).join(" "));

  function paint() {
    const ms = list(page);
    $$(".w, .sp", sheet).forEach((el) => { el.className = el.className.split(" ").filter((c) => !/^(hl|ul|st|nt|edge)/.test(c)).join(" "); });
    for (const m of ms) {
      if (!["hl", "ul", "st", "note"].includes(m.k)) continue;
      const box = $(`.para[data-p="${CSS.escape(m.p)}"]`, sheet);
      if (!box) continue;
      const cls = m.k === "hl" ? ["hl", `hl-${m.c}`] : m.k === "note" ? ["nt"] : [m.k];
      for (let i = m.a; i <= m.b; i++) {
        $(`.w[data-i="${i}"]`, box)?.classList.add(...cls);
        if (i < m.b) $(`.sp[data-i="${i}"]`, box)?.classList.add(...cls);
      }
    }
    for (const box of $$(".para", sheet)) {
      const ns = ms.filter((m) => m.k === "note" && m.p === box.dataset.p).sort((a, b) => a.a - b.a);
      const host = $(".notes", box);
      if (host.contains(document.activeElement)) continue;
      host.innerHTML = ns.map((m) => `<div class="note"><small lang="en">${esc(m.q)}</small><p>${esc(m.text)}</p><button type="button" data-note="${m.id}" aria-label="Eslatmani tahrirlash">${icon("pencil")}</button></div>`).join("");
    }
    const bm = ms.some((m) => m.k === "bm");
    const rb = $(".ribbon", sheet);
    rb.setAttribute("aria-pressed", bm);
    ink.draw();
  }

  function remember(u) { history.push(u); if (history.length > 50) history.shift(); $('[data-act="undo"]', R).disabled = false; }
  function apply(puts, drops = []) { remember(change(page, puts, drops)); }

  /* cuts [a, b] of paragraph p out of existing marks of these kinds */
  function cut(p, a, b, kinds) {
    const puts = [], drops = [];
    for (const m of list(page)) {
      if (!kinds.includes(m.k) || m.p !== p || m.b < a || m.a > b) continue;
      drops.push(m.id);
      if (m.k === "note") continue;
      if (m.a < a) puts.push({ ...m, id: newId(), b: a - 1, q: quote(p, m.a, a - 1) });
      if (m.b > b) puts.push({ ...m, id: newId(), a: b + 1, q: quote(p, b + 1, m.b) });
    }
    return { puts, drops };
  }

  const split = ([x, y]) => {
    const out = [];
    for (let g = Math.min(x, y); g <= Math.max(x, y); g++) { const w = ws[g], l = out[out.length - 1]; if (l?.p === w.p) l.b = w.i; else out.push({ p: w.p, a: w.i, b: w.i }); }
    return out;
  };

  function put(kind, range, c) {
    const puts = [], drops = [];
    for (const { p, a, b } of split(range)) {
      const k = cut(p, a, b, [kind]);
      puts.push(...k.puts, { id: newId(), k: kind, p, a, b, q: quote(p, a, b), ...(kind === "hl" ? { c } : {}) });
      drops.push(...k.drops);
    }
    apply(puts, drops);
    paint();
  }

  function wipe(range) {
    const puts = [], drops = [];
    for (const { p, a, b } of split(range)) { const k = cut(p, a, b, ["hl", "ul", "st"]); puts.push(...k.puts); drops.push(...k.drops); }
    if (drops.length) { apply(puts, drops); paint(); }
  }

  /* ---------- selecting words with a finger or the mouse ---------- */
  const under = (e) => { const el = document.elementFromPoint(e.clientX, e.clientY); return el?.closest(".w, .sp") && sheet.contains(el) ? (el.closest(".w") || el.closest(".sp").previousElementSibling) : null; };
  const showSel = () => { const [a, b] = sel ? [Math.min(...sel), Math.max(...sel)] : [1, 0]; ws.forEach((w) => { const on = w.g >= a && w.g <= b; w.classList.toggle("sel", on); const s = w.nextElementSibling; if (s?.classList.contains("sp")) s.classList.toggle("sel", on && w.g < b); }); };
  const clearSel = () => { sel = null; showSel(); };

  sheet.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || !e.isPrimary || tool === "pen" || e.target.closest("button, a, textarea")) return;
    if (tool === "erase") { eraseInk(e); }
    const w = under(e);
    if ((!w && tool !== "erase") || (tool === "read" && e.pointerType !== "mouse")) return;
    closePop();
    if (e.pointerType === "mouse") e.preventDefault();
    sel = w ? [w.g, w.g] : null;
    showSel();
    const move = (ev) => { if (ev.pointerId !== e.pointerId) return; if (tool === "erase") eraseInk(ev); const x = under(ev); if (x && !sel) sel = [x.g, x.g]; if (x && x.g !== sel[1]) { sel[1] = x.g; showSel(); } };
    const end = (ev) => {
      if (ev.pointerId !== e.pointerId) return;
      window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", end); window.removeEventListener("pointercancel", end);
      const range = sel;
      if (ev.type === "pointercancel" || !range) { clearSel(); return; }
      if (tool === "read") { openPop(range); return; }
      clearSel();
      if (tool === "erase") wipe(range);
      else if (tool === "note") editNote(null, range);
      else put(tool, range, hue);
    };
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", end); window.addEventListener("pointercancel", end);
  });
  sheet.addEventListener("click", (e) => { if (tool === "read" && e.pointerType !== "mouse" && !e.target.closest("button")) { const w = under(e); if (w) { sel = [w.g, w.g]; showSel(); openPop(sel); } } });

  function eraseInk(e) {
    const r = sheet.getBoundingClientRect();
    const id = ink.hit(e.clientX - r.left, e.clientY - r.top);
    if (id) { apply([], [id]); ink.draw(); }
  }

  /* ---------- the little card over a word ---------- */
  async function openPop(range) {
    const lo = Math.min(...range), hi = Math.max(...range);
    const one = lo === hi, w = ws[lo];
    const text = split(range).map((s) => quote(s.p, s.a, s.b)).join(" ");
    const clean = text.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
    const mine = list(page).filter((m) => ["hl", "ul", "st"].includes(m.k) && split(range).some((s) => s.p === m.p && m.a <= s.b && m.b >= s.a));
    const draw = (entry) => {
      pop.innerHTML = `${entry ? `<a class="pop-word" href="${entry.href}">${entry.i ? figure(entry.i, "", { eager: true }) : ""}<span><b lang="en">${T(entry.en)}</b><span>${T(entry.uz)}</span></span></a>` : `<p class="pop-text" lang="en">${esc(clean.length > 70 ? `${clean.slice(0, 68)}…` : clean)}</p>`}
        <div class="pop-row">${sayBtn(clean, entry?.au)}${COLORS.map(([c, l]) => `<button type="button" class="sw hl-${c}" data-do="hl" data-c="${c}" aria-label="${l} rangga bo‘yash"></button>`).join("")}
          <button type="button" data-do="ul" aria-label="Tagiga chizish">${icon("underline")}</button><button type="button" data-do="st" aria-label="Ustidan chizish">${icon("strikethrough")}</button><button type="button" data-do="note" aria-label="Eslatma yozish">${icon("sticky-note")}</button>${mine.length ? `<button type="button" data-do="wipe" aria-label="Belgini olib tashlash">${icon("eraser")}</button>` : ""}</div>`;
      place(pop, w, ws[hi]);
    };
    pop.hidden = false;
    pop.onclick = (e) => {
      const b = e.target.closest("[data-do]");
      if (e.target.closest("a")) { closePop(); return; }
      if (!b) return;
      closePop();
      if (b.dataset.do === "wipe") wipe(range);
      else if (b.dataset.do === "note") editNote(null, range);
      else { if (b.dataset.c) { hue = b.dataset.c; store.set("re-hue", hue); } put(b.dataset.do, range, b.dataset.c); }
    };
    draw(null);
    if (!one) return;
    let entry = null;
    if (w.dataset.ref) {
      const [set, id] = w.dataset.ref.split("/");
      const x = (await data(`lugat/${set}`)).words.find((y) => y.id === id);
      if (x) entry = { en: x.en, uz: x.uz, i: x.photo?.src, au: x.au, href: set.startsWith("unit-") ? `#/unit/${+set.slice(5)}/w/${x.n}` : `#/lugat/${set}/${id}` };
    } else entry = await lookup(clean).catch(() => null);
    if (entry && !pop.hidden && sel && sel[0] === lo) draw(entry);
  }

  function place(el, a, b) {
    const A = a.getBoundingClientRect(), B = b.getBoundingClientRect(), W = el.offsetWidth, H = el.offsetHeight;
    const mid = A.top === B.top ? (A.left + B.right) / 2 : (A.left + A.right) / 2;
    el.style.left = `${Math.max(10, Math.min(innerWidth - W - 10, mid - W / 2)) + scrollX}px`;
    const above = A.top - H - 10;
    el.style.top = `${(above > 70 ? above : B.bottom + 10) + scrollY}px`;
  }
  function closePop() { if (!pop.hidden) { pop.hidden = true; pop.innerHTML = ""; } clearSel(); }
  const outside = (e) => { if (!pop.hidden && !e.target.closest("#pop, .w, .sp")) closePop(); };
  document.addEventListener("pointerdown", outside);
  const keys = (e) => {
    if (e.key === "Escape") closePop();
    if (e.key === "z" && (e.metaKey || e.ctrlKey) && !e.target.closest("input, textarea")) { e.preventDefault(); undo(); }
  };
  document.addEventListener("keydown", keys);

  /* ---------- notes ---------- */
  function editNote(id, range) {
    const old = id && list(page).find((m) => m.id === id);
    const s = old || { ...split(range)[0] };
    const box = $(`.para[data-p="${CSS.escape(s.p)}"] .notes`, sheet);
    const q = old ? old.q : quote(s.p, s.a, s.b);
    const form = document.createElement("form");
    form.className = "note edit";
    form.innerHTML = `<small lang="en">${esc(q)}</small><textarea rows="3" aria-label="Eslatma" placeholder="Fikringizni yozing">${esc(old?.text || "")}</textarea><div class="row"><button class="btn sm" type="submit">Saqlash</button><button class="link" type="button" data-x>${old ? "O‘chirish" : "Bekor qilish"}</button></div>`;
    const closeForm = () => { form.remove(); paint(); };
    form.onsubmit = (e) => {
      e.preventDefault();
      const text = $("textarea", form).value.trim();
      if (text) apply([{ ...(old || { id: newId(), k: "note", p: s.p, a: s.a, b: s.b, q }), text }]);
      else if (old) apply([], [old.id]);
      document.activeElement?.blur();
      closeForm();
    };
    $("[data-x]", form).onclick = () => { if (old) apply([], [old.id]); document.activeElement?.blur(); closeForm(); };
    if (id) $(`[data-note="${id}"]`, box)?.closest(".note").remove();
    box.append(form);
    $("textarea", form).focus();
  }

  /* ---------- toolbar ---------- */
  function colors() {
    const el = $("#kit-colors", R);
    const set = tool === "hl" ? COLORS.map(([c, l]) => `<button type="button" class="sw hl-${c}" data-hue="${c}" aria-pressed="${c === hue}" aria-label="${l}"></button>`) : tool === "pen" ? PENS.map(([c, l]) => `<button type="button" class="sw pen-${c}" data-pen="${c}" aria-pressed="${c === pen}" aria-label="${l} qalam"></button>`) : [];
    el.innerHTML = set.join("");
  }
  function pick(t) {
    tool = R.dataset.tool = t;
    ink.on = t === "pen";
    $$("[data-tool]", $(".kit", R)).forEach((b) => b.setAttribute("aria-pressed", b.dataset.tool === t));
    closePop();
    colors();
    if (t !== "read" && !store.get(`re-tip-${t}`)) {
      store.set(`re-tip-${t}`, "1");
      toast({ hl: "So‘zlar ustidan suring: marker bilan bo‘yaladi.", ul: "So‘zlar ustidan suring: tagiga chiziladi.", st: "So‘zlar ustidan suring: ustidan chiziladi.", pen: "Sahifaga chizing. Varaqlash uchun ikki barmoq yoki “O‘qish” tugmasi.", note: "Eslatma yozmoqchi bo‘lgan so‘zni bosing.", erase: "Belgi yoki chiziq ustidan suring." }[t]);
    }
  }
  function undo() {
    const u = history.pop();
    if (u) { change(page, u.puts, u.drops); paint(); }
    $('[data-act="undo"]', R).disabled = !history.length;
  }

  root.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const { act, tool: t, hue: h, pen: pn, note } = b.dataset;
    if (t && b.closest(".kit")) pick(t === tool ? "read" : t);
    if (h) { hue = h; store.set("re-hue", h); colors(); }
    if (pn) { pen = ink.color = pn; store.set("re-pen", pn); colors(); }
    if (note) editNote(note);
    if (act === "undo") undo();
    if (act === "bookmark") { const old = list(page).find((m) => m.k === "bm"); old ? apply([], [old.id]) : apply([{ id: "bm", k: "bm" }]); paint(); }
    if (act === "uz") { const on = store.get("re-uz") !== "1"; store.set("re-uz", on ? "1" : "0"); b.setAttribute("aria-pressed", on); $$(".para", sheet).forEach((p) => p.classList.toggle("show-uz", on)); }
    if (act === "p-uz") b.closest(".para").classList.toggle("show-uz");
    if (act === "smaller" || act === "bigger") { const s = Math.max(0, Math.min(4, +R.dataset.size + (act === "bigger" ? 1 : -1))); R.dataset.size = s; store.set("re-size", s); }
    if (act === "listen") listen(b);
  });

  function listen(b) {
    if (b.classList.contains("speaking")) { stopAudio(); return; }
    const box = b.closest(".para");
    const p = P.get(box.dataset.p);
    let text = "";
    const at = p.toks.map((t) => { const s = text.length; text += t.parts.map((x) => x.t).join("") + " "; return s; });
    const els = $$(".w", box);
    const mark = (k) => els.forEach((w, i) => w.classList.toggle("now", i === k));
    speak(text, { button: b, onWord: (ci) => { let k = at.findIndex((s) => s > ci); k = k < 0 ? at.length - 1 : k - 1; mark(k); }, onEnd: () => mark(-1) });
  }

  if (store.get("re-uz") === "1") $$(".para", sheet).forEach((p) => p.classList.add("show-uz"));
  bindExercises($(".exs", root), ch.c.questions);
  const owner = () => { $(".owner", sheet).textContent = account.user ? `${account.user.name} nusxasi` : ""; };
  owner();
  const offAccount = account.onChange(owner);
  const offMarks = onMarks((pg, from, ok) => { if (pg === page && from !== "user") paint(); if (!ok) toast("Xotira to‘lib qoldi: oxirgi belgi saqlanmadi."); });
  // Book text is for reading here, not for copying out.
  const block = (e) => { if (!e.target.closest?.("textarea, input")) e.preventDefault(); };
  sheet.addEventListener("copy", block);
  sheet.addEventListener("contextmenu", block);
  sheet.addEventListener("dragstart", block);
  paint();
  document.fonts?.ready.then(() => ink.draw());
  document.body.classList.add("reading");
  return () => { ink.destroy(); closePop(); offMarks(); offAccount(); document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", keys); document.body.classList.remove("reading"); };
}

/* ---------- all my marks ---------- */
export async function marksPage() {
  const ix = await data("index");
  const where = new Map([...ix.kitob.flatMap((b) => b.list.map((c) => [c.id, { href: `#/kitob/${b.id}/${c.n}`, en: c.title_en, sub: b.title_uz, image: c.cover }])),
    ...ix.unitlar.map((u) => [`${u.id}-s`, { href: `#/kitob/hikoyalar/${u.number}`, en: u.story_en, sub: "Qisqa hikoya", image: u.cover }]),
    ...ix.mavzu.map((m) => [`mavzu-${m.id}`, { href: `#/mavzu/${m.id}`, en: m.title_en, sub: "Mavzu", id: m.id }])]);
  const pages = markedPages().map((id) => ({ id, at: where.get(id), ms: list(id) })).filter((p) => p.at && p.ms.length).sort((a, b) => Math.max(...b.ms.map((m) => m.t)) - Math.max(...a.ms.map((m) => m.t)));
  return `${crumbs(["#/kitob", "Kitoblar"])}<header class="head"><h1 tabindex="-1">Mening belgilarim</h1><p class="lead">${account.user ? "Hamma belgilaringiz Google akkauntingizda saqlanadi." : "Belgilar hozir faqat shu brauzerda saqlanadi."} <button class="link" type="button" data-account>Batafsil</button></p></header>
    ${pages.length ? `<ul class="my">${pages.map(({ at, ms }) => {
      const ink = ms.filter((m) => m.k === "ink").length;
      return `<li><a class="my-head" href="${at.href}">${at.id ? scheme(at.id) : figure(at.image)}<span><b lang="en">${T(at.en)}</b><span>${T(at.sub)}</span></span>${ms.some((m) => m.k === "bm") ? icon("bookmark", "filled") : ""}</a>
        <ul>${ms.filter((m) => m.q).sort((a, b) => a.p.localeCompare(b.p) || a.a - b.a).map((m) => `<li><span class="${m.k === "hl" ? `hl hl-${m.c}` : m.k}" lang="en">${esc(m.q)}</span>${m.text ? `<p>${esc(m.text)}</p>` : ""}</li>`).join("")}${ink ? `<li class="muted">${icon("pencil")} ${ink} ta qalam chizig‘i</li>` : ""}</ul></li>`;
    }).join("")}</ul>` : `<div class="empty"><p>Hali belgi yo‘q. Kitobni ochib, so‘z ustiga bosing va rang tanlang.</p><a class="btn" href="#/kitob">${icon("book-open")}Kitoblarni ko‘rish</a></div>`}`;
}
