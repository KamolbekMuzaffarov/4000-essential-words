/* Lug‘atlar: the list of collections, one collection, one word. */
import { $, $$, T, credit, crumbs, data, esc, figure, icon, pager, sayBtn, see, segment, starred, store } from "./lib.js";

/* Every collection is brought to one shape: { base, title, sub, lead, groups: [{ title, hint, words }], extra } */
const HOOK_ICON = { rasm: "image", harakat: "hand", tovush: "volume-2", oila: "library", juft: "shapes", eslatma: "brain" };

function shapeWord(w, src) {
  const photo = w.img || w.photo;
  return {
    id: String(w.id ?? w.n), key: src.kind === "scene" ? w.id : String(w.n), n: w.n, en: w.en, uz: w.uz, au: w.au, ipa: w.ipa,
    pos: w.pos_uz || w.pos, photo, w
  };
}

export async function collection(kind, id) {
  if (kind === "vocab") {
    const [v, ix] = await Promise.all([data(`vocab/${id}`), data("index")]);
    const i = ix.vocab.findIndex((x) => x.unit === v.unit);
    const near = (x) => x && [`#/vocab/${x.unit}`, x.title_uz];
    return {
      base: `#/vocab/${v.unit}`, set: `vocab-${v.unit}`, wordPath: "w/", title: v.title_uz, en: v.title, lead: "Maktab darsligi mavzusi bo‘yicha so‘z va iboralar, haqiqiy suratlar bilan.",
      groups: v.sections.map((s) => ({ title: s.uz, en: s.en, words: s.items.map((w) => shapeWord(w, { kind })) })),
      extra: v.formation ? formation(v.formation) : "", prev: near(ix.vocab[i - 1]) || ["#/lugat", "Lug‘atlar"], next: near(ix.vocab[i + 1]) || ["#/phrases", "Kundalik savollar"]
    };
  }
  const [d, ix] = await Promise.all([data(`lugat/${id}`), data("index")]);
  if (kind === "unit") {
    const n = d.number;
    return {
      base: `#/unit/${n}`, set: d.id, wordPath: "w/", title: `${n}-unit`, lead: "Yigirmata so‘z, keyin ular ishtirok etgan qisqa hikoya.",
      groups: [{ words: d.words.map((w) => shapeWord(w, { kind })) }],
      cover: d.story.photo.src, story: { href: `#/kitob/hikoyalar/${n}`, image: d.story.photo.src, en: d.story.title_en, uz: d.story.title_uz },
      prev: n > 1 ? [`#/unit/${n - 1}`, `${n - 1}-unit`] : ["#/lugat", "Lug‘atlar"], next: n < ix.unitlar.length ? [`#/unit/${n + 1}`, `${n + 1}-unit`] : ["#/verbs", "Noto‘g‘ri fe’llar"], number: n
    };
  }
  const i = ix.lugat.findIndex((x) => x.id === id);
  const near = (x) => x && [`#/lugat/${x.id}`, x.title_uz];
  const by = (g) => d.words.filter((w) => w.group === g).map((w) => shapeWord(w, { kind }));
  return {
    base: `#/lugat/${id}`, set: id, wordPath: "", title: d.title_uz, en: d.title_en, lead: d.intro_uz,
    groups: d.groups?.length ? d.groups.map((g) => ({ title: g.title_uz, hint: g.hint_uz, words: by(g.id) })).filter((g) => g.words.length) : [{ words: d.words.map((w) => shapeWord(w, { kind })) }],
    extra: (d.see_also?.length ? seeAlso(d.see_also) : "") + (d.families?.length ? families(d.families) : ""),
    prev: near(ix.lugat[i - 1]) || ["#/lugat", "Lug‘atlar"], next: near(ix.lugat[i + 1]) || ["#/unit/1", "1-unit"]
  };
}

const seeAlso = (list) => `<p class="also">Shu mavzudagi yana so‘zlar: ${list.map((x) => `<a href="#/lugat/${x.set}/${x.id}" lang="en">${T(x.en)}</a>`).join(", ")}</p>`;

function families(rows) {
  const cols = [["verb", "Fe’l", "verb"], ["noun", "Ot", "subject"], ["adjective", "Sifat", "object"], ["adverb", "Ravish", "time"]].filter(([k]) => rows.some((r) => r[k]));
  return `<section class="block"><h2>So‘z oilalari</h2><p class="lead">Bitta o‘zakdan bir nechta so‘z yasaladi.</p>
    <div class="pane flush scroll"><table class="grid-table"><thead><tr>${cols.map(([, l, r]) => `<th scope="col"><span class="role ${r}">${l}</span></th>`).join("")}<th scope="col">Ma’nosi</th></tr></thead>
    <tbody>${rows.map((r) => `<tr>${cols.map(([k]) => `<td lang="en">${r[k] ? T(r[k]) : "<span class=\"none\">–</span>"}</td>`).join("")}<td>${T(r.uz)}</td></tr>`).join("")}</tbody></table></div></section>`;
}

function formation(f) {
  const uz = { Noun: ["Ot", "subject"], Verb: ["Fe’l", "verb"], Adjective: ["Sifat", "object"], Adverb: ["Ravish", "time"] };
  return `<section class="block"><h2>So‘z yasalishi</h2><p class="lead">Bir o‘zakdan turli so‘z turkumlari. Qalin yozilgani asosiy so‘z.</p>
    <div class="pane flush scroll"><table class="grid-table"><thead><tr>${f.head.map((h) => `<th scope="col"><span class="role ${uz[h][1]}">${uz[h][0]}</span></th>`).join("")}</tr></thead>
    <tbody>${f.rows.map((r) => `<tr>${r.map((c) => `<td>${c.map(([en, u, base]) => `<span class="fw"><span lang="en"${base ? ' class="base"' : ""}>${T(en)}</span> <small>${T(u)}</small></span>`).join("") || "<span class=\"none\">–</span>"}</td>`).join("")}</tr>`).join("")}</tbody></table></div></section>`;
}

/* ---------- list of collections ---------- */
export async function wordsHome() {
  const ix = await data("index");
  const total = ix.words.sets + ix.words.units + ix.words.vocab;
  return `
    <header class="head with-tools"><div><h1 tabindex="-1">Lug‘atlar</h1><p class="lead">So‘zni bosing: talaffuzi, misol gap va eslab qolish ilgagi ochiladi.</p></div><p class="badge"><i></i><b>${total}</b> ta so‘z</p></header>
    <section><div class="sec"><h2>Manzarali to‘plamlar</h2><small>${ix.words.sets} ta so‘z</small></div>
      <ul class="sets">${ix.lugat.map((s, i) => setCard(s, i < 4)).join("")}</ul></section>
    <section class="pane block"><div class="sec"><h2>600 asosiy so‘z</h2><small>30 ta unit, har birida 20 ta so‘z va bitta hikoya</small></div>
      <ol class="units">${ix.unitlar.map((u) => `<li><a class="unit" href="#/unit/${u.number}">${figure(u.cover)}<b>${u.number}</b><span>${T(u.story_uz)}</span></a></li>`).join("")}</ol></section>
    <section class="block"><div class="sec"><h2>Maktab mavzulari</h2><small>${ix.words.vocab} ta so‘z va ibora</small></div>
      <ul class="photos">${ix.vocab.map((v) => `<li><a class="photo-set pane" href="#/vocab/${v.unit}"><span class="trio">${v.covers.map((c) => figure(c)).join("")}</span><b>${T(v.title_uz)}</b><small>${v.count} ta so‘z va ibora</small></a></li>`).join("")}</ul></section>
    <section class="block"><div class="pair">${verbsDoor(ix)}${phrasesDoor(ix)}</div></section>`;
}

export const setCard = (s, eager) => `<li><a class="set" href="#/lugat/${s.id}">${figure(s.cover, "", { eager })}<span><b>${T(s.title_uz)}</b><small>${s.count} ta so‘z, ${s.level}</small></span></a></li>`;
export const verbsDoor = (ix) => `<a class="door-wide ink" href="#/verbs"><span class="forms" lang="en" aria-hidden="true"><span>s<mark>i</mark>ng</span><span>s<mark>a</mark>ng</span><span>s<mark>u</mark>ng</span></span><b>Noto‘g‘ri fe’llar</b><small>${ix.verbs.count} ta fe’l, o‘xshash o‘zgarishi bo‘yicha yoki A–Z tartibda</small></a>`;
export const phrasesDoor = (ix) => `<a class="door-wide pane" href="#/phrases"><span class="bubbles" lang="en" aria-hidden="true"><span>Where are you going?</span><span>Nowhere.</span></span><b>Kundalik savollar</b><small>${ix.phrases.count} ta savol, ijobiy va salbiy qisqa javobi bilan</small></a>`;

/* ---------- one collection ---------- */
const hidden = () => store.get("ew1-quiz") === "1";
const view = () => store.get("re-view", "cards");
const hideLabel = (on) => `${icon(on ? "eye" : "eye-off")}<span>${on ? "Tarjimani ko‘rsatish" : "Tarjimani yashirish"}</span>`;

/* A word without a good photograph is shown in a sentence instead, set as type. */
const typeTile = (w, i) => `<span class="tt t${i % 4}" aria-hidden="true"><small>${T(w.pos || "")}</small><span lang="en">${w.w.example_en ? starred(w.w.example_en) : `<b>${T(w.en)}</b>`}</span></span>`;

const card = (c, w, i) => `
  <li class="word" id="w-${esc(w.key)}">
    <a href="${c.base}/${c.wordPath}${esc(w.key)}" class="word-open">
      <span class="word-pic">${w.photo ? figure(w.photo.src, w.en, { eager: i < 6, w: w.photo.w, h: w.photo.h }) : typeTile(w, i)}</span>
      <span class="word-en" lang="en">${T(w.en)}</span>
      <span class="word-ipa">${w.ipa ? `<span class="ipa">${esc(w.ipa)}</span>` : T(w.pos || "")}</span>
      <span class="word-uz">${T(w.uz)}</span>
    </a>${sayBtn(w.en, w.au)}
  </li>`;

export function collectionHTML(c) {
  let i = 0;
  const n = c.groups.reduce((s, g) => s + g.words.length, 0);
  return `
    ${crumbs(["#/lugat", "Lug‘atlar"])}
    <header class="head"><h1 tabindex="-1">${T(c.title)}</h1><p class="lead">${c.en ? `<span lang="en">${T(c.en)}</span>. ` : ""}${T(c.lead)}</p></header>
    ${c.number ? unitStrip(c.number) : ""}
    <div class="bar">${segment("view", [["cards", "Suratlar", "layout-grid"], ["rows", "Jadval", "rows-3"]], view(), "Ko‘rinish")}
      <span class="count">${n} ta so‘z</span>
      <button class="chip" type="button" data-act="hide-uz" aria-pressed="${hidden()}">${hideLabel(hidden())}</button></div>
    <div class="words-wrap${hidden() ? " no-uz" : ""}" data-view="${view()}">
      ${c.groups.map((g) => `<section class="tight">${g.title ? `<div class="sec"><h2>${T(g.title)}${g.en ? ` <small lang="en">${T(g.en)}</small>` : ""}</h2>${g.hint ? `<small>${T(g.hint)}</small>` : ""}</div>` : ""}
        <ul class="words">${g.words.map((w) => card(c, w, i++)).join("")}</ul></section>`).join("")}
    </div>
    ${c.story ? `<a class="story-door ink" href="${c.story.href}">${figure(c.story.image)}<span><small>Endi shu so‘zlarni hikoyada o‘qing</small><b lang="en">${T(c.story.en)}</b><span>${T(c.story.uz)}</span></span>${icon("arrow-right")}</a>` : ""}
    ${c.extra || ""}
    ${pager(c.prev, c.next)}`;
}

const unitStrip = (n) => `<nav class="strip" aria-label="Unitlar">${Array.from({ length: 30 }, (_, i) => `<a href="#/unit/${i + 1}"${i + 1 === n ? ' aria-current="page"' : ""}>${i + 1}</a>`).join("")}</nav>`;

export function bindCollection(root) {
  $(".strip [aria-current]", root)?.scrollIntoView({ block: "nearest", inline: "center" });
  root.addEventListener("click", (e) => {
    const b = e.target.closest('[data-act="hide-uz"]');
    if (b) {
      const on = !hidden();
      store.set("ew1-quiz", on ? "1" : "0");
      b.setAttribute("aria-pressed", on);
      b.innerHTML = hideLabel(on);
      $(".words-wrap", root).classList.toggle("no-uz", on);
      $$(".peek", root).forEach((x) => x.classList.remove("peek"));
      return;
    }
    const seg = e.target.closest('[data-seg="view"]');
    if (seg) {
      store.set("re-view", seg.dataset.v);
      $$('[data-seg="view"]', root).forEach((x) => x.setAttribute("aria-pressed", x === seg));
      $(".words-wrap", root).dataset.view = seg.dataset.v;
      return;
    }
    // with translations hidden, the first tap on the covered line only uncovers it
    const uz = e.target.closest(".no-uz .word:not(.peek) .word-uz");
    if (uz) { e.preventDefault(); uz.closest(".word").classList.add("peek"); }
  });
}

/* ---------- one word ---------- */
export function wordHTML(c, key) {
  const all = c.groups.flatMap((g) => g.words);
  const i = all.findIndex((w) => w.key === key || w.id === key);
  if (i < 0) return null;
  const { w, ...s } = all[i];
  see(`${c.set}/${s.key}`);
  const link = (x, dir, label) => x
    ? `<a class="round" data-replace href="${c.base}/${c.wordPath}${esc(x.key)}" data-dir="${dir}" aria-label="${label}: ${esc(x.en)}">${icon(dir < 0 ? "arrow-left" : "arrow-right")}</a>`
    : `<span class="round off">${icon(dir < 0 ? "arrow-left" : "arrow-right")}</span>`;
  return `
    <div class="wd-pic${s.photo ? "" : " type"}">${s.photo ? `${figure(s.photo.big || s.photo.src, s.en, { eager: true, w: s.photo.w, h: s.photo.h, cls: "real" })}${credit(s.photo)}` : `<span lang="en" aria-hidden="true" style="--n:${Math.max(5, ...s.en.split(" ").map((x) => x.length))}">${T(s.en)}</span>`}</div>
    <div class="wd-body">
      <div class="wd-top"><h2 lang="en" tabindex="-1">${T(s.en)}</h2>${sayBtn(s.en, s.au, "big")}</div>
      <p class="wd-ipa">${s.ipa ? `<span class="ipa">${esc(s.ipa)}</span>` : ""}<span>${T(s.pos || "")}</span></p>
      <p class="wd-uz">${T(s.uz)}</p>
      ${w.hook_uz ? `<p class="hook">${icon(HOOK_ICON[w.hook_type] || "brain")}<span><b>${T(w.hook_label_uz)}</b> ${T(w.hook_uz)}</span></p>` : ""}
      ${w.example_en ? `<div class="wd-ex"><p lang="en">${starred(w.example_en)}</p><p>${T(w.example_uz)}</p>${sayBtn(w.example_en.replace(/\*/g, ""))}</div>` : ""}
      ${w.definition_en ? `<p class="wd-def"><b>Inglizcha izoh</b> <span lang="en">${T(w.definition_en)}</span></p>` : ""}
      <div class="wd-nav">${link(all[i - 1], -1, "Oldingi so‘z")}<span>${i + 1} / ${all.length}</span>${link(all[i + 1], 1, "Keyingi so‘z")}</div>
    </div>`;
}
