/* Google sign-in and storage of marks (Firebase). Loaded only when js/config.js has a project.
   users/{uid}/pages/{page}             { json, t }        all marks of one page
   users/{uid}/backups/{page}_{0-6}     { json, t, day }   that page as it was before the first change on each weekday */
import * as fb from "./vendor/firebase.js";
import { store, toast } from "./lib.js";
import { forget, markedPages, merge, onMarks, raw } from "./marks.js";

const LIMIT = 900_000;                                    // a Firestore document holds at most 1 MiB

const encode = (page) => JSON.stringify(Object.fromEntries(Object.entries(raw(page)).sort(([a], [b]) => (a < b ? -1 : 1))));
const kept = (owner) => `re-kept:${owner}:`;

export async function start(config, account) {
  const { emulator, ...options } = config;
  const app = fb.initializeApp(options);
  const auth = fb.getAuth(app);
  const db = fb.getFirestore(app);
  auth.languageCode = "uz";
  if (emulator) { fb.connectAuthEmulator(auth, `http://${emulator}:9099`, { disableWarnings: true }); fb.connectFirestoreEmulator(db, emulator, 8085); }

  const waiting = new Set();
  let timer, running = null, uid = null;

  const push = (page) => fb.runTransaction(db, async (tx) => {
    const ref = fb.doc(db, "users", uid, "pages", page);
    const snap = await tx.get(ref);
    const old = snap.exists() ? snap.data() : null;
    if (old) merge(page, JSON.parse(old.json));           // another device may have written since
    const json = encode(page);
    if (old?.json === json) return;
    if (new TextEncoder().encode(json).length > LIMIT) throw Object.assign(new Error("page too large"), { big: true });
    const now = new Date(), day = now.toISOString().slice(0, 10);
    if (old && new Date(old.t).toISOString().slice(0, 10) !== day) tx.set(fb.doc(db, "users", uid, "backups", `${page}_${now.getUTCDay()}`), { ...old, day });
    tx.set(ref, { json, t: now.getTime() });
  });

  const flush = () => (running ||= send().finally(() => { running = null; }));
  async function send() {
    clearTimeout(timer);
    if (!uid || !waiting.size) return;
    if (!navigator.onLine) { account.set({ state: "offline" }); return; }      // the "online" event starts it again
    account.set({ state: "saving" });
    let failed = false;
    for (const page of [...waiting]) {
      waiting.delete(page);
      try { await push(page); } catch (e) {
        if (e.big) { toast("Bu betda belgilar juda ko‘p: akkauntga sig‘madi, shu brauzerda saqlandi."); continue; }
        console.error(e);
        waiting.add(page);
        failed = true;
        break;
      }
    }
    account.set({ state: failed ? "offline" : "saved" });
    if (waiting.size) timer = setTimeout(flush, failed ? 30_000 : 500);
  }

  async function pull() {
    const snaps = await fb.getDocs(fb.collection(db, "users", uid, "pages"));
    snaps.forEach((d) => { try { merge(d.id, JSON.parse(d.data().json)); } catch (e) { console.error(d.id, e); } });
    const there = new Map(snaps.docs.map((d) => [d.id, d.data().json]));
    markedPages().forEach((p) => { if (there.get(p) !== encode(p)) waiting.add(p); });
    if (waiting.size) await flush(); else account.set({ state: "saved" });
  }
  const sync = () => pull().catch((e) => { console.error(e); account.set({ state: "offline" }); });

  onMarks((page, from) => { if (uid && from !== "cloud") { waiting.add(page); clearTimeout(timer); timer = setTimeout(flush, 1200); } });
  window.addEventListener("online", () => { if (uid) sync(); });
  document.addEventListener("visibilitychange", () => { if (!uid) return; if (document.hidden) flush(); else sync(); });

  await new Promise((ready) => fb.onAuthStateChanged(auth, (u) => {
    uid = u?.uid || null;
    store.set("re-signed", u ? "1" : "0");
    account.set({ user: u ? { name: u.displayName || u.email || "O‘quvchi" } : null, state: u ? "saving" : "local" });
    if (u) {
      // marks on a shared computer must not flow from one person's account into another's
      const owner = store.get("re-owner");
      if (owner && owner !== uid) for (const p of markedPages()) if (store.set(kept(owner) + p, encode(p))) forget(p);
      store.set("re-owner", uid);
      for (const k of store.keys().filter((x) => x.startsWith(kept(uid)))) { merge(k.slice(kept(uid).length), JSON.parse(store.get(k))); store.del(k); }
      sync();
    }
    ready();
  }));

  return {
    signIn: async () => { await (emulator && window.__testCredential ? fb.signInWithCredential(auth, fb.GoogleAuthProvider.credential(window.__testCredential)) : fb.signInWithPopup(auth, new fb.GoogleAuthProvider())); },
    signOut: async () => {
      await flush();
      if (waiting.size) await flush();
      if (waiting.size) throw new Error("unsaved marks");
      await fb.signOut(auth);
      markedPages().forEach((p) => forget(p));            // they are safe in the account
      store.del("re-owner");
    }
  };
}
