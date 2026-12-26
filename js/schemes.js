/* One diagram per grammar topic, drawn as inline SVG so it follows the page's colours in light and dark.
   Canvas is 640 x 340; text never goes below 19 units, which stays readable on a phone. */
import { esc } from "./lib.js";

const W = 640;
const size = (s, f) => [...String(s)].reduce((n, c) => n + (/[iljtfrI.,'’!| ]/.test(c) ? .3 : /[mwMW]/.test(c) ? .86 : /[A-Z]/.test(c) ? .68 : .56), 0) * f;

/* text; c: k (ink) m (muted) or a grammar role */
const t = (x, y, s, { c = "k", f = 22, a = "middle", b = 600 } = {}) => `<text x="${x}" y="${y}" class="f-${c}" font-size="${f}" text-anchor="${a}" font-weight="${b}">${esc(s)}</text>`;
const m = (x, y, s, o) => t(x, y, s, { c: "m", f: 20, b: 500, ...o });

/* pill with a word in it, centred on x */
function pill(x, y, s, r = "subject", { f = 24, h = 48, w = size(s, f) + 34 } = {}) {
  w = Math.max(w, h);
  return `<g class="p p-${r}"><rect x="${x - w / 2}" y="${y}" width="${w}" height="${h}" rx="${h / 2}"/><text x="${x}" y="${y + h / 2 + f * .35}" font-size="${f}" text-anchor="middle" font-weight="600">${esc(s)}</text></g>`;
}
/* a sentence as a centred row of pills: [[text, role], …] */
function row(y, parts, { x = W / 2, f = 24, h = 48, gap = 8 } = {}) {
  const ws = parts.map(([s]) => Math.max(h, size(s, f) + 34));
  let at = x - (ws.reduce((a, b) => a + b, 0) + gap * (parts.length - 1)) / 2;
  return parts.map(([s, r], i) => { const p = pill(at + ws[i] / 2, y, s, r, { f, h, w: ws[i] }); at += ws[i] + gap; return p; }).join("");
}
const line = (x1, y1, x2, y2, c = "") => `<path class="ln ${c}" d="M${x1} ${y1}L${x2} ${y2}"/>`;
const arrow = (x1, y1, x2, y2, c = "") => { const g = Math.atan2(y2 - y1, x2 - x1), p = (d) => `${(x2 - 11 * Math.cos(g + d)).toFixed(1)} ${(y2 - 11 * Math.sin(g + d)).toFixed(1)}`; return `<path class="ln ink ${c}" d="M${x1} ${y1}L${x2} ${y2}"/><path class="ln ink" d="M${p(.55)}L${x2} ${y2}L${p(-.55)}"/>`; };
const curve = (x1, x2, y, h, c = "dash") => `<path class="ln ink ${c}" d="M${x1} ${y}Q${(x1 + x2) / 2} ${y - h} ${x2} ${y}"/>`;
const box = (x, y, w, h, c = "soft", r = 18) => `<rect class="b-${c}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;
const hatch = (x, y, w, h, r = Math.min(w, h) / 2) => `<rect class="b-hatch" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="url(#hatch)"/>`;
const dot = (x, y, r = 10, c = "ink") => `<circle class="d-${c}" cx="${x}" cy="${y}" r="${r}"/>`;
const ring = (x, y) => `<circle class="d-ink" cx="${x}" cy="${y}" r="15"/><circle class="d-paper" cx="${x}" cy="${y}" r="9"/><circle class="d-ink" cx="${x}" cy="${y}" r="4"/>`;

/* past – now – future */
const axis = (y, now = 320) => `${line(40, y, 600, y)}${line(now, y - 58, now, y + 14, "dash")}${m(now, y + 42, "hozir", { c: "k", b: 600 })}${m(40, y + 42, "o‘tmish", { a: "start" })}${m(600, y + 42, "kelajak", { a: "end" })}`;

const S = {
  "to-be": () => `${row(52, [["I", "subject"], ["am", "auxiliary"], ["a student", "object"]], { f: 34, h: 66, gap: 12 })}
    ${[["I", "am"], ["he, she, it", "is"], ["you, we, they", "are"]].map(([a, b], i) => `${box(40 + i * 192, 178, 176, 118)}${m(128 + i * 192, 218, a)}${t(128 + i * 192, 266, b, { c: "auxiliary", f: 34 })}`).join("")}`,
  "present-simple": () => `${["Du", "Se", "Ch", "Pa", "Ju", "Sh", "Ya"].map((d, i) => `${hatch(68 + i * 74, 44, 44, 110)}${dot(90 + i * 74, 66, 9)}${m(90 + i * 74, 186, d)}`).join("")}${line(90, 66, 534, 66, "dash")}
    ${row(222, [["She", "subject"], ["drinks", "verb"], ["tea", "object"], ["every day", "time"]])}${m(320, 312, "har kuni bir xil: odat yoki haqiqat")}`,
  "present-continuous": () => `${hatch(190, 88, 260, 44)}${ring(320, 110)}${axis(170)}${m(178, 118, "boshlandi", { a: "end" })}${m(462, 118, "hali tugamadi", { a: "start" })}
    ${row(250, [["I", "subject"], ["am", "auxiliary"], ["reading", "verb"], ["now", "time"]])}`,
  "past-simple": () => `${box(120, 88, 90, 44, "ink", 22)}${axis(170)}${t(165, 118, "ish", { c: "paper", f: 20 })}${m(165, 66, "kecha", { c: "time", b: 600 })}${m(334, 118, "bo‘ldi va tugadi", { a: "start" })}${line(222, 110, 306, 110, "dash")}
    ${row(250, [["I", "subject"], ["played", "verb"], ["football", "object"], ["yesterday", "time"]])}`,
  "past-continuous": () => `${hatch(90, 110, 460, 46)}${t(100, 92, "I was cooking", { a: "start", c: "verb" })}${m(540, 92, "uzun ish, fon", { a: "end" })}${arrow(320, 196, 320, 164)}${ring(320, 133)}
    ${pill(320, 202, "the phone rang", "subject")}${m(320, 284, "qisqa voqea uzun ishning ustiga tushdi")}`,
  "present-perfect": () => `${axis(170)}${dot(150, 170, 13)}${m(40, 60, "qachon? aytilmaydi", { a: "start" })}${line(150, 74, 150, 148, "dash")}${curve(166, 308, 166, 96, "")}${arrow(300, 152, 310, 162)}${pill(456, 96, "kalit yo‘q", "negative", { f: 21, h: 44 })}${m(456, 82, "natija hozir", { f: 19 })}
    ${row(250, [["I", "subject"], ["have", "auxiliary"], ["lost", "verb"], ["my key", "object"]])}`,
  "future-forms": () => `${[["going to", 0], ["will", 1]].map(([s, k]) => { const x = 40 + k * 288, now = k ? x + 60 : x + 128, from = k ? now : x + 40; return `${box(x, 30, 272, 282)}${t(x + 24, 76, s, { a: "start", f: 30, c: "auxiliary" })}${line(x + 24, 180, x + 248, 180)}${line(now, 142, now, 192, "dash")}${m(now, 214, "hozir", { f: 19 })}${ring(from, 180)}${curve(from + 12, x + 222, 170, 88)}${dot(x + 226, 180, 9)}${m(x + 24, 254, k ? "qaror hozir tug‘ildi" : "qaror oldin chiqqan", { a: "start", c: "k" })}${m(x + 24, 286, k ? "I’ll help you!" : "I’m going to move.", { a: "start" })}`; }).join("")}`,
  "future-continuous": () => `${axis(170, 180)}${hatch(330, 88, 220, 44)}${ring(440, 110)}${line(440, 126, 440, 184, "dash")}${m(440, 62, "ertaga soat 10:00", { c: "time", b: 600 })}
    ${row(250, [["I", "subject"], ["will be", "auxiliary"], ["flying", "verb"], ["at ten", "time"]])}`,
  modals: () => `${[["can", "qila olaman", 70, 0], ["should", "yaxshisi shunday", 122, 0], ["must", "shart", 178, 1], ["mustn’t", "taqiq", 178, 2]].map(([s, u, h, k], i) => { const x = 88 + i * 155; return `${k === 1 ? box(x - 34, 212 - h, 68, h, "ink", 26) : hatch(x - 34, 212 - h, 68, h, 26)}${k === 2 ? line(x - 22, 200, x + 22, 46, "neg") : ""}${t(x, 256, s, { f: 27, c: k === 2 ? "negative" : "auxiliary" })}${m(x, 288, u, { f: 19 })}`; }).join("")}`,
  "there-is": () => `${row(48, [["Tomda", "time"], ["mushuk", "object"], ["bor", "verb"]], { gap: 40 })}${row(208, [["There is", "verb"], ["a cat", "object"], ["on the roof", "time"]], { gap: 28 })}
    ${line(188, 102, 460, 202, "dash")}${line(323, 102, 308, 202, "dash")}${line(450, 102, 170, 202, "dash")}${m(320, 300, "“bor” o‘zbekchada oxirida, inglizchada boshida")}`,
  "question-words": () => `${[["who", "kim"], ["what", "nima"], ["where", "qayerda"], ["when", "qachon"], ["why", "nega"], ["how", "qanday"]].map(([a, b], i) => { const x = 40 + (i % 6) * 95; return `${box(x, 36, 85, 118, "soft", 20)}${t(x + 42, 88, a, { c: "question", f: 23 })}${m(x + 42, 126, b, { f: 19 })}`; }).join("")}
    ${row(200, [["Where", "question"], ["do", "auxiliary"], ["you", "subject"], ["live?", "verb"]], { f: 27, h: 54 })}${m(320, 300, "so‘roq so‘zi, yordamchi, ega, fe’l")}`,
  pronouns: () => `${[["I", "men", "I run."], ["me", "meni", "Help me!"], ["my", "mening", "my bag"], ["mine", "meniki", "It’s mine."], ["myself", "o‘zim", "I did it myself."]].map(([a, b, c], i) => { const x = 36 + i * 115; return `${box(x, 56, 107, 164, i ? "soft" : "ink", 22)}${t(x + 53, 122, a, { f: i === 4 ? 26 : 32, c: i ? "k" : "paper" })}${m(x + 53, 158, b, i ? {} : { c: "paper" })}${line(x + 22, 178, x + 85, 178, "dash")}${m(x + 53, 204, `${i + 1}`, { f: 19, ...(i ? {} : { c: "paper" }) })}`; }).join("")}${row(250, [["I", "subject"], ["did", "verb"], ["my", "object"], ["homework", "object"], ["myself", "object"]], { f: 21, h: 44 })}`,
  nouns: () => `${box(40, 36, 272, 270)}${box(328, 36, 272, 270)}${[0, 1, 2].map((i) => `${dot(104 + i * 72, 120, 27)}${t(104 + i * 72, 128, i + 1, { c: "paper", f: 22 })}`).join("")}${hatch(360, 88, 208, 64, 26)}
    ${t(176, 212, "how many?", { f: 27, c: "question" })}${t(464, 212, "how much?", { f: 27, c: "question" })}${m(176, 246, "sanaladi")}${m(464, 246, "sanalmaydi")}${m(176, 278, "three eggs", { c: "k" })}${m(464, 278, "some rice", { c: "k" })}`,
  articles: () => `${[["a dog", "qandaydir bitta"], ["the dog", "o‘sha, bilamiz"], ["dogs", "hammasi"]].map(([a, b], k) => { const x = 40 + k * 192; return `${box(x, 36, 176, 270)}${Array.from({ length: 9 }, (_, i) => { const cx = x + 48 + (i % 3) * 40, cy = 78 + Math.floor(i / 3) * 40, on = k === 2 || i === 4; return `${dot(cx, cy, 11, on && k ? "ink" : "pale")}${i === 4 && !k ? `<circle class="ln ink dash" cx="${cx}" cy="${cy}" r="18"/>` : ""}${i === 4 && k === 1 ? `<circle class="ln ink" cx="${cx}" cy="${cy}" r="18"/>` : ""}`; }).join("")}${t(x + 88, 246, a, { f: 27 })}${m(x + 88, 280, b, { f: 19 })}`; }).join("")}`,
  "this-that": () => `${m(290, 42, "yaqin", { c: "k" })}${m(490, 42, "uzoq", { c: "k" })}${m(40, 118, "bitta", { a: "start", c: "k" })}${m(40, 244, "ko‘p", { a: "start", c: "k" })}
    ${[["this", 1, 0, 0], ["that", 1, 1, 0], ["these", 3, 0, 1], ["those", 3, 1, 1]].map(([s, n, far, r]) => { const x = 196 + far * 206, y = 60 + r * 126; return `${box(x, y, 194, 114, "soft", 22)}${Array.from({ length: n }, (_, i) => dot(x + 97 + (i - (n - 1) / 2) * (far ? 22 : 46), y + 38, far ? 7 : 17, far ? "mid" : "ink")).join("")}${t(x + 97, y + 94, s, { f: 28 })}`; }).join("")}`,
  "some-any": () => `${[["some", "bir oz", "I have some.", 62], ["any", "umuman bormi?", "Is there any?", -1], ["no", "hech qancha", "I have no milk.", 0]].map(([a, b, c, h], k) => { const x = 40 + k * 192; return `${box(x, 30, 176, 280)}<rect class="ln ink${h < 0 ? " dash" : ""}" x="${x + 58}" y="54" width="60" height="96" rx="20"/>${h > 0 ? hatch(x + 63, 145 - h, 50, h, 16) : ""}${h < 0 ? t(x + 88, 112, "?", { f: 32, c: "question" }) : ""}${t(x + 88, 202, a, { f: 30, c: k === 2 ? "negative" : "k" })}${m(x + 88, 234, b, { f: 19 })}${m(x + 88, 284, c, { c: "k", f: 20 })}`; }).join("")}`,
  "too-enough": () => `${[["not enough", "yetmadi", 60], ["enough", "yetdi", 116], ["too much", "oshib ketdi", 170]].map(([a, b, h], k) => { const x = 128 + k * 192; return `${k === 1 ? box(x - 40, 222 - h, 80, h, "ink", 28) : hatch(x - 40, 222 - h, 80, h, 28)}${t(x, 268, a, { f: 25, c: k === 2 ? "negative" : "k" })}${m(x, 300, b)}`; }).join("")}${line(50, 106, 590, 106, "ink dash")}${m(50, 94, "chiziq", { a: "start", f: 19 })}`,
  "as-as": () => `${box(40, 36, 272, 270)}${box(328, 36, 272, 270)}${box(98, 74, 60, 124, "ink", 24)}${hatch(194, 74, 60, 124, 24)}${line(82, 74, 270, 74, "ink dash")}${box(386, 74, 60, 124, "ink", 24)}${hatch(482, 128, 60, 70, 24)}${line(370, 74, 558, 74, "ink dash")}
    ${t(176, 244, "as heavy as", { f: 26 })}${t(464, 244, "not as heavy as", { f: 26, c: "negative" })}${m(176, 278, "...dek, teng")}${m(464, 278, "...chalik emas")}`,
  "too-either-so": () => `${[["+", "I like it.", "I like it too.", "So do I."], ["−", "I don’t like it.", "I don’t either.", "Neither do I."]].map(([s, a, b, c], k) => { const y = 36 + k * 140; return `${box(40, y, 560, 126, k ? "soft" : "ink", 24)}<circle class="${k ? "d-ink" : "d-paper"}" cx="88" cy="${y + 63}" r="22"/>${t(88, y + 71, s, { c: k ? "paper" : "k", f: 26 })}${t(132, y + 71, a, { a: "start", c: k ? "k" : "paper", f: 24 })}<path class="ln ${k ? "ink" : "inv"}" d="M326 ${y + 63}h34m-9 -8l9 8l-9 8"/>${t(384, y + 52, b, { a: "start", c: k ? "k" : "paper", f: 23 })}${t(384, y + 90, c, { a: "start", c: k ? "k" : "paper", f: 23 })}`; }).join("")}`,
  "time-clauses": () => `${line(40, 176, 600, 176)}${ring(320, 176)}${m(320, 226, "voqea", { c: "k", b: 600 })}
    ${hatch(56, 154, 150, 44)}${t(131, 136, "before", { c: "time", f: 25 })}${m(131, 226, "...dan oldin")}${hatch(434, 154, 150, 44)}${t(509, 136, "after", { c: "time", f: 25 })}${m(509, 226, "...dan keyin")}${t(320, 128, "when", { c: "time", f: 25 })}
    ${line(60, 66, 306, 66, "ink")}${dot(306, 66, 7)}${t(183, 52, "until", { c: "time", f: 25 })}${line(240, 268, 400, 268, "ink")}${t(320, 304, "while", { c: "time", f: 25 })}${m(414, 275, "...yotganda", { a: "start" })}${m(320, 72, "...guncha", { a: "start" })}`,
  "first-conditional": () => `${box(40, 66, 246, 148, "soft", 26)}${box(354, 66, 246, 148, "ink", 26)}${m(64, 104, "shart: Present", { a: "start" })}${t(64, 162, "If it rains,", { a: "start", f: 31 })}${m(378, 104, "natija: will", { a: "start", c: "paper" })}${t(378, 162, "we’ll stay in.", { a: "start", f: 31, c: "paper" })}${arrow(294, 140, 344, 140)}
    ${row(248, [["If", "question"], ["Present", "verb"], ["will", "auxiliary"], ["V1", "verb"]], { f: 22, h: 44 })}`,
  "wish-if": () => `${[["hozir", "I don’t have a garden.", "I wish I had a garden.", "have", "had"], ["o‘tmish", "I didn’t listen.", "I wish I had listened.", "did", "had + V3"]].map(([k, a, b, c, d], i) => { const y = 30 + i * 146; return `${box(40, y, 560, 132, "soft", 24)}${m(64, y + 36, k, { a: "start", c: "time", b: 600 })}${m(64, y + 72, a, { a: "start" })}${t(64, y + 108, b, { a: "start", f: 24 })}${pill(526, y + 16, c, "object", { f: 20, h: 38 })}${pill(400, y + 78, d, "verb", { f: 20, h: 38 })}${arrow(500, y + 58, 446, y + 78)}`; }).join("")}`,
  "relative-clauses": () => `${m(40, 44, "o‘zbekcha", { a: "start" })}${row(60, [["mukofot yutgan", "verb"], ["qiz", "subject"]], { f: 28, h: 58, gap: 26 })}${m(40, 196, "inglizcha", { a: "start" })}${row(212, [["the girl", "subject"], ["who", "question"], ["won the prize", "verb"]], { f: 28, h: 58, gap: 10 })}
    ${line(444, 124, 156, 206, "dash")}${line(276, 124, 440, 206, "dash")}${m(320, 312, "who: odam, which: narsa, that: ikkalasi")}`,
  passive: () => `${m(40, 44, "kim qildi?", { a: "start" })}${row(58, [["Ali", "subject"], ["broke", "verb"], ["the window", "object"]], { f: 27, h: 56, gap: 30 })}${m(40, 196, "nima bo‘ldi?", { a: "start" })}${row(210, [["The window", "object"], ["was broken", "verb"], ["by Ali", "subject"]], { f: 27, h: 56, gap: 22 })}
    ${line(196, 120, 494, 204, "dash")}${line(420, 120, 160, 204, "dash")}${m(320, 312, "e’tibor bajaruvchidan narsaga o‘tadi")}`,
  "reported-speech": () => `${t(320, 50, "“I am tired.”", { f: 26 })}${m(320, 82, "She said she was tired.", { c: "verb", b: 600, f: 24 })}${[["am / is", "was"], ["do", "did"], ["will", "would"], ["can", "could"]].map(([a, b], i) => { const x = 40 + i * 143; return `${box(x, 112, 131, 74, "soft", 22)}${t(x + 65, 158, a, { f: 25 })}${arrow(x + 65, 192, x + 65, 220)}${box(x, 228, 131, 74, "ink", 22)}${t(x + 65, 274, b, { f: 25, c: "paper" })}`; }).join("")}`,
  affixes: () => `${row(48, [["un", "negative"], ["help", "subject"], ["ful", "object"]], { f: 38, h: 76, gap: 4 })}${m(178, 160, "old")}${m(308, 160, "ildiz")}${m(450, 160, "oxirgi")}
    ${[["helper", "kim?"], ["helpful", "foydali"], ["helpless", "ojiz"], ["helpfully", "qanday?"]].map(([a, b], i) => `${box(40 + i * 143, 200, 131, 100, "soft", 22)}${t(105 + i * 143, 246, a, { f: 24 })}${m(105 + i * 143, 278, b, { f: 19 })}`).join("")}`,
  numbers: () => `${[["13", "thir", "TEEN", 40, 84, "urg‘u oxirida"], ["30", "THIR", "ty", 84, 40, "urg‘u boshida"]].map(([n, a, b, h1, h2, u], k) => { const x = 40 + k * 288; return `${box(x, 30, 272, 280)}${t(x + 28, 100, n, { a: "start", f: 58 })}${[[h1, a, 96], [h2, b, 186]].map(([h, s, dx]) => `${h > 50 ? box(x + dx - 34, 204 - h, 68, h, "ink", 20) : hatch(x + dx - 34, 204 - h, 68, h, 20)}${t(x + dx, 242, s, { f: 26 })}`).join("")}${m(x + 136, 284, u)}`; }).join("")}`,
  "go-get": () => `${line(90, 130, 550, 130)}${ring(90, 130)}${box(140, 112, 280, 36, "pale", 18)}<rect x="140" y="112" width="280" height="36" rx="18" fill="url(#hatch)"/>${dot(550, 130, 17)}${t(90, 88, "go", { f: 34, c: "verb" })}${t(550, 88, "get", { f: 34, c: "verb" })}${m(90, 184, "yo‘lga chiqish")}${m(550, 184, "yetib borish")}
    ${m(176, 252, "I go to work at eight.", { c: "k" })}${m(464, 252, "I get to work at nine.", { c: "k" })}${pill(320, 276, "It is getting dark: holat o‘zgaradi", "subject", { f: 20, h: 42 })}`
};

export const scheme = (id, label = "") => S[id] ? `<svg class="sch" viewBox="0 0 640 340" ${label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true"'}>${S[id]()}</svg>` : "";
export const SCHEMES = Object.keys(S);

/* small figures for the memory methods, in the order they are listed */
const F = {
  rasm: `<rect class="b-ink" x="26" y="34" width="62" height="52" rx="14"/><rect class="b-pale" x="72" y="34" width="62" height="52" rx="14"/><rect x="72" y="34" width="62" height="52" rx="14" fill="url(#hatch)"/>`,
  ilgak: `<path class="ln ink thick" d="M80 20v46a18 18 0 1 1-36 0"/><circle class="d-ink" cx="80" cy="20" r="7"/><circle class="d-pale" cx="112" cy="84" r="14"/><path class="ln dash ink" d="M62 84h36"/>`,
  harakat: `<path class="ln ink thick" d="M30 82q22-62 50-20t50-24"/><circle class="d-ink" cx="130" cy="38" r="9"/><circle class="d-pale" cx="30" cy="82" r="7"/>`,
  chizish: `<path class="ln ink thick" d="M34 78c18-52 34-52 34-20s18 30 30 4 22-30 30-20"/><path class="ln dash" d="M28 96h104"/>`,
  manzara: `<circle class="b-pale" cx="80" cy="60" r="44"/><circle cx="80" cy="60" r="44" fill="url(#hatch)"/><circle class="d-ink" cx="64" cy="48" r="8"/><circle class="d-ink" cx="98" cy="54" r="8"/><circle class="d-ink" cx="76" cy="80" r="8"/>`,
  rang: `<rect class="b-pale" x="24" y="46" width="34" height="28" rx="14"/><rect class="b-ink" x="64" y="46" width="34" height="28" rx="14"/><rect class="b-pale" x="104" y="46" width="34" height="28" rx="14"/>`,
  kam: `<circle class="ln dash" cx="80" cy="60" r="42"/><circle class="d-ink" cx="80" cy="60" r="12"/>`,
  xato: `<rect class="b-pale" x="24" y="30" width="52" height="60" rx="16"/><rect class="b-ink" x="84" y="30" width="52" height="60" rx="16"/><path class="ln ink" d="M43 53l14 14m0-14l-14 14"/><path class="ln inv" d="M100 61l7 7 13-15"/>`
};
export const methodFigure = (i) => `<svg class="sch mf" viewBox="0 0 160 120" aria-hidden="true">${Object.values(F)[i] || F.kam}</svg>`;
