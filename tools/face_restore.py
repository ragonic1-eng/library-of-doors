"""Face-restoring pass: put the real face back onto every frame of a clip with FaceFusion (local, free).

    tools/venv/Scripts/python tools/face_restore.py aurie|alex <clip.mp4> [more clips] [--apply]

Video models drift a face even from a perfect first frame (LIKENESS.md). For each clip this finds, in the first
frame, the face that belongs to the person (so in a shot with Burgess or Paul only Aurie or Alex is touched),
runs FaceFusion's face swapper with the person's real photos as the source, and scores the clip before and after
with tools/face_score.py. The restored clip is written to assets/clips/<book>/_ff/; with --apply it also replaces
the published clip in app/public, but only when the person's likeness improved. FaceFusion lives in
tools/facefusion with its own environment tools/venv-ff (OpenRAIL-AS licence: used only for the owner's and his
wife's own faces, with consent).
"""
import os, sys, json, shutil, subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FF_DIR = os.path.join(ROOT, "tools", "facefusion")
FF_PY = os.path.join(ROOT, "tools", "venv-ff", "Scripts", "python.exe")
# Each book keeps its own restored clips; the book is read from the clip's path (assets/clips/<book>/...).
OUT_OF = lambda book: os.path.join(ROOT, "assets", "clips", book, "_ff")
PUBLIC_OF = lambda book: os.path.join(ROOT, "app", "public", "clips", book)
# Any book that has a folder under app/src/content/books (Coraline joined 2026-11-13: its clips were being filed under
# the Sandman, where nw-clips never looks for the restored copy); a path naming none of them is the Sandman's, as before.
BOOKS = [b for b in sorted(os.listdir(os.path.join(ROOT, "app", "src", "content", "books"))) if b != "sandman"]
book_of = lambda clip: next((b for b in BOOKS if os.sep + b + os.sep in os.path.abspath(clip)), "sandman")
SOURCES = {
    "aurie": ["characters/dream/photo-4.jpg", "characters/dream/photo-6.jpg", "characters/dream/photo-9.jpg", "characters/dream/photo-11.jpg", "characters/dream/photo-12.jpg", "characters/dream/photo-13.jpg", "characters/dream/photo-14.jpg", "characters/dream/photo-16.jpg", "characters/dream/photo-18.jpg"],
    "alex": ["characters/alex/photo.jpg", "characters/alex/photo-2.jpg", "characters/alex/face.jpg", "characters/alex/photo-7.jpg", "characters/alex/photo-8.jpg", "characters/alex/photo-9.jpg"],
}
# Clips the pass must never touch. It breaks a face that differs from every source photo in a way it cannot
# draw: Alex without his glasses (all his photos wear them, so a ghost outline of glasses was painted on his
# face like a scar), or a hand across the face. Check these by eye; the likeness score cannot see them.
NO_RESTORE = {"1.4b-A", "1.5d-B"}
# The same fault, found from the shot list so a new shot cannot slip through: 1.5d-B ("spectacles on the bedside
# table") came out of the pass at 0.45 with a faint glasses outline drawn round his shut eyes (2026-11-05).
GLASSES_OFF = r"(spectacles|glasses) (are )?(off|on the (bedside |side )?table|in his hand|folded)|without (his )?(spectacles|glasses)|no (spectacles|glasses)"


def glasses_off(clip):
    import re
    try:
        d = json.load(open(os.path.join(ROOT, "production", "ep1-shots.json"), encoding="utf-8"))
    except OSError:
        return False
    shots = d["shots"] if isinstance(d, dict) and "shots" in d else d
    s = next((x for x in (shots if isinstance(shots, list) else shots.values()) if x.get("id") == os.path.splitext(os.path.basename(clip))[0]), {})
    txt = ((s.get("keyframe") or {}).get("prompt") or s.get("prompt") or "") + " " + (s.get("motion") or "")
    return bool(re.search(GLASSES_OFF, txt, re.I))
sys.path.insert(0, os.path.join(ROOT, "tools"))
import face_score as fs  # noqa: E402  (same detector and recogniser as the likeness checks)


def score(who, path):
    r = fs.score_file(path, fs.ref_features(who))
    return r.get("score"), r.get("worst", r.get("score"))


def resemblances(who, clip):
    """How much each face in the first frame, counted from the left, already looks like the person."""
    import cv2
    if clip.lower().endswith((".png", ".jpg", ".jpeg", ".webp")):
        frame = cv2.imread(clip); ok = frame is not None
    else:
        cap = cv2.VideoCapture(clip); ok, frame = cap.read(); cap.release()
    if not ok:
        return []
    found = sorted(fs.faces(frame), key=lambda f: f[2][0])  # left to right, as FaceFusion's left-right order (sizes can tie)
    refs = fs.ref_features(who)
    return [float(sum(fs.recognizer.match(r, feat, fs.cv2.FaceRecognizerSF_FR_COSINE) for r in refs) / len(refs)) for feat, _, _ in found]


def person_position(who, clip):
    """Place (counted from the left) of the person's face in the first frame, or None when no face is theirs."""
    best, best_sim = None, 0.20  # below this, none of the faces is the person
    for rank, sim in enumerate(resemblances(who, clip)):
        if sim > best_sim:
            best, best_sim = rank, sim
    return best


def other_faces_changed(before, after, pos):
    """Why the swap touched the wrong face, or None. Faces are matched by where they sit in the first frame."""
    import cv2
    def first(p):
        if p.lower().endswith((".png", ".jpg", ".jpeg", ".webp")):
            frame = cv2.imread(p); ok = frame is not None  # VideoCapture cannot open every still (PNG)
        else:
            cap = cv2.VideoCapture(p); ok, frame = cap.read(); cap.release()
        return sorted(fs.faces(frame), key=lambda f: f[2][0]) if ok else []
    b, a = first(before), first(after)
    if not b or not a:
        return None
    centre = lambda f: (f[2][0] + f[2][2] / 2, f[2][1] + f[2][3] / 2)
    for i, fb in enumerate(b):
        cx, cy = centre(fb)
        fa = min(a, key=lambda f: (centre(f)[0] - cx) ** 2 + (centre(f)[1] - cy) ** 2)
        if ((centre(fa)[0] - cx) ** 2 + (centre(fa)[1] - cy) ** 2) ** 0.5 > max(20, fb[1] * 0.6):
            continue  # this face is not found again at its place (turned, covered): nothing to compare
        same = float(fs.recognizer.match(fb[0], fa[0], fs.cv2.FaceRecognizerSF_FR_COSINE))
        if i != pos and same < 0.75:
            return f"face #{i + 1} at x={int(fb[2][0])} (not the chosen one) changed (similarity {same:.2f})"
        if i == pos and same > 0.97:
            return f"the chosen face #{i + 1} at x={int(fb[2][0])} did not change: the swap landed elsewhere"
    return None


def restore(who, clip, apply):
    name = os.path.basename(clip)
    if os.path.splitext(name)[0] in NO_RESTORE:
        print(f"{name}: on the no-restore list (see NO_RESTORE), skipped"); return
    if who == "alex" and glasses_off(clip) and "--force" not in sys.argv:
        print(f"{name}: Alex's glasses are off in this shot; the pass paints ghost glasses on him (see GLASSES_OFF), skipped"); return
    # A clip already restored by hand from a newer take is listed in _ff/.skip, so a queued pass never overwrites it.
    skip = os.path.join(OUT_OF(book_of(clip)), ".skip")
    if "--force" not in sys.argv and os.path.exists(skip) and os.path.splitext(name)[0] in open(skip, encoding="utf-8").read().split():
        print(f"{name}: listed in {os.path.relpath(skip, ROOT)}, skipped"); return
    # --face N names the face by place, counted from the LEFT (1 = leftmost), when the person's face is too unlike them to be found by
    # resemblance, which is exactly when it most needs restoring (still-paul-sings, Alex at 0.15, 2026-11-04).
    forced = next((int(a.split("=", 1)[1]) - 1 for a in sys.argv if a.startswith("--face=")), None)
    pos = forced if forced is not None else person_position(who, clip)
    if pos is None:
        import cv2
        cap = cv2.VideoCapture(clip); ok, frame = cap.read(); cap.release()
        found = sorted(fs.faces(frame), key=lambda f: f[2][0]) if ok else []
        print(f"{name}: no {who} face found by resemblance; faces from the left: " + ", ".join(f"#{i + 1} {int(f[1])}px at x={int(f[2][0])}" for i, f in enumerate(found)) + "  (rerun with --face=N)"); return
    # The chosen face must not be a stranger next to the person: still-boy-dragged (10-24) got Aurie's face on Burgess
    # (0.19 before) while her own face, already 0.36, was left; the swap "improved" the score and Burgess looked like her
    # for two weeks (owner, 2026-11-07). A swap may only land on a face at least as like the person as any other.
    sims = resemblances(who, clip)
    if pos < len(sims) and max(sims) > sims[pos] + 0.10 and "--wrong-face-ok" not in sys.argv:
        likest = sims.index(max(sims))
        print(f"{name}: REFUSED: face #{pos + 1} looks like {who} {sims[pos]:.2f}, but face #{likest + 1} already {max(sims):.2f}; "
              f"that is probably {who} (--face={likest + 1})"); return
    book = book_of(clip)
    os.makedirs(OUT_OF(book), exist_ok=True)
    out = os.path.join(OUT_OF(book), name)
    env = {**os.environ, "PATH": os.path.join(FF_DIR, "bin") + os.pathsep + os.environ["PATH"]}
    cmd = [FF_PY, "facefusion.py", "headless-run", "--processors", "face_swapper",
           "--source-paths", *[os.path.join(ROOT, s) for s in SOURCES[who]],
           "--target-path", os.path.abspath(clip), "--output-path", out,
           "--face-selector-mode", "reference", "--reference-frame-number", "0", "--reference-face-position", str(pos),
           "--face-selector-order", "left-right", "--execution-thread-count", "8", "--output-video-quality", "90"] + os.environ.get("FF_EXTRA", "").split()  # e.g. FF_EXTRA="--reference-face-distance 1.0" to follow a face that drifts far in a clip
    r = subprocess.run(cmd, cwd=FF_DIR, env=env, capture_output=True, text=True, timeout=int(os.environ.get("FF_TIMEOUT", "1800")))  # raise it when the PC is busy
    if not os.path.exists(out):
        print(f"{name}: FaceFusion failed: {(r.stdout + r.stderr)[-200:]}"); return
    (b_avg, b_worst), (a_avg, a_worst) = score(who, clip), score(who, out)
    # A worst frame under 0.1 is a frame with no readable face (a tiny or turned figure): it cannot veto a clear gain.
    better = (a_avg or 0) > (b_avg or 0) + 0.03 and ((a_worst or 0) >= (b_worst or 0) - 0.02 or (b_worst or 0) < 0.1)
    verdict = "improved" if better else "not better, original kept"
    # The score takes the best-matching face, so a swap onto the WRONG person raises it too: still-siege-alex put Alex's
    # face on Paul and scored 0.53 (2026-11-05; FaceFusion and our detector ranked two near-equal faces differently).
    # So every other face in the first frame must come through unchanged, and the chosen one must have changed.
    touched = other_faces_changed(clip, out, pos)
    if touched:
        better, verdict = False, f"REJECTED: {touched}; original kept (try --face=N)"
    print(f"{name}: {who} face #{pos + 1}; likeness {b_avg:.2f} (worst {b_worst:.2f}) -> {a_avg:.2f} (worst {a_worst:.2f}): {verdict}", flush=True)
    if better and apply:
        pub = os.path.join(PUBLIC_OF(book), *(["react"] if os.sep + "react" + os.sep in os.path.abspath(clip) else []), name)
        if os.path.exists(pub):
            shutil.copyfile(out, pub); print(f"   published {os.path.relpath(pub, ROOT)}")


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if len(args) < 2 or args[0] not in SOURCES:
        sys.exit(__doc__)
    for c in args[1:]:
        restore(args[0], c, "--apply" in sys.argv)
