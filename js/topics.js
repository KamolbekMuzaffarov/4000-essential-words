/* Mavzular: grammar topics with a diagram, coloured patterns, typical mistakes, exercises and a drawing task. */
import { $, T, crumbs, data, esc, icon, norm, pager, sayBtn } from "./lib.js";
import { Ink } from "./ink.js";
import { change, list } from "./marks.js";
import { scheme } from "./schemes.js";

export const ROLES = { subject: "Ega", auxiliary: "Yordamchi fe’l", verb: "Asosiy fe’l", object: "To‘ldiruvchi", time: "Vaqt", negative: "Inkor", question: "So‘roq" };

export async function topicsHome() {
  const { mavzu } = await data("index");
  const order = [...new Set(mavzu.map((m) => m.group))];
  return `<header class="head with-tools"><div><h1 tabindex="-1">Mavzular</h1><p class="lead">Har mavzuda bitta sxema va bitta bosh fikr. Rang butun saytda bir xil ma’noni bildiradi.</p></div><p class="badge"><i></i><b>${mavzu.length}</b> ta mavzu</p></header>
    <p class="legend">${Object.entries(ROLES).map(([k, v]) => `<span class="role ${k}">${v}</span>`).join("")}</p>
    ${order.map((g) => { const ms = mavzu.filter((m) => m.group === g); return `<section class="block"><div class="sec"><h2>${T(ms[0].group_uz)}</h2><small>${ms.length} ta mavzu</small></div><ul class="topics">${ms.map((m) => `
      <li><a class="topic pane" href="#/mavzu/${m.id}">${scheme(m.id)}<span><b lang="en">${T(m.title_en)}</b><small>${T(m.title_uz)}</small></span><i class="lvl">${m.level}</i></a></li>`).join("")}</ul></section>`; }).join("")}`;
}

const blocks = (bs) => `<p class="train" lang="en">${bs.map((b) => `<span class="role ${b.role}">${T(b.text)}</span>`).join("")}</p>`;

const gap = (s) => T(s).replace(/_{2,}/g, '<span class="gap" aria-label="bo‘sh joy"></span>');

export function exercise(x, i) {
  const say = `<p class="ex-say" role="status"></p>`;
  const head = { choose: "To‘g‘risini tanlang", fill: "Bo‘sh joyni to‘ldiring", fix: "Xatoni tuzating", order: "So‘zlarni tartiblang" }[x.type || "choose"];
  let body = "";
  if (!x.type || x.type === "choose") body = `<p class="ex-q" lang="en">${gap(x.prompt)}</p><div class="opts" lang="en">${x.options.map((o, k) => `<button type="button" data-opt="${k}">${T(o)}</button>`).join("")}</div>`;
  if (x.type === "fill") body = `<p class="ex-q" lang="en">${gap(x.prompt)}</p><form class="answer"><input lang="en" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Javobingiz" placeholder="Javobingiz"><button class="btn" type="submit">Tekshirish</button></form>`;
  if (x.type === "fix") body = `<p class="ex-q wrong" lang="en">${T(x.prompt)}</p><form class="answer"><input lang="en" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="To‘g‘ri gap" value="${esc(x.prompt)}"><button class="btn" type="submit">Tekshirish</button></form>`;
  if (x.type === "order") body = `<p class="built" lang="en" aria-live="polite"></p><div class="tokens" lang="en">${x.tokens.map((t, k) => `<button type="button" data-tok="${k}">${T(t)}</button>`).join("")}</div>`;
  return `<li class="ex" data-ex="${i}"><small>${head}</small>${body}${say}<button class="link" type="button" data-show hidden>Javobni ko‘rsatish</button></li>`;
}

const tidy = (s) => norm(s).replace(/[.,!?;:"“”]/g, " ").replace(/\s+/g, " ").trim();

export function bindExercises(root, items) {
  root.addEventListener("submit", (e) => {
    e.preventDefault();
    const li = e.target.closest("[data-ex]");
    const x = items[li.dataset.ex];
    const v = $("input", li).value;
    if (!tidy(v)) return;
    verdict(li, x, x.answers.some((a) => tidy(a) === tidy(v)));
  });
  root.addEventListener("click", (e) => {
    const li = e.target.closest("[data-ex]");
    if (!li) return;
    const x = items[li.dataset.ex];
    const opt = e.target.closest("[data-opt]"), tok = e.target.closest("[data-tok]");
    if (opt) {
      const ok = +opt.dataset.opt === x.answer;
      opt.classList.add(ok ? "ok" : "bad");
      if (ok) li.querySelectorAll("[data-opt]").forEach((b) => { b.disabled = true; }); else opt.disabled = true;
      verdict(li, x, ok);
    }
    if (tok && !li.classList.contains("is-ok")) {
      const out = $(".built", li), pool = $(".tokens", li);
      if (tok.parentNode === out) { const next = [...pool.children].find((b) => +b.dataset.tok > +tok.dataset.tok); pool.insertBefore(tok, next || null); } else out.append(tok);
      tok.focus();
      if (!pool.children.length) verdict(li, x, x.answers.some((a) => tidy(a) === tidy([...out.children].map((b) => b.textContent).join(" "))));
      else clear(li);
    }
    if (e.target.closest("[data-show]")) {
      $(".ex-say", li).innerHTML = `<b lang="en">${T(x.answers ? x.answers[0] : x.options[x.answer])}</b> ${T(x.why_uz)}`;
      li.classList.remove("is-bad");
      e.target.closest("[data-show]").hidden = true;
    }
  });
}

function clear(li) { li.classList.remove("is-bad"); $(".ex-say", li).textContent = ""; }

function verdict(li, x, ok) {
  li.classList.toggle("is-ok", ok);
  li.classList.toggle("is-bad", !ok);
  $(".ex-say", li).innerHTML = ok ? `${icon("check")}<span><b>To‘g‘ri.</b> ${T(x.why_uz)}</span>` : `<span><b>Hali emas.</b> Yana bir urinib ko‘ring.</span>`;
  $("[data-show]", li).hidden = ok;
}

const MEM = { rasm: ["image", "Ko‘z oldingizga keltiring"], harakat: ["hand", "Qo‘lingiz bilan ko‘rsating"], tovush: ["volume-2", "Ovoz chiqarib ayting"] };

export async function topicPage(id) {
  const [m, ix] = await Promise.all([data(`mavzu/${id}`), data("index")]);
  const i = ix.mavzu.findIndex((x) => x.id === id);
  const near = (x, back) => x ? [`#/mavzu/${x.id}`, x.title_en] : back;
  const mem = MEM[m.memory.type] || MEM.rasm;
  return { m, html: `${crumbs(["#/mavzu", "Mavzular"], ["#/mavzu", m.group_uz])}
    <article class="lesson">
      <header class="head"><h1 tabindex="-1" lang="en">${T(m.title_en)}</h1><p class="lead">${T(m.title_uz)}. Daraja: ${m.level}.</p></header>
      <figure class="scheme pane">${scheme(m.id, m.title_uz)}<figcaption><small>Bosh fikr</small>${T(m.big_idea_uz)}</figcaption></figure>
      <section class="block"><h2>Qolip</h2><dl class="formulas pane">${m.formulas.map((f) => `<div><dt>${T(f.label_uz)}</dt><dd>${blocks(f.blocks)}${sayBtn(f.blocks.map((b) => b.text).join(" "))}</dd></div>`).join("")}</dl></section>
      ${m.sections.map((s) => `<section class="block"><h2>${T(s.heading_uz)}</h2>${s.items.map((t) => t.type === "example" ? `<div class="example"><p lang="en">${T(t.en)}</p><p>${T(t.uz)}</p>${sayBtn(t.en)}</div>` : `<p class="text">${T(t.uz)}</p>`).join("")}</section>`).join("")}
      <section class="block"><h2>Ko‘p uchraydigan xatolar</h2><ul class="mistakes">${m.mistakes.map((x) => `<li><p class="no" lang="en">${icon("x")}<s>${T(x.wrong)}</s></p><p class="yes" lang="en">${icon("check")}${T(x.right)}</p><p>${T(x.why_uz)}</p></li>`).join("")}</ul></section>
      <p class="hook wide">${icon(mem[0])}<span><b>${mem[1]}</b> ${T(m.memory.uz)}</span></p>
      <section class="block"><h2>Mashqlar</h2><ol class="exs">${m.exercises.map(exercise).join("")}</ol></section>
      <section class="block"><h2>O‘zingiz chizing</h2><p class="lead">${T(m.draw_uz)}</p>
        <div class="pad" id="pad"></div>
        <div class="tools pad-tools"><span class="swatches" role="group" aria-label="Qalam rangi">${[1, 2, 3, 4].map((c) => `<button type="button" class="sw pen-${c}" data-pen="${c}" aria-pressed="${c === 1}" aria-label="${["Qora", "Ko‘k", "Qizil", "Yashil"][c - 1]} qalam"></button>`).join("")}</span>
          <button class="chip" type="button" data-act="pad-undo">${icon("undo-2")}Ortga</button><button class="chip" type="button" data-act="pad-clear">${icon("eraser")}Tozalash</button></div></section>
    </article>${pager(near(ix.mavzu[i - 1], ["#/mavzu", "Mavzular"]), near(ix.mavzu[i + 1], ["#/kitob", "Kitoblar"]))}` };
}

export function bindTopic(root, m) {
  bindExercises($(".exs", root), m.exercises);
  const page = `mavzu-${m.id}`;
  const pad = $("#pad", root);
  const ink = new Ink(pad, page, { anchorAt: () => "pad", anchorBox: () => ({ x: 0, y: 0, u: pad.clientWidth / 40 }) });
  ink.on = true;
  root.addEventListener("click", (e) => {
    const b = e.target.closest("[data-pen], [data-act]");
    if (!b) return;
    if (b.dataset.pen) { ink.color = b.dataset.pen; root.querySelectorAll("[data-pen]").forEach((x) => x.setAttribute("aria-pressed", x === b)); }
    const all = list(page).sort((x, y) => x.t - y.t);
    if (b.dataset.act === "pad-undo" && all.length) { change(page, [], [all[all.length - 1].id]); ink.draw(); }
    if (b.dataset.act === "pad-clear") { change(page, [], all.map((x) => x.id)); ink.draw(); }
  });
  return () => ink.destroy();
}
