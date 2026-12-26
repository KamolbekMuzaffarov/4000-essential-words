/* Rasmli English: router and page frame. Plain HTML/CSS/JS modules, no build step for the pages.
   #/  #/lugat[/<set>[/<word>]]  #/unit/N[/w/<word>]  #/vocab[/U[/w/N]]  #/verbs[/<group>]  #/phrases[/N]
   #/mavzu[/<topic>]  #/kitob[/<book>[/<page>]]  #/belgilar  #/eslab  #/haqida */
import { $, $$, T, crumbs, data, esc, figure, icon, sayBtn, speak, stopAudio, store } from "./lib.js";
import { bindCollection, collection, collectionHTML, phrasesDoor, verbsDoor, wordHTML, wordsHome } from "./words.js";
import { bindPhrases, bindVerbs, phrasesPage, verbsPage } from "./verbs.js";
import { bindTopic, topicPage, topicsHome } from "./topics.js";
import { bindReader, bookPage, booksHome, marksPage, readerPage } from "./reader.js";
import { initSearch, openSearch } from "./search.js";
import { account, initAccount, openAccount } from "./account.js";

const main = $("#main");
const wordDlg = $("#word");
let leave = null, current = null, coll = null, inApp = false, run = 0;

/* ---------- home ---------- */
let pickN = Math.floor(Date.now() / 864e5);
const stage = (f) => `
  <a class="stage-pic" href="${f.ref.startsWith("unit-") ? `#/unit/${+f.ref.slice(5, 7)}/w/${f.ref.split("/")[1]}` : `#/lugat/${f.ref}`}">${figure(f.image, f.en, { eager: true })}</a>
  <div class="stage-text"><p class="stage-en" lang="en">${T(f.en)}</p>${sayBtn(f.en, f.au, "big")}<p class="stage-uz">${T(f.uz)}</p><p class="stage-hook">${T(f.hook_uz)}</p></div>
  <button class="round" type="button" data-act="another" aria-label="Boshqa so‘z">${icon("shuffle")}</button>`;

async function home() {
  const ix = await data("index");
  let last = null;
  try { last = JSON.parse(store.get("re-last")); } catch { /* nothing read yet */ }
  const c = ix.lugat.slice(1, 7);
  return { title: "Rasmli English", html: `
    <section class="hero">
      <div><h1 tabindex="-1">Rasmini ko‘rgan so‘z <mark class="swipe">esda qoladi</mark></h1>
        <p class="lead">Ingliz tili: har bir so‘zga rasm, har bir qoidaga sxema, har bir kitobga marker va qalam.</p>
        <button class="ask" type="button" data-search>${icon("search")}<span>So‘z, mavzu yoki kitobni qidiring</span><kbd>/</kbd></button></div>
      <div class="stage" id="stage">${stage(ix.featured[pickN % ix.featured.length])}</div>
    </section>
    ${last ? `<a class="resume" href="${esc(last.href)}">${figure(last.image)}<span><small>O‘qishni davom ettirish</small><b lang="en">${T(last.en)}</b><span>${T(last.book)}</span></span>${icon("arrow-right")}</a>` : ""}
    <section class="doors" aria-label="Bo‘limlar">
      <a class="door" href="#/lugat"><span class="d-art mosaic">${c.map((s) => figure(s.cover)).join("")}</span><h2>Lug‘atlar</h2><p>Manzarali to‘plamlar, 600 asosiy so‘z, maktab mavzulari va noto‘g‘ri fe’llar.</p></a>
      <a class="door" href="#/mavzu"><span class="d-art trains" lang="en" aria-hidden="true"><span><i class="role subject">She</i><i class="role verb">reads</i><i class="role time">every day</i></span><span><i class="role object">The window</i><i class="role auxiliary">was</i><i class="role verb">broken</i></span><span><i class="role question">Where</i><i class="role auxiliary">do</i><i class="role subject">you</i><i class="role verb">live?</i></span></span><h2>Mavzular</h2><p>${ix.mavzu.length} ta grammatika mavzusi: rangli qolip, tipik xatolar va mashqlar.</p></a>
      <a class="door" href="#/kitob"><span class="d-art leaf" lang="en" aria-hidden="true"><span>Look up. <i class="hl hl-y">Higher!</i> A giraffe is tall enough to look over <i class="ul">the roof<svg viewBox="0 0 120 40" preserveAspectRatio="none"><path class="pen pen-3" stroke-width="2.5" d="M4 22C2 6 60 1 98 6s22 26-24 31S8 38 4 22"/></svg></i> of a small house.</span></span><h2>Kitoblar</h2><p>${ix.kitob.length} ta kitobcha va ${ix.unitlar.length} ta hikoya. Bo‘yang, chizing, eslatma yozing.</p></a>
    </section>
    <section class="block"><h2>Har kuni kerak bo‘ladi</h2><div class="pair">${verbsDoor(ix)}${phrasesDoor(ix)}</div></section>
    <a class="why" href="#/eslab">${figure("art/eslab/ilgak.svg")}<span><b>Qanday qilib esda qoladi?</b><span>Sayt ortidagi sakkizta xotira usuli va ularning manbalari.</span></span>${icon("arrow-right")}</a>`,
  bind(root) {
    root.addEventListener("click", (e) => { if (e.target.closest('[data-act="another"]')) { stopAudio(); $("#stage").innerHTML = stage(ix.featured[++pickN % ix.featured.length]); $('[data-act="another"]').focus(); } });
  } };
}

async function memory() {
  const m = await data("eslab");
  const S = Object.fromEntries(m.sources.map((s, i) => [s.id, i + 1]));
  return `<header class="head"><h1 tabindex="-1">${T(m.title_uz)}</h1><p class="lead">Sayt shu usullar asosida tuzilgan. Yosh va katta o‘quvchida farq qiladigan joyi alohida yozilgan.</p></header>
    <ul class="methods">${m.methods.map((x) => `<li>${figure(x.image)}<div><h2>${T(x.title_uz)}</h2><p>${T(x.why_uz)}${x.sources.map((s) => ` <a class="ref" href="#/eslab" data-src="${s}" aria-label="${S[s]}-manba">${S[s]}</a>`).join("")}</p><p><b>Saytda:</b> ${T(x.on_site_uz)}</p><p><b>Yoshga qarab:</b> ${T(x.age_uz)}</p></div></li>`).join("")}</ul>
    <section class="block"><h2>Manbalar</h2><ol class="sources">${m.sources.map((s) => `<li id="s-${s.id}"><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${T(s.title_uz)}</a><p>${T(s.note_uz)}</p></li>`).join("")}</ol></section>`;
}

const about = () => `
  <header class="head"><h1 tabindex="-1">Sayt haqida</h1></header>
  <div class="prose">
    <p>Hikoyalar, kitobchalar, misollar, izohlar, sxemalar va mashqlar shu sayt uchun yozilgan.</p>
    <h2>So‘zlar qayerdan</h2>
    <p>1–30-unitlardagi so‘zlar ro‘yxati Paul Nation’ning <i lang="en">4000 Essential English Words 1</i> kitobidagi tartibda. Kitobning matni, hikoyalari va rasmlari saytda yo‘q. “Mening uyim”, “Qiziqish va hordiq” va “Maktab hayoti” so‘zlari maktab darsligi mavzulari bo‘yicha tanlangan.</p>
    <h2>Rasm va ovoz</h2>
    <p>Chizma rasmlardagi belgilar: <a href="art/LICENSE-fluent-emoji.txt">Microsoft Fluent Emoji</a> (MIT). Suratlar: Wikimedia Commons, muallifi va litsenziyasi har bir surat yonida hamda <a href="https://github.com/KamolbekMuzaffarov/4000-essential-words/blob/main/CREDITS.md" target="_blank" rel="noopener">to‘liq ro‘yxatda</a>. Yozib olingan talaffuz Piper va Kokoro bilan tayyorlangan (LibriTTS-R ovozi, CC BY 4.0). Boshqa matnlarni brauzer ovozi o‘qiydi.</p>
    <p>Shriftlar: Wix Madefor va Literata (OFL). Tugma belgilari: Lucide (ISC).</p>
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
    document.title = p.title === "Rasmli English" ? p.title : `${p.title} · Rasmli English`;
    if (!word) { window.scrollTo(0, 0); if (!first) $("h1", root)?.focus({ preventScroll: true }); }
    leave = p.bind?.(root) || null;
    const top = ["unit", "vocab", "verbs", "phrases"].includes(parts[0]) ? "lugat" : parts[0] === "belgilar" ? "kitob" : parts[0] || "";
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
  $("meta[name=theme-color]").content = t === "dark" ? "#0E1230" : "#F5F6FB";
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
  if (t.closest("[data-theme-btn]")) { store.set("re-theme", document.documentElement.dataset.theme === "dark" ? "light" : "dark"); theme(); }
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
