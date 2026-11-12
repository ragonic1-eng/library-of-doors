"""Choose the picture each shot of a book will use, score its face, and (with --apply) file it as the shot's keyframe.

    python -I tools/choose_shots.py <book> [--apply] [--min 0.40]

For every shot in the book's shot list that has candidates: a shot where the person's face shows takes its
best-scoring candidate (kept ones, the ones the gate set aside in candidates/rejected/, and the face-restored and
face-refined copies); every other shot takes its newest candidate. Anything moved to candidates/superseded/ is ignored.
Prints one line per shot and the list still under the gate. With --apply the choice is written to
assets/keyframes/<book>/<id>/keyframe.png, unless the shot's face is under the gate (those are left for the owner or a
further fix), or the file "keyframe.lock" is there (a choice made by hand).
Written 2026-11-13 for Coraline Part One (82 shots, chosen from several rounds of redraws and face fixes).
"""
import glob, json, os, subprocess, sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
args = sys.argv[1:]
book = [a for a in args if not a.startswith("--")][0]
MIN = float(args[args.index("--min") + 1]) if "--min" in args else 0.40
APPLY = "--apply" in args
IMG = (".png", ".jpg", ".jpeg", ".webp")
shots = json.load(open(os.path.join(ROOT, "app", "src", "content", "books", book, "shots.json"), encoding="utf-8"))["shots"]
HIDDEN = r"from behind|backs? to (the )?camera|seen from behind|^POV|\bPOV from|faces? (is |are )?hidden|faces? not seen|no faces?\b|face (buried|pressed|turned away|out of view)|back of (her|his) head"
import re


def scores(files, who="aurie"):
    if not files: return {}
    out = subprocess.run([sys.executable, "-I", os.path.join(ROOT, "tools", "face_score.py"), who, *files, "--json"], capture_output=True, text=True, cwd=ROOT).stdout
    try: rows = json.loads(out[out.index("["):])
    except Exception: return {}
    return {os.path.normpath(os.path.join(ROOT, r["file"])): (r.get("score"), r.get("face_px")) for r in rows if not str(r.get("file", "")).startswith("--")}


under, chosen, none = [], 0, []
for sid, sh in shots.items():
    if sh.get("reuse") or sh.get("made"): continue
    d = os.path.join(ROOT, "assets", "keyframes", book, sid)
    files = [os.path.normpath(f) for f in glob.glob(os.path.join(d, "candidates", "*")) + glob.glob(os.path.join(d, "candidates", "rejected", "*")) if f.lower().endswith(IMG)]
    if not files: none.append(sid); continue
    newest = max(files, key=os.path.getmtime)
    aurie = "aurie" in (sh.get("cast") or [])
    visible = aurie and not re.search(HIDDEN, f"{sh.get('keyframe', '')} {sh.get('staging', '')}", re.I)
    pick, score, px = newest, None, None
    if aurie:
        sc = scores(files)
        readable = {f: v for f, v in sc.items() if v[0] is not None}
        if visible and readable:
            pick = max(readable, key=lambda f: readable[f][0])
        score, px = sc.get(pick, (None, None))
    # A face that cannot be read (too small, turned away) is not a failing face; a readable one under the gate is.
    bad = visible and score is not None and score < MIN
    mark = "UNDER" if bad else "ok   "
    print(f"{mark} {sid:24} {'' if score is None else f'{score:.3f}':6} {'' if px is None else f'{px}px':6} {os.path.relpath(pick, d)}")
    if bad: under.append((sid, score)); continue
    if APPLY and not os.path.exists(os.path.join(d, "keyframe.lock")):
        Image.open(pick).convert("RGB").save(os.path.join(d, "keyframe.png")); chosen += 1
print(f"\n{len(under)} under the gate: " + ", ".join(f"{s} {v:.2f}" for s, v in under))
print(f"{len(none)} with no candidate yet: " + ", ".join(none))
if APPLY: print(f"{chosen} keyframes filed")
