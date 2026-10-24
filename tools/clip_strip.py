"""Frame strip of a finished video for review, plus any camera cut the model added on its own.

    python -I tools/clip_strip.py <clip.mp4> <strip.jpg>

Writes eight frames side by side to <strip.jpg> and prints `cuts: none` or `cuts: 89@2.97s ...`: a jump between two
frames far bigger than motion (mean difference over 40 of 255). Video models sometimes cut to a new shot with a
stranger in it (4.3 and 5.4, 2026-10-24); a cut is a reason to look closely and, if the part before it is good, to trim.
"""
import sys

import cv2
import numpy as np

src, out = sys.argv[1], sys.argv[2]
cap = cv2.VideoCapture(src)
n, fps = int(cap.get(cv2.CAP_PROP_FRAME_COUNT)), cap.get(cv2.CAP_PROP_FPS) or 30
picks, frames, cuts, prev, i = set(np.linspace(0, n - 1, 8).astype(int)), [], [], None, 0
while True:
    ok, f = cap.read()
    if not ok:
        break
    g = cv2.resize(cv2.cvtColor(f, cv2.COLOR_BGR2GRAY), (160, 90)).astype(np.float32)
    if prev is not None and float(np.abs(g - prev).mean()) > 40:
        cuts.append(f"{i}@{i / fps:.2f}s")
    if i in picks:
        frames.append(cv2.resize(f, (320, 180)))
    prev, i = g, i + 1
cap.release()
cv2.imwrite(out, np.hstack(frames))
print("cuts: " + (" ".join(cuts) if cuts else "none"))
