"""Face-only edit for a face too small for a whole-picture edit (Aurie inside the sphere, about 45 px across).

    python -I tools/face_crop.py crop  <still.jpg> <out-dir>
    (cd app && node scripts/generate-images.mjs refine ../<out-dir>/<id>-crop.png aurie --n 2)
    python -I tools/face_crop.py paste <still.jpg> <out-dir> <out-dir>/<id>-crop-face-vN.png
    python -I tools/face_score.py aurie <out-dir>/<id>-face-vN.jpg

crop cuts a square round her face (found by resemblance, as face_restore does), five faces wide, enlarged to 1024.
The refine redraws only her face in it (about 6 fen a try). paste lines the new face up on the old one by the five
face points (the model zooms out and returns 16:9, so a plain resize leaves a ghost), matches its colour, and blends
a soft oval over the face alone: every other pixel of the picture is the original. still-1988-flash 0.33 to 0.42
(2026-11-05). Check the result by eye and with the score, as LIKENESS.md says, before publishing.
"""
import json, os, sys
import numpy as np, cv2
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "tools"))
import face_score as fs
import face_restore as fr

mode, still, outdir = sys.argv[1:4]
pid = os.path.splitext(os.path.basename(still))[0]
os.makedirs(outdir, exist_ok=True)
boxf = os.path.join(outdir, f"{pid}-box.json")

if mode == "crop":
    pos = fr.person_position("aurie", still)
    found = sorted(fs.faces(cv2.imread(still)), key=lambda f: f[2][0])
    x, y, w, h = [int(v) for v in found[pos][2][:4]]
    im = Image.open(still).convert("RGB")
    side = int(max(w, h) * 5)  # her head and shoulders, the sphere glass round her: enough for the model to read the light
    cx, cy = x + w // 2, y + h // 2
    L = max(0, min(im.width - side, cx - side // 2)); T = max(0, min(im.height - side, cy - side // 2))
    side = min(side, im.width, im.height)
    crop = im.crop((L, T, L + side, T + side)).resize((1024, 1024), Image.LANCZOS)
    crop.save(os.path.join(outdir, f"{pid}-crop.png"))
    json.dump({"box": [L, T, side], "face": [x, y, w, h], "pos": pos}, open(boxf, "w"))
    print(f"{pid}: face {w}x{h} at {x},{y}; crop {side}px at {L},{T} -> 1024")
else:
    # The model reframes the crop (zooms out, returns 16:9), so the new face is lined up on the old one by YuNet's five
    # points (eyes, nose, mouth corners) before a soft oval over the face alone is blended in.
    refined = sys.argv[4]
    b = json.load(open(boxf)); x, y, w, h = b["face"]
    def landmarks(img, near=None):
        fs.detector.setInputSize((img.shape[1], img.shape[0]))
        _, found = fs.detector.detect(img)
        if found is None: return None
        f = min(found, key=lambda r: (r[0] - near[0]) ** 2 + (r[1] - near[1]) ** 2) if near else max(found, key=lambda r: r[2])
        return np.float32(f[4:14]).reshape(5, 2)
    orig = cv2.imread(still); new = cv2.imread(refined)
    src, dst = landmarks(new), landmarks(orig, (x, y))
    M, _ = cv2.estimateAffinePartial2D(src, dst)
    warped = cv2.warpAffine(new, M, (orig.shape[1], orig.shape[0]), flags=cv2.INTER_AREA, borderMode=cv2.BORDER_REFLECT)
    mask = np.zeros(orig.shape[:2], np.float32)
    cv2.ellipse(mask, (int(x + w / 2), int(y + h * 0.55)), (int(w * 0.48), int(h * 0.58)), 0, 0, 360, 1.0, -1)
    mask = cv2.GaussianBlur(mask, (0, 0), max(1.5, w * 0.08))[..., None]
    # match the new face's colour and brightness to the old one inside the oval, so the seam does not show
    m = mask[..., 0] > 0.5
    for c in range(3):
        a, o = warped[..., c][m].astype(np.float32), orig[..., c][m].astype(np.float32)
        warped[..., c] = np.clip((warped[..., c] - a.mean()) / (a.std() + 1e-6) * o.std() + o.mean(), 0, 255)
    res = (warped * mask + orig * (1 - mask)).astype(np.uint8)
    out = os.path.join(outdir, f"{pid}-{os.path.splitext(os.path.basename(refined))[0].split('-crop-')[-1]}.jpg")
    cv2.imwrite(out, res, [cv2.IMWRITE_JPEG_QUALITY, 95])
    print(out)
