#!/usr/bin/env python3
"""Turns the authored content folder (site-content/) and the older word lists into what the site loads.

  python3 tools/build_content.py <site-content folder>

Writes content/ (JSON). Exercises, stories and definitions are the site's own text;
photos are Wikimedia Commons files, chosen in pictures.py and listed in CREDITS.md.
"""
import hashlib, json, re, shutil, sys
from pathlib import Path
from urllib.parse import quote

import pictures as P

ROOT = Path(__file__).resolve().parent.parent
SRC = Path(sys.argv[1])
OUT = ROOT / "content"
LEGACY = ROOT / "tools" / "legacy"          # phrases, verbs, vocab and photo lists as JSON


def load(p): return json.loads(Path(p).read_text("utf-8"))


def save(rel, obj):
    p = OUT / rel
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(obj, ensure_ascii=False, separators=(",", ":")), "utf-8")


def strip_art(o):
    """The authored folder still names its old drawings. The site does not use drawings, only photographs."""
    if isinstance(o, dict):
        return {k: strip_art(v) for k, v in o.items() if not (k in ("image", "cover") and isinstance(v, str) and v.endswith(".svg"))}
    return [strip_art(x) for x in o] if isinstance(o, list) else o


def norm(s): return re.sub(r"[‘’ʻʼ'`*]", "", s).lower()


shutil.rmtree(OUT, ignore_errors=True)

index = strip_art(load(SRC / "index.json"))
photos = {u["unit"]: {w["n"]: w for w in u["words"]} for u in load(LEGACY / "photos.json")}
verbs, phrases, vocab = (load(LEGACY / f"{n}.json") for n in ("verbs", "phrases", "vocab"))

# every recorded clip we own, by the word it says
clips = {w["en"].lower(): w["au"] for u in photos.values() for w in u.values()}



def commons(key):
    name, licence, author, h = P.COMMONS[key]
    f = name.replace(" ", "_")
    d = hashlib.md5(f.encode()).hexdigest()
    base = f"https://upload.wikimedia.org/wikipedia/commons/thumb/{d[0]}/{d[:2]}/{quote(f)}"
    return {"src": f"{base}/500px-{quote(f)}", "big": f"{base}/960px-{quote(f)}", "w": 500, "h": h, "title": name,
            "source": f"https://commons.wikimedia.org/wiki/File:{quote(f)}", "license": licence, "artist": author}


def photo(ref):
    """The photo record behind a name used in pictures.py."""
    if "/" not in ref: return commons(ref)
    kind, *rest = ref.split("/")
    if kind == "phrase": return next(p["img"] for p in phrases if p["n"] == int(rest[0]))
    if kind == "vocab": return next(w["img"] for v in vocab if v["unit"] == int(rest[0]) for s in v["sections"] for w in s["items"] if w["n"] == int(rest[1]))
    return next(w["img"] for w in photos[int(kind[5:])].values() if w["en"] == rest[0])


search, words = [], {}
for s in index["lugat"] + index["unitlar"]:
    d = strip_art(load(SRC / s["file"]))
    for w in d["words"]:
        if d.get("kind") == "unit":
            old = photos[d["number"]][w["n"]]
            assert old["en"] == w["en"], (d["id"], w["en"], old["en"])
            w["au"] = old["au"]
            swap = P.SWAP.get(f'{d["id"]}/{w["en"]}')
            pic = photo(swap) if swap else old.get("img") if w["en"] not in P.NO_PHOTO else None
        else:
            if w["en"].lower() in clips: w["au"] = clips[w["en"].lower()]
            pic = P.SETS[d["id"]].get(w["id"])
            pic = pic and photo(pic)
        if pic: w["photo"] = pic
        words[f'{d["id"]}/{w["id"]}'] = w
    if d.get("kind") == "unit": d["story"]["photo"] = photo(P.STORIES[d["number"]])
    unknown = set(P.SETS.get(d["id"], ())) - {w["id"] for w in d["words"]}
    assert not unknown, (d["id"], unknown)
    save(f'lugat/{d["id"]}.json', d)
for m in index["mavzu"]:
    save(f'mavzu/{m["id"]}.json', strip_art(load(SRC / m["file"])))
for s in index["lugat"]: s["cover"] = photo(P.COVERS[s["id"]])["src"]
for b in index["kitob"]:
    d = strip_art(load(SRC / b["file"]))
    for c in d["chapters"]: c["photo"] = photo(P.CHAPTERS[c["id"]])
    save(f'kitob/{b["id"]}.json', d)
    b["list"] = [{k: c[k] for k in ("id", "n", "title_en", "title_uz")} | {"cover": c["photo"]["src"]} for c in d["chapters"]]
    b["cover"] = b["list"][0]["cover"]
for u in index["unitlar"]:
    st = load(SRC / u["file"])["story"]
    u["story_en"], u["story_uz"], u["cover"] = st["title_en"], st["title_uz"], photo(P.STORIES[u["number"]])["src"]

img = {("kitob", c["id"]): c["cover"] for b in index["kitob"] for c in b["list"]}
img |= {("hikoya", u["id"]): u["cover"] for u in index["unitlar"]}
for e in load(SRC / "qidiruv.json"):
    e.pop("i", None)
    pic = words[e["ref"]].get("photo", {}).get("src") if e["t"] == "soz" else img.get((e["t"], e["ref"]))
    if pic: e["i"] = pic
    e["k"] = norm(e["k"])
    search.append(e)

TITLES = {3: "Mening uyim", 6: "Qiziqish va hordiq", 9: "Maktab hayoti"}
index["vocab"] = []
for v in vocab:
    items = [w for s in v["sections"] for w in s["items"]]
    for w in items:
        if w["en"].lower() in clips: w["au"] = clips[w["en"].lower()]
        if w["n"] in P.NO_PHOTO_VOCAB[v["unit"]]: del w["img"]
        search.append({"t": "soz", "en": w["en"], "uz": w["uz"], "ref": f'vocab/{v["unit"]}/{w["n"]}', "where": TITLES[v["unit"]],
                       "k": norm(f'{w["en"]} {w["uz"]}'), **({"i": w["img"]["src"]} if "img" in w else {})})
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
FEATURED = ["mushuk/blink", "predlogli/dream-about", "jirafa/munch", "tupik/nest", "unit-03/universe", "kalmar/tentacles", "tupik/hatch", "mushuk/guide",
            "unit-07/protect", "predlogli/be-afraid-of", "jirafa/leaves", "unit-12/stair", "tupik/feathers", "unit-17/lone"]


def find(ref):
    d, w = ref.split("/")
    return ref if ref in words else next(k for k, x in words.items() if k.startswith(f"{d}/") and x["en"] == w)


index["featured"] = [{k: words[r].get(k) for k in ("en", "uz", "ipa", "pos_uz", "photo", "hook_uz", "au", "example_en", "example_uz")} | {"ref": r} for r in map(find, FEATURED)]
index["words"] = {"sets": sum(s["count"] for s in index["lugat"]), "units": 20 * len(index["unitlar"]), "vocab": sum(v["count"] for v in index["vocab"])}
for k in ("qidiruv", "eslab_qolish", "updated"): index.pop(k, None)
save("index.json", index)
save("eslab.json", strip_art(load(SRC / "eslab-qolish.json")))
print(len(search), "search entries,", sum("photo" in w for w in words.values()), "of", len(words), "words with a photo")
