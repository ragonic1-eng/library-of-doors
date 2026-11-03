"""Bring sound files to one loudness each, so the player's mix (Player.tsx levels) holds for every file.

    tools/venv/Scripts/python tools/level_audio.py [--book sandman|neverwhere] [--kind lines|music|ambience] [--dry]

Targets (sound audit, 2026-11-03; tools/audit_sound.py checks the result):
  narration lines  -20 LUFS   (they ranged -29 to -18: some lines played half as loud as others)
  music beds       -20 LUFS   (the player plays them 8 LU under the voice, 18 LU under while someone speaks)
  ambience beds    -28.5 LUFS
Peaks are held under -1.5 dBFS by a limiter. A file already within 0.3 LU of its target is left as it is.
The first time a file is changed, its original is kept in assets/audio/prelevel/<book>/<kind>/.
"""
import math, os, shutil, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np
import pyloudnorm as pyln
import imageio_ffmpeg

sys.stdout.reconfigure(encoding="utf-8", errors="replace")
ROOT = Path(__file__).resolve().parents[1]
FF = imageio_ffmpeg.get_ffmpeg_exe()
TARGET = {"lines": -20.0, "music": -20.0, "ambience": -28.5}
BITRATE = {"lines": "96k", "music": "128k", "ambience": "128k"}
TOLERANCE = 0.3

def loudness(path):
    raw = subprocess.run([FF, "-v", "error", "-i", str(path), "-ac", "1", "-ar", "48000", "-f", "f32le", "-"], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, dtype=np.float32)
    if len(x) < 48000 * 0.45: x = np.concatenate([x, np.zeros(24000, dtype=np.float32)])
    return pyln.Meter(48000).integrated_loudness(x)

def level_file(path, target, bitrate="128k", backup=None):
    """Gain the file to `target` LUFS with a -1.5 dBFS limiter. Returns (before, after) or None when it was already right."""
    path = Path(path)
    before = loudness(path)
    if not math.isfinite(before) or abs(before - target) <= TOLERANCE: return None
    if backup is not None and not backup.exists():
        backup.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(path, backup)
    gain = target - before
    tmp = path.with_suffix(".lvl.mp3")
    # stereo files stay stereo; the limiter only touches the few peaks a big lift would push past -1.5 dBFS
    subprocess.run([FF, "-y", "-v", "error", "-i", str(path), "-af", f"volume={gain:.2f}dB,alimiter=limit=0.84:attack=3:release=60:level=disabled",
                    "-codec:a", "libmp3lame", "-b:a", bitrate, str(tmp)], check=True)
    os.replace(tmp, path)
    return before, loudness(path)

def main():
    a = sys.argv[1:]
    books = [a[a.index("--book") + 1]] if "--book" in a else ["sandman", "neverwhere"]
    kinds = [a[a.index("--kind") + 1]] if "--kind" in a else ["lines", "music", "ambience"]
    dry = "--dry" in a
    for b in books:
        for k in kinds:
            files = sorted((ROOT / "app/public/clips" / b / "audio" / k).glob("*.mp3"))
            def one(p):
                if dry:
                    v = loudness(p)
                    return p, (v, v) if abs(v - TARGET[k]) > TOLERANCE else None
                return p, level_file(p, TARGET[k], BITRATE[k], ROOT / "assets/audio/prelevel" / b / k / p.name)
            changed = 0
            with ThreadPoolExecutor(max_workers=8) as pool:
                for p, r in pool.map(one, files):
                    if r:
                        changed += 1
                        if k != "lines" or dry: print(f"  {b}/{k}/{p.stem}: {r[0]:.1f} -> {r[1]:.1f} LUFS")
            print(f"{b} {k}: {changed} of {len(files)} {'need levelling' if dry else 'levelled'} to {TARGET[k]:.0f} LUFS", flush=True)

if __name__ == "__main__":
    main()
