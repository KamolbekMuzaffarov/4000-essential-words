/* LevelUp: router and page frame. Plain HTML/CSS/JS modules, no build step for the pages.
   #/  #/lugat[/<set>[/<word>]]  #/unit/N[/w/<word>]  #/vocab[/U[/w/N]]  #/verbs[/<group>]  #/phrases[/N]
   #/mavzu[/<topic>]  #/kitob[/<book>[/<page>]]  #/belgilar  #/eslab  #/haqida */
import { $, $$, T, data, esc, figure, icon, sayBtn, seen, segment, speak, stopAudio, store } from "./lib.js";
import { bindCollection, collection, collectionHTML, setCard, wordHTML, wordsHome } from "./words.js";
import { bindPhrases, bindVerbs, phrasesPage, verbsPage } from "./verbs.js";
import { methodFigure, scheme } from "./schemes.js";
import { bindTopic, topicPage, topicsHome } from "./topics.js";
import { bindReader, bookPage, booksHome, marksPage, readerPage } from "./reader.js";
import { initSearch, openSearch } from "./search.js";
import { account, initAccount, openAccount } from "./account.js";

const main = $("#main");
const wordDlg = $("#word");
let leave = null, current = null, coll = null, inApp = false, run = 0;

/* ---------- home ---------- */
let pickN = Math.floor(Date.now() / 864e5);
const wordHref = (ref) => { const [set, id] = ref.split("/"); return set.startsWith("unit-") ? `#/unit/${+set.slice(5)}/w/${id}` : `#/lugat/${ref}`; };
const stage = (f) => `
  <a class="stage-pic" href="${wordHref(f.ref)}">${figure(f.photo.big || f.photo.src, f.en, { eager: true, w: f.photo.w, h: f.photo.h })}</a>
  <div class="stage-text"><div class="stage-top"><p class="stage-en" lang="en">${T(f.en)}</p>${sayBtn(f.en, f.au, "big")}</div>
    <p class="stage-ipa"><span class="ipa">${esc(f.ipa || "")}</span> ${T(f.pos_uz || "")}</p><p class="stage-uz">${T(f.uz)}</p>
    <p class="stage-hook">${T(f.hook_uz)}</p>
    <div class="stage-end"><a class="more" href="${wordHref(f.ref)}">To‘liq ochish</a><button class="round" type="button" data-act="another" aria-label="Boshqa so‘z">${icon("shuffle")}</button></div></div>`;

const tile = (cls, href, label, n, unit, fig, link) => `<a class="tile ${cls}" href="${href}"><span class="tile-l">${label}</span><span class="tile-n"><b>${n}</b><small>${unit}</small></span><span class="tile-f" aria-hidden="true">${fig}</span><span class="tile-e"><span class="more">${link}</span></span></a>`;
const bars = (ns, on) => { const top = Math.max(...ns); return `<span class="bars">${ns.map((n, i) => `<i${i === on ? ' class="on"' : ""} style="--v:${Math.max(.14, n / top).toFixed(2)}"></i>`).join("")}</span>`; };
const dial = (v) => `<svg class="dial" viewBox="0 0 48 48"><circle cx="24" cy="24" r="19"/>${v ? `<circle class="on" cx="24" cy="24" r="19" pathLength="100" stroke-dasharray="${(v * 100).toFixed(1)} 100"/>` : ""}<text x="24" y="28">${Math.round(v * 100)}%</text></svg>`;

const pillars = (us, on) => us.map((u) => `<li${u.number === on ? ' class="on"' : ""}><a href="#/unit/${u.number}">${figure(u.cover)}<b>${u.number}</b><span><strong lang="en">${T(u.story_en)}</strong><small>${T(u.story_uz)}</small></span></a></li>`).join("");
const DEMO = ["present-perfect", "future-forms", "articles", "passive", "go-get"];

async function home() {
  const [ix, V] = await Promise.all([data("index"), data("verbs")]);
  let last = null;
  try { last = JSON.parse(store.get("re-last")); } catch { /* nothing read yet */ }
  const S = seen();
  const chapters = [...ix.kitob.flatMap((b) => b.list.map((c) => c.id)), ...ix.unitlar.map((u) => `${u.id}-s`)];
  const read = chapters.filter((c) => S.has(c)).length;
  const words = ix.words.sets + ix.words.units + ix.words.vocab;
  const groups = Object.values(ix.mavzu.reduce((o, m) => { o[m.group] = (o[m.group] || 0) + 1; return o; }, {}));
  const at = Math.min(29, +store.get("re-unit", "1") - 1 || 0), tens = Math.floor(at / 10);
  const demo = DEMO.map((id) => ix.mavzu.find((m) => m.id === id));
  const verbs = V.stages.flatMap((s) => s.groups).filter((g) => /\[/.test(g.verbs[0].v2)).slice(0, 5).map((g) => [g, g.verbs[0]]);
  const forms = (x) => T(x).replace(/\[([^\]]+)\]/g, "<mark>$1</mark>");
  return { title: "LevelUp", html: `
    <header class="head with-tools"><div><h1 tabindex="-1">Bugun nimani o‘rganamiz?</h1></div>
      ${last ? `<a class="resume" href="${esc(last.href)}">${figure(last.image)}<span><small>Davom ettirish</small><b lang="en">${T(last.en)}</b></span>${icon("arrow-right")}</a>` : `<p class="badge"><i></i><b>${words}</b> ta so‘z</p>`}</header>
    <section class="tiles" aria-label="Bo‘limlar">
      ${tile("t0", "#/lugat", "Lug‘atlar", words, "ta so‘z", bars([ix.words.sets, ix.words.vocab, ix.words.units], 2), "So‘zlarni ko‘rish")}
      ${tile("t1", "#/mavzu", "Grammatika", ix.mavzu.length, "ta mavzu", bars(groups, 0), "Mavzuni tanlash")}
      ${tile("t2", "#/kitob", "Kitob va hikoyalar", chapters.length, "ta matn", dial(read / chapters.length), "O‘qishni boshlash")}
      ${tile("t3", "#/verbs", "Noto‘g‘ri fe’llar", ix.verbs.count, "ta fe’l", `<span class="vow"><i>i</i><i>a</i><i>u</i></span>`, "Jadvalni ochish")}
    </section>
    <section class="split a">
      <div class="stage ink" id="stage" aria-label="Kun so‘zi">${stage(ix.featured[pickN % ix.featured.length])}</div>
      <div class="pane"><div class="sec"><h2>600 asosiy so‘z</h2>${segment("tens", [[0, "1–10"], [1, "11–20"], [2, "21–30"]], tens, "Unitlar")}</div>
        <ol class="pillars" id="pillars">${pillars(ix.unitlar.slice(tens * 10, tens * 10 + 10), at + 1)}</ol></div>
    </section>
    <section class="split b">
      <div class="pane demo"><div class="sec"><h2>Qoida bitta sxemada</h2><a class="more" href="#/mavzu">Hamma mavzular</a></div>
        <div class="demo-in"><a class="demo-pic" id="demo" href="#/mavzu/${demo[0].id}">${scheme(demo[0].id, demo[0].title_uz)}</a>
        <ul>${demo.map((m, i) => `<li><a href="#/mavzu/${m.id}" data-demo="${m.id}"${i ? "" : ' class="on"'}><b lang="en">${T(m.title_en)}</b><small>${T(m.title_uz)}</small></a></li>`).join("")}</ul></div></div>
      <div class="pane books"><div class="sec"><h2>Kitoblar</h2><a class="more" href="#/kitob">Hammasi</a></div>
        <ul class="rows">${ix.kitob.map((b) => `<li><a href="#/kitob/${b.id}">${figure(b.cover)}<span><b lang="en">${T(b.title_en)}</b><small>${T(b.title_uz)}</small></span><i class="lvl">${b.level}</i></a></li>`).join("")}</ul>
        <p class="sample" lang="en">Look up. <i class="hl hl-y">Higher!</i> A giraffe can look over <i class="ul">the roof</i> of a small house.</p></div>
    </section>
    <section class="block"><div class="sec"><h2>Manzarali to‘plamlar</h2><a class="more" href="#/lugat">Hamma lug‘atlar</a></div><ul class="sets">${ix.lugat.map((s) => setCard(s)).join("")}</ul></section>
    <section class="split c">
      <div class="pane flush"><div class="sec"><h2>Noto‘g‘ri fe’llar</h2><a class="more" href="#/verbs">Hammasi, ${ix.verbs.count} ta</a></div>
        <table class="verb-table"><thead><tr><th scope="col">1-shakl</th><th scope="col">2-shakl</th><th scope="col">3-shakl</th><th><span class="sr">Tinglash</span></th></tr></thead><tbody>${verbs.map(([g, v]) => `<tr><th scope="row"><a href="#/verbs/${g.id}" lang="en">${T(v.v1)}</a><small>${T(v.uz)}</small></th><td lang="en">${forms(v.v2)}</td><td lang="en">${forms(v.v3)}</td><td class="end">${sayBtn(v.tts || v.v1, v.au)}</td></tr>`).join("")}</tbody></table></div>
      <a class="ink talk" href="#/phrases"><span class="bubbles" lang="en" aria-hidden="true"><span>Where are you going?</span><span>Nowhere.</span><span>Did you see anything?</span><span>I saw nothing.</span><span>Is anyone here?</span></span><b>Kundalik savollar</b><small>${ix.phrases.count} ta savol va qisqa javoblar</small></a>
    </section>
    <a class="why pane" href="#/eslab"><span><b>Qanday qilib esda qoladi?</b><span>Sayt ortidagi sakkizta xotira usuli va ularning manbalari.</span></span>${icon("arrow-right")}</a>`,
  bind(root) {
    const show = (id) => {
      const a = $("#demo");
      if (a.dataset.id === id) return;
      a.dataset.id = id; a.href = `#/mavzu/${id}`; a.innerHTML = scheme(id);
      $$("[data-demo]", root).forEach((x) => x.classList.toggle("on", x.dataset.demo === id));
    };
    root.addEventListener("click", (e) => {
      if (e.target.closest('[data-act="another"]')) { stopAudio(); $("#stage").innerHTML = stage(ix.featured[++pickN % ix.featured.length]); $('[data-act="another"]').focus(); }
      const seg = e.target.closest('[data-seg="tens"]');
      if (seg) { const k = +seg.dataset.v; $$('[data-seg="tens"]', root).forEach((x) => x.setAttribute("aria-pressed", x === seg)); $("#pillars").innerHTML = pillars(ix.unitlar.slice(k * 10, k * 10 + 10), k * 10 + 1); $("#pillars").scrollLeft = 0; }
    });
    root.addEventListener("pointerover", (e) => {
      if (e.pointerType !== "mouse") return;
      const d = e.target.closest("[data-demo]"), p = e.target.closest("#pillars > li");
      if (d) show(d.dataset.demo);
      if (p) $$("#pillars > li").forEach((x) => x.classList.toggle("on", x === p));
    });
    root.addEventListener("focusin", (e) => {
      const d = e.target.closest("[data-demo]"), p = e.target.closest("#pillars > li");
      if (d) show(d.dataset.demo);
      if (p) $$("#pillars > li").forEach((x) => x.classList.toggle("on", x === p));
    });
  } };
}

async function memory() {
  const m = await data("eslab");
  const S = Object.fromEntries(m.sources.map((s, i) => [s.id, i + 1]));
  return `<header class="head"><h1 tabindex="-1">${T(m.title_uz)}</h1><p class="lead">Sayt shu usullar asosida tuzilgan. Yosh va katta o‘quvchida farq qiladigan joyi alohida yozilgan.</p></header>
    <ul class="methods">${m.methods.map((x, i) => `<li class="pane">${methodFigure(i)}<div><h2>${T(x.title_uz)}</h2><p>${T(x.why_uz)}${x.sources.map((s) => ` <a class="ref" href="#/eslab" data-src="${s}" aria-label="${S[s]}-manba">${S[s]}</a>`).join("")}</p><p><b>Saytda:</b> ${T(x.on_site_uz)}</p><p><b>Yoshga qarab:</b> ${T(x.age_uz)}</p></div></li>`).join("")}</ul>
    <section class="block"><h2>Manbalar</h2><ol class="sources">${m.sources.map((s) => `<li id="s-${s.id}"><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${T(s.title_uz)}</a><p>${T(s.note_uz)}</p></li>`).join("")}</ol></section>`;
}

const about = () => `
  <header class="head"><h1 tabindex="-1">Sayt haqida</h1></header>
  <div class="prose pane">
    <p>Hikoyalar, kitobchalar, misollar, izohlar, sxemalar va mashqlar shu sayt uchun yozilgan.</p>
    <p class="by" lang="en"><a href="https://t.me/Lily_0222" target="_blank" rel="noopener">Content by <b>Sunnatova Nilufar</b></a><a href="https://kamolbek.com" target="_blank" rel="noopener">Created by <b>Kamolbek Muzaffarov</b></a></p>
    <h2>So‘zlar qayerdan</h2>
    <p>1–30-unitlardagi so‘zlar ro‘yxati Paul Nation’ning <i lang="en">4000 Essential English Words 1</i> kitobidagi tartibda. Kitobning matni, hikoyalari va rasmlari saytda yo‘q. “Mening uyim”, “Qiziqish va hordiq” va “Maktab hayoti” so‘zlari maktab darsligi mavzulari bo‘yicha tanlangan.</p>
    <h2>Rasm va ovoz</h2>
    <p>Hamma suratlar Wikimedia Commons’dan olingan. Muallifi va litsenziyasi surat ochilganda ostida hamda <a href="https://github.com/KamolbekMuzaffarov/LevelUp/blob/main/CREDITS.md" target="_blank" rel="noopener">to‘liq ro‘yxatda</a> yozilgan. Suratlarning bir qismi to‘g‘ridan-to‘g‘ri Wikimedia serveridan ochiladi. Yozib olingan talaffuz Piper va Kokoro bilan tayyorlangan (LibriTTS-R ovozi, CC BY 4.0). Boshqa matnlarni brauzer ovozi o‘qiydi.</p>
    <p>Shriftlar: Urbanist va Literata (OFL). Tugma belgilari: Lucide (ISC).</p>
  </div>`;

/* ---------- routes ---------- */
async function page(parts) {
  const [a, b, c, d] = parts;
  const wrap = (html, title, bind) => html && { html, title, bind };
  if (!a) return home();
  if (a === "lugat" && !b) return wrap(await wordsHome(), "Lug‘atlar");
  if (a === "vocab" && !b) return wrap(await wordsHome(), "Lug‘atlar");
  if (["lugat", "unit", "vocab"].includes(a)) {
    if (a === "unit" && c === "hikoya") { location.replace(`#/kitob/hikoyalar/${+b}`); return "moved"; }
    const ix = await data("index");
    const n = parseInt(b, 10);
    const known = a === "unit" ? n >= 1 && n <= ix.unitlar.length : a === "vocab" ? ix.vocab.some((v) => v.unit === n) : ix.lugat.some((s) => s.id === b);
    if (!known) return null;
    const cl = await collection(a === "lugat" ? "scene" : a, a === "unit" ? `unit-${String(n).padStart(2, "0")}` : a === "vocab" ? n : b);
    return { html: collectionHTML(cl), title: cl.title, bind: bindCollection, coll: cl };
  }
  if (a === "verbs") return wrap(await verbsPage(b), "Noto‘g‘ri fe’llar", (r) => bindVerbs(r, b));
  if (a === "phrases") return wrap(await phrasesPage(), "Kundalik savollar", (r) => bindPhrases(r, b));
  if (a === "mavzu" && !b) return wrap(await topicsHome(), "Mavzular");
  if (a === "mavzu") {
    if (!(await data("index")).mavzu.some((m) => m.id === b)) return null;
    const t = await topicPage(b);
    return { html: t.html, title: t.m.title_en, bind: (r) => bindTopic(r, t.m) };
  }
  if (a === "kitob" && !b) return wrap(await booksHome(), "Kitoblar");
  if (a === "kitob" && !c) return b === "hikoyalar" ? wrap(await booksHome(), "Kitoblar") : wrap(await bookPage(b), "Kitoblar");
  if (a === "kitob") {
    const r = await readerPage(b, parseInt(c, 10));
    return r && { html: r.html, title: r.ch.c.title_en, bind: (el) => bindReader(el, r) };
  }
  if (a === "belgilar") return wrap(await marksPage(), "Mening belgilarim");
  if (a === "eslab") return wrap(await memory(), "Qanday qilib esda qoladi?");
  if (a === "haqida") return wrap(about(), "Sayt haqida");
  return null;
}

/* The word window has its own address (…/w/afraid), but the page under it stays put. */
const splitWord = (p) => p[0] === "lugat" && p[2] ? [p.slice(0, 2), p[2]] : (p[0] === "unit" || p[0] === "vocab") && p[2] === "w" && p[3] ? [p.slice(0, 2), p[3]] : [p, null];

async function route() {
  const mine = ++run;
  const all = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean).map((s) => { try { return decodeURIComponent(s); } catch { return s; } });
  const [parts, word] = splitWord(all);
  const key = parts.join("/");
  if (key !== current) {
    let p, failed = false;
    try { p = await page(parts); } catch (e) {
      console.error(e);
      p = { title: "Yuklanmadi", html: `<div class="empty"><h1 tabindex="-1">Sahifa yuklanmadi</h1><p>Internet aloqasini tekshirib, yana urinib ko‘ring.</p><button class="btn" type="button" data-retry>${icon("rotate-ccw")}Qayta yuklash</button></div>` };
      failed = true;
    }
    if (mine !== run || p === "moved") return;
    p ||= { title: "Topilmadi", html: `<div class="empty"><h1 tabindex="-1">Bunday sahifa yo‘q</h1><p>Havola eskirgan bo‘lishi mumkin. Kerakli so‘zni qidiruvdan toping.</p><button class="btn" type="button" data-search>${icon("search")}Qidirish</button></div>` };
    stopAudio();
    leave?.();
    leave = null;
    $$("dialog[open]").forEach((d) => d.close());
    const first = !$(".view", main);
    const root = document.createElement("div");
    root.className = "view";
    root.innerHTML = p.html;
    main.replaceChildren(root);
    current = failed ? null : key;
    coll = p.coll || null;
    if (parts[0] === "unit") store.set("re-unit", String(parseInt(parts[1], 10)));
    document.title = p.title === "LevelUp" ? p.title : `${p.title} · LevelUp`;
    if (!word) { window.scrollTo(0, 0); if (!first) $("h1", root)?.focus({ preventScroll: true }); }
    leave = p.bind?.(root) || null;
    const top = ["unit", "vocab", "verbs", "phrases"].includes(parts[0]) ? "lugat" : parts[0] === "belgilar" ? "kitob" : parts[0] || "";
    $$("[data-dock]").forEach((x) => x.dataset.dock === parts[0] ? x.setAttribute("aria-current", "page") : x.removeAttribute("aria-current"));
    $$("[data-nav]").forEach((x) => x.dataset.nav === top ? x.setAttribute("aria-current", "page") : x.removeAttribute("aria-current"));
  }
  if (word && coll) {
    const html = wordHTML(coll, word);
    if (html) {
      stopAudio();
      $(".wd", wordDlg).innerHTML = html;
      $(".wd", wordDlg).scrollTop = 0;
      if (!wordDlg.open) wordDlg.showModal();
      $("h2", wordDlg).focus({ preventScroll: true });
      return;
    }
  }
  if (wordDlg.open) wordDlg.close();
}

const closeWord = () => { stopAudio(); if (inApp) history.back(); else location.replace(coll.base); };
const step = (dir) => $(`a[data-dir="${dir}"]`, wordDlg)?.click();

wordDlg.addEventListener("cancel", (e) => { e.preventDefault(); closeWord(); });
wordDlg.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft") step(-1); if (e.key === "ArrowRight") step(1); });
wordDlg.addEventListener("click", (e) => { if (e.target === wordDlg || e.target.closest("[data-close-word]")) closeWord(); });
let tx = null;
wordDlg.addEventListener("touchstart", (e) => { tx = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
wordDlg.addEventListener("touchend", (e) => { if (!tx) return; const dx = e.changedTouches[0].clientX - tx[0], dy = e.changedTouches[0].clientY - tx[1]; if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) step(dx < 0 ? 1 : -1); tx = null; }, { passive: true });

/* ---------- theme ---------- */
const dark = matchMedia("(prefers-color-scheme: dark)");
function theme() {
  const t = store.get("re-theme") || (dark.matches ? "dark" : "light");
  document.documentElement.dataset.theme = t;
  $("meta[name=theme-color]").content = t === "dark" ? "#0b0b0b" : "#efefed";
  $$("[data-theme-btn]").forEach((b) => { b.innerHTML = icon(t === "dark" ? "sun" : "moon"); b.setAttribute("aria-label", t === "dark" ? "Kunduzgi rejim" : "Tungi rejim"); });
}
dark.addEventListener("change", theme);

document.addEventListener("click", (e) => {
  const t = e.target;
  const say = t.closest("[data-say]");
  if (say) { e.preventDefault(); say.classList.contains("speaking") ? stopAudio() : speak(say.dataset.say, { clip: say.dataset.clip, button: say }); return; }
  const swap = t.closest("a[data-replace]");
  if (swap) { e.preventDefault(); location.replace(swap.getAttribute("href")); return; }
  const src = t.closest("[data-src]");
  if (src) { e.preventDefault(); $(`#s-${src.dataset.src}`).scrollIntoView({ block: "center" }); $(`#s-${src.dataset.src} a`).focus({ preventScroll: true }); return; }
  if (t.closest("a.word-open")) inApp = true; else if (t.closest('a[href^="#/"]')) inApp = false;
  if (t.closest("[data-search]")) openSearch();
  if (t.closest("[data-account]")) openAccount();
  const tb = t.closest("[data-theme-btn]");
  if (tb) {
    const go = () => { store.set("re-theme", document.documentElement.dataset.theme === "dark" ? "light" : "dark"); theme(); };
    if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) go();
    else {
      const r = tb.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      document.documentElement.classList.add("theming");
      const v = document.startViewTransition(go);
      v.ready.then(() => document.documentElement.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px at ${x}px ${y}px)`] }, { duration: 520, easing: "cubic-bezier(.22,1,.36,1)", pseudoElement: "::view-transition-new(root)" })).catch(() => {});
      v.finished.finally(() => document.documentElement.classList.remove("theming"));
    }
  }
  if (t.closest("[data-retry]")) { current = null; route(); }
  if (t.closest("#sheet [data-close]") || t.id === "sheet") { $("#sheet").close(); }
});

$$("[data-icon]").forEach((el) => { el.insertAdjacentHTML("afterbegin", icon(el.dataset.icon)); });
theme();
initSearch();
initAccount();
account.onChange(() => {
  const b = $("#me");
  b.innerHTML = account.user ? `<span class="initial">${esc(account.user.name.trim().charAt(0).toUpperCase())}</span>` : icon("user");
});
window.addEventListener("hashchange", route);
route();
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
