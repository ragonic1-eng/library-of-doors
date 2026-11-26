"""Likeness audit: every picture a book shows, scored for the people in it (Aurie, adult Alex), against their real photos.

    python -I tools/audit_likeness.py               (Sandman)
    BOOK_ID=neverwhere python -I tools/audit_likeness.py

Walks book.json (every beat and every choice's aftermath), finds who is in each picture from the shot list
(identity locks, the beat's cast, the prompt), scores each person with tools/face_score.py (local, free) and writes
audit/likeness-<book>.json. Scores are cached by file size and time, so a rerun only rescores changed pictures.
A face under 0.40 fails (LIKENESS.md), unless the person is seen only from behind, no face can be read, or the owner
accepted it in production/likeness-waivers.json ({"<picture>:<aurie|alex>": {"by": "owner, <date>", "why": "..."}}).
check-story reads this file and refuses a stale or failing audit, so no face goes live unchecked (owner, 2026-11-04:
"Alex doesn't look Alex" in still-paul-sings, a shot made with no Alex lock at all).
"""
import json, os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.stdout.reconfigure(encoding="utf-8", errors="replace")
BOOK = os.environ.get("BOOK_ID", "sandman")
MEDIA = os.path.join(ROOT, "app", "public", "clips", BOOK)
OUT = os.path.join(ROOT, "audit", f"likeness-{BOOK}.json")
PASS = 0.40

book = json.load(open(os.path.join(ROOT, "app", "src", "content", "books", BOOK, "book.json"), encoding="utf-8"))
shots = {}
for f in ("ep1-shots.json",) if BOOK == "sandman" else ():
    d = json.load(open(os.path.join(ROOT, "production", f), encoding="utf-8"))
    sh = d["shots"] if isinstance(d, dict) and "shots" in d else d
    for s in (sh if isinstance(sh, list) else sh.values()): shots[s["id"]] = s
# A later book keeps its shot list beside its story (app/src/content/books/<book>/shots.json, id -> shot): its keyframe
# and staging say who is in the picture and whether her face is seen. Without it every back view of Aurie was scored on
# whoever else faced the camera (Coraline, 2026-11-13: five of twelve "failures" were Miss Spink's or the other mother's face).
BOOK_SHOTS = os.path.join(ROOT, "app", "src", "content", "books", BOOK, "shots.json")
if BOOK != "sandman" and os.path.exists(BOOK_SHOTS):
    for sid, sh in json.load(open(BOOK_SHOTS, encoding="utf-8")).get("shots", {}).items():
        shots[sid] = {**sh, "id": sid, "prompt": f"{sh.get('keyframe') if isinstance(sh.get('keyframe'), str) else ''} {sh.get('staging') or ''}",
                      "keyframe": None, "identity": ["aurie"] if any(c in ("aurie", "aurie-dream") for c in sh.get("cast") or []) else []}

used = {}  # picture id -> {kind, where, cast}
def note(x, where):
    pid = x.get("clip") or x.get("still")
    if not pid: return
    e = used.setdefault(pid, {"kind": "clip" if x.get("clip") else "still", "where": [], "cast": set()})
    e["where"].append(where); e["cast"].update(x.get("cast") or [])
for sid, s in book["scenes"].items():
    for x in s.get("beats", []): note(x, sid)
    for c in s.get("choices", []) or []:
        for x in c.get("aftermath", []) or []: note(x, f"{sid}/{c['id']}")

BACK = r"(seen only from behind|from behind|(her|his) back (is )?(to|towards)|face (is )?(not visible|never seen|hidden)|in silhouette)"
# The staging lines of a book's own shot list say it more shortly ("Aurie centre foreground, back to camera").
if BOOK != "sandman": BACK = BACK[:-1] + r"|backs? to (the )?camera|(her )?face (is )?not seen|POV)"
def people(pid, cast):
    s = shots.get(pid, {})
    ids = set(s.get("identity") or [])
    txt = ((s.get("keyframe") or {}).get("prompt") or s.get("prompt") or "") + " " + (s.get("motion") or "")
    who = {}
    if any(i.startswith("aurie") for i in ids) or "aurie" in cast or re.search(r"(^|-)aurie(-|$)", pid) or re.search(r"\bAurie\b(?!'s (palace|realm|prison|throne|sphere|mother|father|parents))", txt):
        who["aurie"] = bool(re.search(r"\bAurie\b[^.]*?" + BACK, txt, re.I))
    child = re.search(r"characters/alex-child", json.dumps(s)) or re.search(r"\b(small boy|little boy|a boy|child|pyjamas)\b", txt, re.I)
    if any(i in ("alex-1970s", "alex-1988") for i in ids) or any(c.startswith("alex") and c != "alex-child" for c in cast) or (re.search(r"\bAlex\b", txt) and not child):
        who["alex"] = bool(re.search(r"\bAlex\b[^.]*?" + BACK, txt, re.I))
    return who, sorted(ids)

def path(pid, kind):
    return os.path.join(MEDIA, "stills", f"{pid}.jpg") if kind == "still" else os.path.join(MEDIA, f"{pid}.mp4")

old = {}
if os.path.exists(OUT):
    for r in json.load(open(OUT, encoding="utf-8")).get("pictures", []): old[(r["id"], r["who"])] = r
waivers = json.load(open(os.path.join(ROOT, "production", "likeness-waivers.json"), encoding="utf-8")) if os.path.exists(os.path.join(ROOT, "production", "likeness-waivers.json")) else {}

todo, rows = {"aurie": [], "alex": []}, []
for pid, e in used.items():
    p = path(pid, e["kind"])
    if not os.path.exists(p): continue
    st = os.stat(p); stamp = f"{st.st_size}:{int(st.st_mtime)}"
    who, ids = people(pid, e["cast"])
    # Aurie and Alex are also looked for where nothing lists them: a face of theirs there is on someone else
    # (still-boy-dragged wore Aurie's face on Burgess for two weeks, listed nowhere, so never checked; owner, 2026-11-07).
    for w in ("aurie", "alex"):
        if w not in who: who[w] = None
    for w, back in who.items():
        row = {"id": pid, "who": w, "kind": e["kind"], "file": os.path.relpath(p, ROOT).replace("\\", "/"), "stamp": stamp,
               "back": back, "identity": ids, "where": e["where"][:4], **({"unlisted": True} if back is None else {})}
        prev = old.get((pid, w))
        if prev and prev.get("stamp") == stamp and "score" in prev:
            row.update(score=prev["score"], worst=prev.get("worst"))
        else:
            todo[w].append(row)
        rows.append(row)

for w, rs in todo.items():
    for i in range(0, len(rs), 40):
        batch = rs[i:i + 40]
        out = subprocess.run([sys.executable, "-I", os.path.join(ROOT, "tools", "face_score.py"), w, *[os.path.join(ROOT, r["file"]) for r in batch], "--json"],
                             capture_output=True, text=True, encoding="utf-8", errors="replace").stdout
        res = json.loads(out[out.index("["):]) if "[" in out else []
        by = {os.path.normcase(os.path.abspath(x.get("file", ""))): x for x in res}
        for r in batch:
            x = by.get(os.path.normcase(os.path.join(ROOT, r["file"])), {})
            r["score"], r["worst"] = x.get("score"), x.get("worst")

for r in rows:
    key = f"{r['id']}:{r['who']}"
    if r.get("unlisted"):
        r["verdict"] = (f"waived ({waivers[key].get('by', '?')})" if key in waivers else "FAIL") if (r["score"] or 0) >= PASS else "not in it"
        continue
    if r["score"] is None: r["verdict"] = "no readable face"
    elif r["back"]: r["verdict"] = "seen from behind"
    elif r["score"] >= PASS: r["verdict"] = "pass"
    elif key in waivers: r["verdict"] = f"waived ({waivers[key].get('by', '?')})"
    else: r["verdict"] = "FAIL"

os.makedirs(os.path.dirname(OUT), exist_ok=True)
json.dump({"book": BOOK, "pass": PASS, "bookStamp": int(os.stat(os.path.join(ROOT, "app", "src", "content", "books", BOOK, "book.json")).st_mtime),
           "pictures": rows}, open(OUT, "w", encoding="utf-8"), indent=1, ensure_ascii=False)
for w in ("aurie", "alex"):
    rs = [r for r in rows if r["who"] == w and r["verdict"] != "not in it"]
    bad = sorted([r for r in rs if r["verdict"] == "FAIL"], key=lambda r: r["score"])
    print(f"{w}: {len(rs)} pictures, {sum(r['verdict'] == 'pass' for r in rs)} pass, {len(bad)} FAIL"
          f" ({sum(r['verdict'].startswith('waived') for r in rs)} waived, {sum(r['verdict'] in ('no readable face', 'seen from behind') for r in rs)} not judged)")
    for r in bad:
        print(f"  {r['score']:.3f}{'  worst %.3f' % r['worst'] if r.get('worst') is not None else ''}  {r['kind']:5} {r['id']:24} at {', '.join(r['where'])}"
              + (f"  (looks like {w} but the shot does not list {w}: on someone else? list {w} in the beat's cast or the shot's identity)" if r.get("unlisted") else ""))
sys.exit(1 if any(r["verdict"] == "FAIL" for r in rows) else 0)
