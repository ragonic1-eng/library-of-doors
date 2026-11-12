"""Bring a book's Aurie stills up to the likeness gate with the face-refine pass (LIKENESS.md rule 1, the Sandman's
tools/refine_batch.sh made general for any book).

    python -I tools/refine_shots.py <book> <shot-id> [more ids] [--min 0.40] [--n 2] [--who aurie]

For each shot it looks at every candidate drawn so far (kept ones, and the ones the gate set aside in
candidates/rejected/), scores them, and if none reaches the gate, first runs the face-restoring pass on the best one
(tools/face_restore.py, FaceFusion: local and free), then, if that is still under, asks `npm run gen -- refine` to redraw
ONLY the face from the real photographs (skipped with --no-refine). The best result is reported; nothing is approved here.
Written 2026-11-13: nine of the first 24 Coraline stills failed the gate on three fresh tries each.
"""
import glob, json, os, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
args = sys.argv[1:]
opt = lambda k, d: args[args.index(k) + 1] if k in args else d
MIN, N, WHO = float(opt("--min", "0.40")), int(opt("--n", "2")), opt("--who", "aurie")
skip = {args[i + 1] for i, a in enumerate(args) if a in ("--min", "--n", "--who")}
plain = [a for a in args if not a.startswith("--") and a not in skip]
book, ids = plain[0], plain[1:]
IMG = (".png", ".jpg", ".jpeg", ".webp")


def scores(files):
    if not files: return {}
    out = subprocess.run([sys.executable, "-I", os.path.join(ROOT, "tools", "face_score.py"), WHO, *files, "--json"], capture_output=True, text=True, cwd=ROOT).stdout
    try: rows = json.loads(out[out.index("["):])
    except Exception: return {}
    return {os.path.normpath(os.path.join(ROOT, r["file"])): r.get("score") for r in rows if not str(r.get("file", "")).startswith("--")}


report = []
for sid in ids:
    d = os.path.join(ROOT, "assets", "keyframes", book, sid, "candidates")
    files = [os.path.normpath(f) for f in glob.glob(os.path.join(d, "*")) + glob.glob(os.path.join(d, "rejected", "*")) if f.lower().endswith(IMG)]
    sc = {f: s for f, s in scores(files).items() if s is not None}
    if not sc:
        print(f"{sid}: no candidate with a readable face ({len(files)} files)"); report.append((sid, None, None)); continue
    best = max(sc, key=sc.get)
    print(f"{sid}: best so far {sc[best]:.3f}  {os.path.relpath(best, ROOT)}")
    if sc[best] < MIN:
        # First the face-restoring pass (FaceFusion: local, free, and the strongest: cor-1.1-well 0.39 to 0.66). It puts
        # her real face on the best picture so far, refuses a result where another face changed, and the restored
        # copy is kept beside the candidates as <name>-ff.png.
        subprocess.run([sys.executable, "-I", os.path.join(ROOT, "tools", "face_restore.py"), WHO, best], cwd=ROOT, capture_output=True, text=True)
        made = os.path.join(ROOT, "assets", "clips", book, "_ff", os.path.basename(best))
        if os.path.exists(made):
            kept = os.path.splitext(best)[0] + "-ff.png"
            os.replace(made, kept)
            sc.update({f: s for f, s in scores([kept]).items() if s is not None})
            best = max(sc, key=sc.get)
    if sc[best] < MIN and "--no-refine" not in args:
        base = [f for f in sc if "-face-v" not in os.path.basename(f) and not f.endswith("-ff.png")]
        src = max(base, key=sc.get) if base else best
        subprocess.run(f'npm run -s gen -- refine "{src}" {WHO} --n {N}', shell=True, cwd=os.path.join(ROOT, "app"))
        files = [os.path.normpath(f) for f in glob.glob(os.path.join(os.path.dirname(src), "*-face-v*")) if f.lower().endswith(IMG)]
        sc.update({f: s for f, s in scores(files).items() if s is not None})
        best = max(sc, key=sc.get)
    ok = sc[best] >= MIN
    print(f"   -> {'PASS' if ok else 'still under'} {sc[best]:.3f}  {os.path.relpath(best, ROOT)}")
    report.append((sid, sc[best], os.path.relpath(best, ROOT)))
print("\n" + "\n".join(f"{'ok ' if s is not None and s >= MIN else 'NO '} {sid}  {'' if s is None else f'{s:.3f}'}  {f or ''}" for sid, s, f in report))
