# Sphere scale check (owner rule 2026-10-23, repeated 2026-11-04): Aurie's glass sphere is one size everywhere,
# about 2 m across, taller than a standing man, with Aurie kneeling inside at true adult proportions.
# A vision model compares every shot with the approved master (assets/refs/sphere.png): the sphere against the
# people, Aurie's size inside it, and the cradle in the chalk circle. Exits 1 when a picture fails.
#   python -I tools/check_sphere.py [--book sandman] [--part 1] [--only id,id] [pictures...]
import base64, concurrent.futures as cf, io, json, os, re, shutil, subprocess, sys, urllib.request
from PIL import Image
ROOT = r"D:\Claude\Graphicnoval\EBOOK"
os.chdir(ROOT)
try:
    import imageio_ffmpeg; FF = imageio_ffmpeg.get_ffmpeg_exe()
except ImportError:
    FF = shutil.which("ffmpeg")

def env(name):
    for f in ("app/.env.local", ".env"):
        if os.path.exists(f):
            for l in open(f, encoding="utf-8"):
                if l.startswith(name + "="): return l.split("=", 1)[1].strip().strip('"')
    return os.environ.get(name)
KEY = os.environ.get("INFISTAR_API_KEY") or env("INFISTAR_API_KEY")
ORIGIN = "https://infistar.ai"
MODEL = "gemini-3-flash"

REF = "assets/refs/sphere.png"   # the approved master: the sphere about 2 m, Aurie kneeling inside at true size

PROMPT = """Picture 1 is the approved reference: a clear glass sphere about 2 metres across on a low black iron cradle in the
centre of a chalk circle, a little taller than the standing man beside it, with Aurie (long black hair, black gown)
kneeling inside, sitting back on her heels, her whole body from head to knees visible, her head about one seventh of
the sphere's height, a wide space of mist above her head.
Picture 2 is a shot from the same story. Judge picture 2 ONLY against picture 1, allowing for perspective (a person
nearer the camera looks bigger, one further away smaller). Return ONLY JSON:
{"sphere_visible": true ONLY if picture 2 itself shows a large clear glass ball like the one in picture 1 (whole or broken),
 "view": "outside" (the sphere is seen from outside), "inside" (the camera looks out from inside the glass) or "none",
 "broken": true if the glass is shattered,
 "sphere_vs_people": "same", "smaller" or "bigger" (the sphere's size against the people and furniture at its own
   distance, compared with picture 1), or "no people",
 "aurie": "same", "smaller", "bigger", "bust" (only head and shoulders or torso, no knees) or "absent"
   (Aurie's size inside the sphere compared with picture 1),
 "on_cradle_in_circle": true if the sphere stands on a low iron cradle inside a chalk circle on the floor,
 "note": "one short sentence on what is off, or empty"}"""

REF_IMG = None

def ask(img):
    global REF_IMG
    if REF_IMG is None: REF_IMG = frame(REF)[0]
    url = lambda b: {"type": "image_url", "image_url": {"url": "data:image/jpeg;base64," + base64.b64encode(b).decode()}}
    body = {"model": MODEL, "max_tokens": 600, "temperature": 0, "messages": [{"role": "user", "content": [
        {"type": "text", "text": "Picture 1:"}, url(REF_IMG), {"type": "text", "text": "Picture 2:"}, url(img),
        {"type": "text", "text": PROMPT}]}]}
    err = ""
    for _ in range(3):
        try:
            req = urllib.request.Request(f"{ORIGIN}/v1/chat/completions", data=json.dumps(body).encode(),
                                         headers={"Authorization": f"Bearer {KEY}", "Content-Type": "application/json"})
            t = json.load(urllib.request.urlopen(req, timeout=120))["choices"][0]["message"]["content"]
            return json.loads(t[t.index("{"):t.rindex("}") + 1])
        except Exception as e:
            err = str(e)
    return {"error": err[:120]}

def frame(path):
    if path.endswith(".mp4"):
        out = subprocess.run([FF, "-v", "error", "-ss", "1.5", "-i", path, "-frames:v", "1", "-f", "image2pipe", "-vcodec", "mjpeg", "-"], capture_output=True).stdout
        im = Image.open(io.BytesIO(out))
    else:
        im = Image.open(path)
    im = im.convert("RGB"); im.thumbnail((1280, 1280)); b = io.BytesIO(); im.save(b, "JPEG", quality=88)
    return b.getvalue(), im.size

def judge(path):
    m = ask(frame(path)[0])
    if "error" in m: return path, m, ["model failed: " + m["error"]]
    if m.get("sphere_visible") is not True or m.get("view") != "outside": return path, m, []
    issues = []
    if m.get("sphere_vs_people") in ("smaller", "bigger"): issues.append(f"sphere {m['sphere_vs_people']} than the 2 m reference against the people")
    if m.get("aurie") in ("smaller", "bigger"): issues.append(f"Aurie {m['aurie']} inside the sphere than in the reference")
    if m.get("aurie") == "bust": issues.append("Aurie shown as a bust, not kneeling with knees visible")
    if m.get("on_cradle_in_circle") is False and not m.get("broken"): issues.append("sphere not on its cradle in the chalk circle")
    if issues and m.get("note"): issues.append(m["note"])
    return path, m, issues

def pictures(book, only, part=None):
    b = json.load(open(f"app/src/content/books/{book}/book.json", encoding="utf-8")); seen = []
    for sid, s in b["scenes"].items():
        if part and not sid.startswith(part + "."): continue
        for x in s.get("beats", []) + [a for c in s.get("choices", []) for a in c.get("aftermath", [])]:
            name = x.get("still") or x.get("clip")
            if not name or name in seen or (only and name not in only): continue
            seen.append(name)
    base = f"app/public/clips/{book}"
    out = []
    for n in seen:
        for p in (f"{base}/{n}.mp4", f"{base}/stills/{n}.jpg", f"{base}/stills/{n}.png", f"{base}/stills/{n}.webp"):
            if os.path.exists(p): out.append(p); break
    return out

if __name__ == "__main__":
    a = sys.argv[1:]; book = "sandman"; only = None
    if "--book" in a: i = a.index("--book"); book = a[i + 1]; del a[i:i + 2]
    if "--only" in a: i = a.index("--only"); only = set(a[i + 1].split(",")); del a[i:i + 2]
    if "--part" in a: i = a.index("--part"); part = a[i + 1]; del a[i:i + 2]
    else: part = None
    files = a or pictures(book, only, part)
    report, bad = [], 0
    with cf.ThreadPoolExecutor(6) as ex:
        for path, m, issues in ex.map(judge, files):
            report.append({"picture": path, "marks": m, "issues": issues})
            if (m.get("sphere_visible") and m.get("view") == "outside") or issues:
                print(("FAIL " if issues else "ok   ") + os.path.basename(path), "|", "; ".join(issues))
            bad += bool(issues)
    os.makedirs("audit", exist_ok=True)
    json.dump(report, open(f"audit/sphere-check-{book}.json", "w", encoding="utf-8"), indent=1)
    print(f"{bad} of {len(files)} pictures fail the sphere scale")
    sys.exit(1 if bad else 0)
