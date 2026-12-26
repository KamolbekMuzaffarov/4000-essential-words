/* Irregular verbs (groups, A–Z, hide-and-recall, practice cards) and the 50 everyday questions. */
import { $, $$, T, bracketed, credit, crumbs, data, esc, figure, icon, pager, sayBtn, store } from "./lib.js";

const plain = (s) => String(s).replace(/[[\]]/g, "");
const flag = (k) => store.get(k) === "1";
const done = () => { try { return new Set(JSON.parse(store.get("ew1-verbs-done") || "[]")); } catch { return new Set(); } };

let V;
const groups = () => V.stages.flatMap((s) => s.groups);

const row = (v, g) => `
  <tr><th scope="row"><span lang="en">${T(v.v1)}</span><small>${T(v.uz)}</small>${v.note ? `<small>${T(v.note)}</small>` : ""}${g ? `<a href="#/verbs/${g.id}">${T(g.name)}</a>` : ""}</th>
    ${flag("ew1-verbs-test") ? `<td colspan="2"><button type="button" class="recall" data-act="recall" data-forms="${esc(JSON.stringify([v.v2, v.v3]))}">${icon("eye")}Eslang, keyin bosing</button></td>` : `<td lang="en">${bracketed(v.v2)}</td><td lang="en">${bracketed(v.v3)}</td>`}
    <td class="end">${sayBtn(v.tts || [v.v1, plain(v.v2), plain(v.v3)].join(". "), v.au)}</td></tr>`;

const table = (rows) => `<table class="verb-table"><thead><tr><th scope="col">1-shakl</th><th scope="col">2-shakl</th><th scope="col">3-shakl</th><th><span class="sr">Tinglash</span></th></tr></thead><tbody>${rows}</tbody></table>`;

function listHTML() {
  const d = done();
  if (flag("ew1-verbs-az")) {
    const all = groups().flatMap((g) => g.verbs.map((v) => [v, g])).sort((a, b) => a[0].v1.localeCompare(b[0].v1, "en"));
    return `<div class="pane">${table(all.map(([v, g]) => row(v, g)).join(""))}</div>`;
  }
  return V.stages.map((s, i) => `
    <section class="block"><h2>${i + 1}. ${T(s.title)}</h2><p class="lead">${T(s.lead)}</p>
      <div class="vgroups">${s.groups.map((g) => `
        <article class="pane vgroup" id="g-${g.id}"><h3 tabindex="-1" lang="en">${T(g.name)}</h3><p>${bracketed(g.rule)}</p>${table(g.verbs.map((v) => row(v)).join(""))}
          <footer><button class="chip" type="button" data-act="practice" data-g="${g.id}">${icon("play")}Mashq</button>
          <button class="chip" type="button" data-act="done" data-g="${g.id}" aria-pressed="${d.has(g.id)}">${icon("check")}Yodladim</button></footer></article>`).join("")}</div></section>`).join("");
}

function planHTML() {
  const G = Object.fromEntries(groups().map((g) => [g.id, g]));
  const by = Object.fromEntries(V.plan.map((p) => [p.day, p.new]));
  const links = (ids) => ids.map((id) => `<a href="#/verbs/${id}" lang="en">${T(G[id].name)}</a>`).join("");
  return `<details class="pane plan"><summary>${icon("list")}7 kunlik reja</summary><p>Har kuni yangi guruh o‘rganing, oldingilarini esa ertasiga va 3 kundan keyin yana ko‘ring.</p>
    <div class="scroll"><table class="grid-table"><thead><tr><th scope="col">Kun</th><th scope="col">Yangi</th><th scope="col">Takrorlash</th></tr></thead><tbody>${V.plan.map((p) => `<tr><th scope="row">${p.day}</th><td class="links">${p.new.length ? links(p.new) : "Hammasi aralash"}</td><td class="links">${links([1, 3, 6].map((n) => p.day - n).filter((x) => x > 0).flatMap((x) => by[x]))}</td></tr>`).join("")}</tbody></table></div></details>`;
}

const toolsHTML = () => {
  const az = flag("ew1-verbs-az"), test = flag("ew1-verbs-test");
  return `<button class="chip" type="button" data-act="az" aria-pressed="${az}">${icon(az ? "layout-grid" : "arrow-down-a-z")}${az ? "Guruhlar bo‘yicha" : "A–Z tartibda"}</button>
    <button class="chip" type="button" data-act="test" aria-pressed="${test}">${icon(test ? "eye" : "eye-off")}${test ? "Shakllarni ko‘rsatish" : "Shakllarni yashirish"}</button>
    <button class="chip" type="button" data-act="practice" data-g="mix">${icon("shuffle")}Aralash mashq</button>`;
};

export async function verbsPage(group) {
  V = await data("verbs");
  if (group) store.set("ew1-verbs-az", "0");
  return `${crumbs(["#/lugat", "Lug‘atlar"])}
    <header class="head"><h1 tabindex="-1">Noto‘g‘ri fe’llar</h1><p class="lead">Bir xil o‘zgaradigan fe’llar bitta guruhda. O‘zgargan harflar belgilangan: naqshni ko‘rsangiz, butun guruh esda qoladi.</p>
      <div class="tools" id="vtools">${toolsHTML()}</div></header>
    ${planHTML()}<div id="vlist">${listHTML()}</div>${pager(["#/phrases", "Kundalik savollar"], ["#/mavzu", "Mavzular"])}`;
}

export function bindVerbs(root, group) {
  const redraw = () => { $("#vtools", root).innerHTML = toolsHTML(); $("#vlist", root).innerHTML = listHTML(); };
  if (group) { const el = $(`#g-${CSS.escape(group)}`, root); el?.scrollIntoView({ block: "start" }); $("h3", el || root)?.focus({ preventScroll: true }); }
  root.addEventListener("click", (e) => {
    const b = e.target.closest("[data-act]");
    if (!b) return;
    const { act, g } = b.dataset;
    if (act === "az" || act === "test") { const k = `ew1-verbs-${act}`; store.set(k, flag(k) ? "0" : "1"); redraw(); $(`[data-act="${act}"]`, root).focus(); }
    if (act === "recall") { const [a, c] = JSON.parse(b.dataset.forms); b.closest("td").outerHTML = `<td lang="en">${bracketed(a)}</td><td lang="en">${bracketed(c)}</td>`; }
    if (act === "done") { const d = done(); d.has(g) ? d.delete(g) : d.add(g); store.set("ew1-verbs-done", JSON.stringify([...d])); b.setAttribute("aria-pressed", d.has(g)); }
    if (act === "practice") practice(g);
  });
}

function practice(g) {
  const pick = g === "mix" ? groups().flatMap((x) => x.verbs) : groups().find((x) => x.id === g).verbs;
  const queue = [...pick].map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map((x) => x[1]).slice(0, 20);
  const total = queue.length;
  const dlg = $("#sheet");
  let open = false;
  const draw = () => {
    const v = queue[0];
    dlg.innerHTML = `<div class="sheet-in practice"><button class="round close" type="button" data-close aria-label="Yopish">${icon("x")}</button>
      <div class="meter" role="img" aria-label="${total - queue.length} / ${total}"><span style="width:${((total - queue.length) / total) * 100}%"></span></div>
      ${v ? `<p class="pv" lang="en">${T(v.v1)}</p><p>${T(v.uz)}</p>
        <p class="pf" lang="en" aria-live="polite">${open ? `${bracketed(v.v2)} <i>–</i> ${bracketed(v.v3)}` : "? <i>–</i> ?"}</p>
        <div class="row">${open ? `<button class="btn quiet" type="button" data-p="again">${icon("rotate-ccw")}Yana bir bor</button><button class="btn" type="button" data-p="ok">${icon("check")}Bildim</button>` : `<button class="btn" type="button" data-p="show">${icon("eye")}Ko‘rsatish</button>`}</div>`
        : `<p class="pv">Tayyor</p><p>${total} ta fe’lni aytib chiqdingiz.</p><div class="row"><button class="btn" type="button" data-close>Yopish</button></div>`}</div>`;
    $("[data-p], .row [data-close]", dlg)?.focus();
  };
  dlg.onclick = (e) => {
    const p = e.target.closest("[data-p]")?.dataset.p;
    if (!p) return;
    if (p === "show") open = true;
    if (p === "again") { queue.splice(Math.min(3, queue.length - 1), 0, queue.shift()); open = false; }
    if (p === "ok") { queue.shift(); open = false; }
    draw();
  };
  draw();
  dlg.showModal();
}

/* ---------- everyday questions ---------- */
export async function phrasesPage() {
  const P = await data("phrases");
  const hide = flag("ew1-phrases-hide");
  const ans = (cls, sign, en, uz) => `<li class="${cls}"><i aria-hidden="true">${sign}</i><span><span lang="en">${T(en)}</span><small>${T(uz)}</small></span>${sayBtn(en)}</li>`;
  return `${crumbs(["#/lugat", "Lug‘atlar"])}
    <header class="head with-tools"><div><h1 tabindex="-1">Kundalik savollar</h1><p class="lead">Hayotda eng ko‘p beriladigan ${P.length} ta savol. Har biriga ikki xil qisqa javob: ijobiy va salbiy.</p></div>
      <button class="chip" type="button" data-act="hide-ans" aria-pressed="${hide}">${icon(hide ? "eye" : "eye-off")}<span>${hide ? "Javoblarni ko‘rsatish" : "Javoblarni yashirish"}</span></button></header>
    <p class="hook wide">${icon("brain")}<span><b>Esda tuting</b> <span lang="en">nothing, nobody, nowhere, never</span> so‘zlarining o‘zi inkor. Ular bilan <span lang="en">not</span> ishlatilmaydi: <span lang="en">I saw nothing</span> yoki <span lang="en">I didn’t see anything</span>.</span></p>
    <ol class="phrases${hide ? " no-ans" : ""}">${P.map((p, i) => `
      <li class="phrase pane" id="p-${p.n}"><div class="ph-pic">${figure(p.img.src, "", { eager: i < 2, w: p.img.w, h: p.img.h })}${credit(p.img)}</div>
        <div><div class="ph-q"><h2 lang="en" tabindex="-1">${T(p.q)}</h2>${sayBtn(p.q)}</div><p>${T(p.uz)}</p>
        <ul>${ans("yes", "+", p.yes, p.yesUz)}${ans("no", "−", p.no, p.noUz)}</ul>
        <button class="recall" type="button" data-act="show-ans">${icon("eye")}Javobni o‘ylang, keyin bosing</button></div></li>`).join("")}</ol>
    ${pager(["#/lugat", "Lug‘atlar"], ["#/verbs", "Noto‘g‘ri fe’llar"])}`;
}

export function bindPhrases(root, n) {
  if (n) { const el = $(`#p-${CSS.escape(n)}`, root); el?.scrollIntoView({ block: "center" }); el && $("h2", el).focus({ preventScroll: true }); }
  root.addEventListener("click", (e) => {
    const b = e.target.closest("[data-act]");
    if (b?.dataset.act === "show-ans") b.closest(".phrase").classList.add("peek");
    if (b?.dataset.act === "hide-ans") {
      const on = !flag("ew1-phrases-hide");
      store.set("ew1-phrases-hide", on ? "1" : "0");
      b.setAttribute("aria-pressed", on);
      b.innerHTML = `${icon(on ? "eye" : "eye-off")}<span>${on ? "Javoblarni ko‘rsatish" : "Javoblarni yashirish"}</span>`;
      $(".phrases", root).classList.toggle("no-ans", on);
      $$(".peek", root).forEach((x) => x.classList.remove("peek"));
    }
  });
}
