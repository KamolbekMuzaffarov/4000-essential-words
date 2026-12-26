/* Who is reading, and where their marks are kept. Works without an account; js/cloud.js is loaded only
   when Google sign-in is configured. */
import { $, esc, icon, store, toast } from "./lib.js";
import { exportAll, merge, onMarks, raw } from "./marks.js";
import { FIREBASE } from "./config.js";

const listeners = new Set();
export const account = {
  user: null, state: "local",                     // local | saving | saved | offline
  onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  set(patch) { Object.assign(account, patch); listeners.forEach((fn) => fn()); }
};

const embedded = /; wv\)|Telegram|Instagram|FBAN|FBAV/i.test(navigator.userAgent);
let cloud;
const load = () => (cloud ||= import("./cloud.js").then((m) => m.start(FIREBASE, account)).catch((e) => { cloud = null; throw e; }));

const STATE = { local: "Belgilar shu brauzerda saqlanadi", saving: "Saqlanmoqda…", saved: "Hamma belgilar akkauntingizda saqlangan", offline: "Internet yo‘q. Ulanganda o‘zi saqlanadi" };

function draw() {
  const dlg = $("#sheet");
  const u = account.user;
  dlg.innerHTML = `<div class="sheet-in acc"><button class="round close" type="button" data-close aria-label="Yopish">${icon("x")}</button>
    <h2>${u ? esc(u.name) : "Belgilaringiz"}</h2>
    ${u ? `<p>${icon("cloud")} ${STATE[account.state]}.</p>` : `<p>Bo‘yash, chizma, eslatma va xatcho‘plaringiz hozir <b>faqat shu brauzerda</b> saqlanadi. Brauzer xotirasi tozalansa, ular o‘chib ketadi.</p>`}
    ${u ? "" : FIREBASE ? (embedded ? `<p class="warn">${icon("triangle-alert")} Google bu ilova ichida kirishga ruxsat bermaydi. Saytni Chrome yoki Safari’da oching.</p>` : `<button class="btn" type="button" data-a="in">${icon("user")}Google bilan kirish</button>`) : `<p class="muted">Google bilan kirish hali yoqilmagan. Ungacha zaxira nusxa olib qo‘yishingiz mumkin.</p>`}
    <div class="row"><button class="chip" type="button" data-a="save">${icon("hard-drive-download")}Belgilar nusxasini olish</button><label class="chip">${icon("hard-drive-upload")}Nusxadan tiklash<input type="file" accept="application/json,.json" class="sr"></label></div>
    ${u ? `<button class="link" type="button" data-a="out">${icon("log-out")}Akkauntdan chiqish</button>` : ""}</div>`;
}

export function openAccount() {
  const dlg = $("#sheet");
  draw();
  // loaded before the click: a browser blocks the Google window if it opens too long after it
  if (FIREBASE && !embedded) load().then(() => dlg.open && draw()).catch((e) => console.error(e));
  dlg.onclick = async (e) => {
    const a = e.target.closest("[data-a]")?.dataset.a;
    if (a === "in") { try { await (await load()).signIn(); draw(); } catch (err) {
      if (/popup-closed|cancelled-popup/.test(err.code)) return;
      console.error(err);
      toast(err.code === "auth/popup-blocked" ? "Brauzer Google oynasini to‘sdi. Qalqib chiquvchi oynaga ruxsat bering." : "Kirib bo‘lmadi. Yana bir bor urinib ko‘ring.");
    } }
    if (a === "out") { try { await (await load()).signOut(); draw(); } catch { toast("Chiqib bo‘lmadi. Internetni tekshiring."); } }
    if (a === "save") {
      const url = URL.createObjectURL(new Blob([JSON.stringify({ app: "rasmli-english", v: 1, pages: exportAll() })], { type: "application/json" }));
      Object.assign(document.createElement("a"), { href: url, download: "belgilarim.json" }).click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    }
  };
  $("input[type=file]", dlg).onchange = async (e) => {
    try {
      const d = JSON.parse(await e.target.files[0].text());
      if (d.app !== "rasmli-english") throw new Error("not a backup");
      // bring back what is missing or was deleted here; leave newer edits alone
      for (const [p, ms] of Object.entries(d.pages)) {
        const here = raw(p);
        merge(p, Object.fromEntries(Object.entries(ms).filter(([, m]) => !m.del).map(([id, m]) => [id, here[id]?.del ? { ...m, t: Date.now() } : m])), "file");
      }
      toast("Belgilar tiklandi.");
    } catch { toast("Bu fayl belgilar nusxasi emas."); }
  };
  if (!dlg.open) dlg.showModal();
}

export function initAccount() {
  onMarks((_, from) => { if (from === "user" && !store.get("re-persist")) { store.set("re-persist", "1"); navigator.storage?.persist?.().catch(() => {}); } });
  if (FIREBASE && !embedded && store.get("re-signed") === "1") load().catch(() => account.set({ state: "offline" }));
}
