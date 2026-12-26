#!/usr/bin/env python3
"""Turns the authored content folder (site-content/) and the older word lists into what the site loads.

  python3 tools/build_content.py <site-content folder>

Writes content/ (JSON) and art/ (SVG). Exercises, stories and definitions are the site's own text;
photos are Wikimedia Commons files listed in CREDITS.md.
"""
import json, re, shutil, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = Path(sys.argv[1])
OUT, ART = ROOT / "content", ROOT / "art"
LEGACY = ROOT / "tools" / "legacy"          # phrases, verbs, vocab and photo lists as JSON


def load(p): return json.loads(Path(p).read_text("utf-8"))


def save(rel, obj):
    p = OUT / rel
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(obj, ensure_ascii=False, separators=(",", ":")), "utf-8")


def art(path): return "art/" + path.replace("/img/", "/")


def fix_art(o):
    """Image paths in the source are relative to site-content; point them at art/."""
    if isinstance(o, dict):
        return {k: art(v) if k in ("image", "cover") and isinstance(v, str) and v.endswith(".svg") else fix_art(v) for k, v in o.items()}
    if isinstance(o, list):
        return [fix_art(x) for x in o]
    return o


def norm(s): return re.sub(r"[‘’ʻʼ'`*]", "", s).lower()


for d in (OUT, ART):
    shutil.rmtree(d, ignore_errors=True)

for path, svg in load(SRC / "rasmlar.json").items():
    p = ROOT / art(path)
    p.parent.mkdir(parents=True, exist_ok=True)
    # the page rounds the corners, so the drawing's own background is square
    p.write_text(re.sub(r'(<rect width="(?:160|640)" height="(?:120|340)") rx="\d+"', r"\1", svg, count=1), "utf-8")

index = fix_art(load(SRC / "index.json"))
photos = {u["unit"]: {w["n"]: w for w in u["words"]} for u in load(LEGACY / "photos.json")}
verbs, phrases, vocab = (load(LEGACY / f"{n}.json") for n in ("verbs", "phrases", "vocab"))

# every recorded clip we own, by the word it says
clips = {w["en"].lower(): w["au"] for u in photos.values() for w in u.values()}

search, words = [], {}
for s in index["lugat"] + index["unitlar"]:
    d = fix_art(load(SRC / s["file"]))
    for w in d["words"]:
        if d.get("kind") == "unit":
            old = photos[d["number"]][w["n"]]
            assert old["en"] == w["en"], (d["id"], w["en"], old["en"])
            w["au"], w["photo"] = old["au"], old.get("img")
        elif w["en"].lower() in clips:
            w["au"] = clips[w["en"].lower()]
        words[f'{d["id"]}/{w["id"]}'] = w
    save(f'lugat/{d["id"]}.json', d)
for m in index["mavzu"]:
    save(f'mavzu/{m["id"]}.json', fix_art(load(SRC / m["file"])))
# a cover should show what the set is about, not just its first word
COVERS = {"jirafa": "kitob/look-closer-1", "mushuk": "kitob/look-closer-2", "kalmar": "kitob/look-closer-3", "tupik": "kitob/look-closer-4",
          "telefon": "kitob/look-closer-5", "ichimlik": "kitob/look-closer-6", "dostlar": "lugat/dostlar/best-friend"}
for s in index["lugat"]:
    if s["id"] in COVERS: s["cover"] = f'art/{COVERS[s["id"]]}.svg'
for b in index["kitob"]:
    d = fix_art(load(SRC / b["file"]))
    save(f'kitob/{b["id"]}.json', d)
    b["list"] = [{k: c[k] for k in ("id", "n", "title_en", "title_uz", "image")} for c in d["chapters"]]
for u in index["unitlar"]:
    st = load(SRC / u["file"])["story"]
    u["story_en"], u["story_uz"] = st["title_en"], st["title_uz"]

img = {("mavzu", m["id"]): m["image"] for m in index["mavzu"]}
img |= {("kitob", c["id"]): c["image"] for b in index["kitob"] for c in b["list"]}
img |= {("hikoya", u["id"]): u["cover"] for u in index["unitlar"]}
for e in load(SRC / "qidiruv.json"):
    e["i"] = words[e["ref"]]["image"] if e["t"] == "soz" else img[(e["t"], e["ref"])]
    e["k"] = norm(e["k"])
    search.append(e)

TITLES = {3: "Mening uyim", 6: "Qiziqish va hordiq", 9: "Maktab hayoti"}
index["vocab"] = []
for v in vocab:
    items = [w for s in v["sections"] for w in s["items"]]
    for w in items:
        if w["en"].lower() in clips: w["au"] = clips[w["en"].lower()]
        search.append({"t": "soz", "en": w["en"], "uz": w["uz"], "ref": f'vocab/{v["unit"]}/{w["n"]}', "where": TITLES[v["unit"]],
                       "k": norm(f'{w["en"]} {w["uz"]}'), "i": w["img"]["src"]})
    v["title_uz"] = TITLES[v["unit"]]
    save(f'vocab/{v["unit"]}.json', v)
    index["vocab"].append({"unit": v["unit"], "title_en": v["title"], "title_uz": v["title_uz"], "count": len(items),
                           "covers": [items[i]["img"]["src"] for i in (4, 12, 24)]})
for p in phrases:
    search.append({"t": "savol", "en": p["q"], "uz": p["uz"], "ref": str(p["n"]), "where": "Kundalik savollar",
                   "k": norm(" ".join((p["q"], p["uz"], p["yes"], p["yesUz"], p["no"], p["noUz"]))), "i": p["img"]["src"]})
plain = lambda s: re.sub(r"[\[\]]", "", s)
n_verbs = 0
for st in verbs["stages"]:
    for g in st["groups"]:
        for v in g["verbs"]:
            n_verbs += 1
            forms = " – ".join((v["v1"], plain(v["v2"]), plain(v["v3"])))
            search.append({"t": "fel", "en": forms, "uz": v["uz"], "ref": g["id"], "where": "Noto‘g‘ri fe’llar", "k": norm(f'{forms} {v["uz"]}')})
save("phrases.json", phrases)
save("verbs.json", verbs)
save("search.json", search)
index["phrases"] = {"count": len(phrases), "covers": [phrases[i]["img"]["src"] for i in (2, 5, 1)]}
index["verbs"] = {"count": n_verbs}
FEATURED = ["mushuk/blink", "jirafa/munch", "unit-01/clever", "predlogli/dream-about", "tupik/fluffy", "kalmar/tentacles",
            "mushuk/hole", "predlogli/look-for", "tupik/nest", "jirafa/roof", "telefon/inventor", "mushuk/guide"]
index["featured"] = [{k: words[r][k] for k in ("en", "uz", "ipa", "image", "hook_uz")} | {"ref": r, "au": words[r].get("au")} for r in FEATURED]
for k in ("qidiruv", "eslab_qolish", "updated"): index.pop(k, None)
save("index.json", index)
save("eslab.json", fix_art(load(SRC / "eslab-qolish.json")))
shutil.copy(SRC / "LICENSE-fluent-emoji.txt", ART / "LICENSE-fluent-emoji.txt")
print(len(search), "search entries,", sum(1 for _ in ART.rglob("*.svg")), "drawings,", sum("au" in w for w in words.values()), "words with a recorded clip")
