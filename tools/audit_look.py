"""Look audit: Aurie's hair and look in every made still of a book she is in.

    BOOK_ID=coraline python -I tools/audit_look.py [--only id,id] [--force]
    BOOK_ID=coraline python -I tools/audit_look.py --file <candidate.png> --as <shot id>     (one candidate, before publishing)

The likeness audit (tools/audit_likeness.py) measures her FACE against her photographs and nothing else. Owner,
2026-11-22: "Another aurie face caught inconsistent": cor-1.3-door-ajar passed at 0.44 with her hair tied up in a bun,
and by eye read as another woman; three more stills had her hair tied back, brown or wavy. The cast record locks it
(production/coraline-cast.json): "her own hair, long, straight and black, worn loose well past her shoulders".

For every still whose shot lists Aurie, a vision model on the gateway is told where she stands (the shot's staging) and
what she wears, and answers fixed true/false questions about her hair, and about her face when it shows. A question
fails only when two different models both say false (one judge alone is overruled, as in the reply check); a picture
with a failing question is a FAIL unless the owner accepted it in production/likeness-waivers.json under
"<picture>:aurie-look". Answers are kept by file size and time in audit/look-<book>.json, so a rerun asks only about
changed pictures. check-story reads that file and refuses a stale, missing or failing audit, like the likeness gate.
The judges are a ranked line (models leave the gateway without notice: "gemini-3-flash" was gone on 2026-11-22).
"""
import base64, concurrent.futures as cf, io, json, os, sys, time, urllib.request

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.stdout.reconfigure(encoding="utf-8", errors="replace")
BOOK = os.environ.get("BOOK_ID", "coraline")
MEDIA = os.path.join(ROOT, "app", "public", "clips", BOOK, "stills")
OUT = os.path.join(ROOT, "audit", f"look-{BOOK}.json")
SHOTS = os.path.join(ROOT, "app", "src", "content", "books", BOOK, "shots.json")
CAST = os.path.join(ROOT, "production", f"{BOOK}-cast.json")
# Measured 2026-11-22 on the native route with two pictures: 3.5 Flash 13 s, 3.8 Flash 15 s, 3.1 Flash Lite 20 s.
MODELS = [m.strip() for m in os.environ.get("MODEL_LOOK", "gemini-3.5-flash,gemini-3.8-flash,gemini-3.1-flash-lite").split(",") if m.strip()]
args = sys.argv[1:]
ONLY = set(args[args.index("--only") + 1].split(",")) if "--only" in args else None
FORCE = "--force" in args
VERSION = 1  # of the questions: raising it asks every picture again


def env(name):
    if os.environ.get(name): return os.environ[name]
    for f in (os.path.join(ROOT, "app", ".env.local"), os.path.join(ROOT, ".env")):
        if os.path.exists(f):
            for l in open(f, encoding="utf-8"):
                if l.startswith(name + "="): return l.split("=", 1)[1].strip().strip('"')
    return ""


KEY = env("INFISTAR_API_KEY")
ORIGIN = (env("INFISTAR_BASE_URL") or "https://infistar.ai/v1").rstrip("/").removesuffix("/v1")

# The hair questions. Each is true when her hair is as the cast record locks it; null only when it truly cannot be seen.
HAIR = ["hair_loose", "hair_long", "hair_black", "hair_straight"]
FACE = ["east_asian_woman", "adult_in_thirties"]
QUESTIONS = """This is a film still. One woman in it is the heroine, AURIE. Find her from this note on where she is and what she wears:
{who}
Look ONLY at her (never at another woman in the picture) and answer each question with true, false or null. Be strict: when in doubt between true and false, answer false. Use null only where the thing truly cannot be seen. Reply with ONLY a JSON object with exactly these keys:
"in_picture": is she in the picture at all (her head or hair visible)?
"hair_seen": can her hair be seen well enough to judge its length, colour and whether it is tied? (A hood pulled up over it, a tiny far-off figure, or near-total darkness: false.)
"hair_loose": is her hair worn loose and down, hanging freely (true)? Tied back, a ponytail, a bun, a plait, pinned or clipped up, or gathered at the nape so that it leaves her neck or ears bare: false.
"hair_long": does her hair hang well past her shoulders, at least to her shoulder blades or her chest (true)? Ending at the shoulders or the collar, a bob, or shorter: false.
"hair_black": is her hair black (true)? Brown, chestnut, auburn, reddish, or any hair that reads clearly brown in this light: false.
"hair_straight": is her hair straight, at most a little untidy or windblown (true)? Clearly wavy, curly or permed along its length: false.
"face_seen": is her face visible enough to judge who she is (front, three-quarter or clear profile)? From behind or too small: false.
"east_asian_woman": if her face is seen: does she look East Asian (true)? A woman who reads as European or of another origin: false. If her face is not seen: null.
"adult_in_thirties": if her face is seen: does she look like a grown woman of about thirty to forty (true)? A teenager, a girl, or clearly older than fifty: false. If her face is not seen: null.
"note": one short sentence on what is off about her hair or look, or "" if nothing."""


def jpeg(path):
    im = Image.open(path).convert("RGB"); im.thumbnail((1376, 1376)); b = io.BytesIO(); im.save(b, "JPEG", quality=88)
    return base64.b64encode(b.getvalue()).decode()


def ask(model, picture, who):
    body = {"contents": [{"role": "user", "parts": [{"inlineData": {"mimeType": "image/jpeg", "data": picture}}, {"text": QUESTIONS.format(who=who)}]}],
            "generationConfig": {"temperature": 0}}
    req = urllib.request.Request(f"{ORIGIN}/v1beta/models/{model}:generateContent", data=json.dumps(body).encode(),
                                 headers={"Authorization": f"Bearer {KEY}", "Content-Type": "application/json"})
    j = json.load(urllib.request.urlopen(req, timeout=90))
    t = "".join(p.get("text", "") for p in (j.get("candidates") or [{}])[0].get("content", {}).get("parts", []))
    return json.loads(t[t.index("{"):t.rindex("}") + 1])


def judges(picture, who, skip=()):
    """The first model on the line that answers (not one in `skip`): (model, answers), or (None, error)."""
    err = "no model left"
    for m in MODELS:
        if m in skip: continue
        for attempt in range(2):
            try:
                return m, ask(m, picture, who)
            except Exception as e:  # a gone channel, a timeout, an answer that is not JSON: the next try, then the next model
                err = f"{m}: {str(e)[:100]}"; time.sleep(2)
    return None, err


def failed(v):
    """The questions this judge answered false, of those that count for what it could see."""
    if not isinstance(v, dict) or v.get("in_picture") is False: return []
    out = [k for k in HAIR if v.get("hair_seen") is not False and v.get(k) is False]
    return out + [k for k in FACE if v.get("face_seen") is True and v.get(k) is False]


shots = json.load(open(SHOTS, encoding="utf-8"))["shots"]
cast = json.load(open(CAST, encoding="utf-8"))["characters"] if os.path.exists(CAST) else {}
waivers = json.load(open(os.path.join(ROOT, "production", "likeness-waivers.json"), encoding="utf-8")) if os.path.exists(os.path.join(ROOT, "production", "likeness-waivers.json")) else {}
old = {}
if os.path.exists(OUT):
    prev = json.load(open(OUT, encoding="utf-8"))
    if prev.get("version") == VERSION: old = {r["id"]: r for r in prev.get("pictures", [])}


def who_text(sid, sh):
    dream = "aurie-dream" in sh["cast"] and "aurie" not in sh["cast"]
    look = next((l["look"] for l in cast.get("aurie", {}).get("looks", []) if l.get("key") == sh.get("lookKey")), None)
    wears = "a long black high-collared gown" if dream or not look else look
    return f"- Where she is: {sh.get('staging') or sh.get('keyframe')}\n- The picture: {sh.get('keyframe')}\n- She wears: {wears}"


def judge(row, p, sh):
    """Ask about one still; fills the row in place."""
    sid = row["id"]
    picture, who = jpeg(p), who_text(sid, sh)
    m1, v1 = judges(picture, who)
    if m1 is None:
        row.update(verdict="not asked yet", error=v1); print(f"  ?     {sid:24} no judge answered ({v1})"); return
    row["first"] = {"model": m1, **v1}
    f1 = failed(v1)
    if f1:
        # A second, different judge: a question fails only when both say false.
        m2, v2 = judges(picture, who, skip=(m1,))
        if m2 is None: row["second"] = {"error": v2}; both = f1  # nobody to overrule the first: its verdict stands
        else: row["second"] = {"model": m2, **v2}; both = [k for k in f1 if k in failed(v2)]
        row["failed"] = both
        if len(both) < len(f1): row["overruled"] = [k for k in f1 if k not in both]
    else:
        row["failed"] = []
    key = f"{sid}:aurie-look"
    if v1.get("in_picture") is False: row["verdict"] = "not in it"
    elif row["failed"]: row["verdict"] = f"waived ({waivers[key].get('by', '?')})" if key in waivers else "FAIL"
    elif v1.get("hair_seen") is False: row["verdict"] = "hair not seen"
    else: row["verdict"] = "pass"
    print(f"  {row['verdict'][:5]:5} {sid:24} {', '.join(row['failed'])}{'  (' + v1.get('note', '') + ')' if row['failed'] and v1.get('note') else ''}")


def save():
    json.dump({"book": BOOK, "version": VERSION, "models": MODELS, "pictures": rows}, open(OUT, "w", encoding="utf-8"), indent=1, ensure_ascii=False)


# A candidate, asked about before it is published:  --file <picture> --as <shot id>  (prints the verdict, keeps nothing).
if "--file" in args:
    trial = {"id": args[args.index("--as") + 1]}
    judge(trial, args[args.index("--file") + 1], shots[trial["id"]])
    print(json.dumps({k: trial.get(k) for k in ("verdict", "failed", "overruled")}, ensure_ascii=False))
    sys.exit(1 if trial.get("verdict") in ("FAIL", "not asked yet") else 0)

rows, todo = [], []
for sid, sh in shots.items():
    if sh.get("kind") != "still" or not any(c in ("aurie", "aurie-dream") for c in sh.get("cast") or []): continue
    p = os.path.join(MEDIA, f"{sid}.jpg")
    if not os.path.exists(p): continue
    st = os.stat(p); stamp = f"{st.st_size}:{int(st.st_mtime)}"
    row = {"id": sid, "file": os.path.relpath(p, ROOT).replace("\\", "/"), "stamp": stamp, "scene": sh.get("scene")}
    was = old.get(sid)
    kept = was and was.get("stamp") == stamp and "verdict" in was and not was["verdict"].startswith("not asked")
    if kept and not FORCE and not (ONLY and sid in ONLY): rows.append(was); continue
    if ONLY and sid not in ONLY: rows.append(was if kept else {**row, "verdict": "not asked yet"}); continue
    row["verdict"] = "not asked yet"
    rows.append(row); todo.append((row, p, sh))

# Three at a time: the gateway slows when many are asked at once (2026-11-22: 13 to 30 s each for eight together).
os.makedirs(os.path.dirname(OUT), exist_ok=True)
with cf.ThreadPoolExecutor(3) as pool:
    for _ in cf.as_completed([pool.submit(judge, *t) for t in todo]): save()  # written as it goes: a run cut off keeps what it has learned

save()
bad = [r for r in rows if r["verdict"] == "FAIL"]
waiting = [r for r in rows if r["verdict"].startswith("not asked")]
print(f"aurie's look: {len(rows)} stills, {sum(r['verdict'] == 'pass' for r in rows)} pass, {len(bad)} FAIL"
      f" ({sum(r['verdict'].startswith('waived') for r in rows)} waived, {sum(r['verdict'] in ('hair not seen', 'not in it') for r in rows)} not judged, {len(waiting)} not asked yet)")
for r in bad: print(f"  FAIL  {r['id']:24} {', '.join(r['failed'])}  at {r.get('scene')}")
sys.exit(1 if bad or waiting else 0)
