"""Sound audit: measure every bed, effect and narrated line, then check the mix the player actually makes.

    tools/venv/Scripts/python tools/audit_sound.py [--book sandman|neverwhere|coraline] [--lines N]

The player's levels (MUSIC_VOLUME, DUCK_VOLUME, AMB_VOLUME, AMB_DUCK, SFX_VOLUME) are read from Player.tsx, so the
check follows any change there. Loudness is EBU R128 integrated loudness (LUFS) via pyloudnorm.
Writes audit/sound-audit.json and exits 1 when a rule fails.

Rules (owner, 2026-11-03: "BGM no louder than the voice-over"):
  S1  music under a voice (ducked) sits at least 18 LU below the narration
  S2  music between lines (full bed) sits at least 6 LU below the narration: never as loud as the voice
  S3  ambience under a voice sits at least 20 LU below the narration; between lines at least 10 LU below
  S4  a sound effect's loudest second is no more than 3 LU above the narration
  S5  every music bed is within 2 LU of the others' median, every ambience within 3 LU (no jumps between scenes)
  S6  every music bed is at least 55 s long, so a scene does not hear the same short loop over and over
  S7  every scene names music and ambience, and every file it names exists
"""
import json, math, os, random, re, subprocess, sys
from pathlib import Path
import numpy as np
import pyloudnorm as pyln
import imageio_ffmpeg

sys.stdout.reconfigure(encoding="utf-8", errors="replace")
ROOT = Path(__file__).resolve().parents[1]
APP = ROOT / "app"
FF = imageio_ffmpeg.get_ffmpeg_exe()
SR = 48000
METER = pyln.Meter(SR)
CACHE = ROOT / "audit" / "sound-levels.cache.json"
TOL = 0.3  # level_audio.py leaves a file this close to its target alone

def arg(name, default):
    a = sys.argv[1:]
    return a[a.index(name) + 1] if name in a else default

def player_levels():
    src = (APP / "src/components/Player.tsx").read_text(encoding="utf-8")
    get = lambda k: float(re.search(rf"const {k} = ([0-9.]+)", src).group(1))
    return {k: get(k) for k in ("MUSIC_VOLUME", "DUCK_VOLUME", "AMB_VOLUME", "AMB_DUCK", "SFX_VOLUME")}

def decode(path):
    raw = subprocess.run([FF, "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32)

def measure(path, cache):
    key = f"{path}|{path.stat().st_mtime_ns}"
    if key in cache: return cache[key]
    x = decode(path)
    dur = len(x) / SR
    if dur < 0.45: x = np.concatenate([x, np.zeros(int(SR * 0.5))])  # the meter needs 400 ms
    lufs = METER.integrated_loudness(x)
    # loudest one-second window (momentary peak), for effects
    w = SR
    if len(x) > w:
        c = np.concatenate([[0.0], np.cumsum(x.astype(np.float64) ** 2)])
        sq = (c[w:] - c[:-w])[:: SR // 10] / w
        loud1 = 10 * math.log10(max(sq.max(), 1e-12)) - 0.691
    else:
        loud1 = lufs
    out = {"lufs": round(lufs, 1) if math.isfinite(lufs) else -99, "loudest_1s": round(loud1, 1), "seconds": round(dur, 1)}
    cache[key] = out
    return out

def db(g): return 20 * math.log10(g)

VOICE_TARGET = -20.4  # LUFS: where level_audio.py puts every narration line (both recorded books measure -20.4)

def main():
    books = [arg("--book", None)] if "--book" in sys.argv else ["sandman", "neverwhere", "coraline"]
    n_lines = int(arg("--lines", "150"))
    lv = player_levels()
    cache = json.loads(CACHE.read_text()) if CACHE.exists() else {}
    report, fails, warns = {"player": lv, "books": {}}, [], []
    for b in books:
        media = APP / "public/clips" / b / "audio"
        book = json.loads((APP / "src/content/books" / b / "book.json").read_text(encoding="utf-8"))
        lines = sorted((media / "lines").glob("*.mp3"))
        random.seed(7)
        sample = random.sample(lines, min(n_lines, len(lines)))
        narr = [measure(p, cache)["lufs"] for p in sample]
        narr = [v for v in narr if v > -60]
        # A book with no recorded narration yet (Coraline, 2026-11-12: unvoiced until its words are signed off) is
        # measured against the level every narration is made at, so its music and room tones are still checked.
        unvoiced = not narr
        voice = VOICE_TARGET if unvoiced else float(np.median(narr))
        kinds = {k: {p.stem: measure(p, cache) for p in sorted((media / k).glob("*.mp3"))} for k in ("music", "ambience", "sfx")}
        CACHE.write_text(json.dumps(cache))
        mus_med = float(np.median([v["lufs"] for v in kinds["music"].values()]))
        amb_med = float(np.median([v["lufs"] for v in kinds["ambience"].values()]))
        rows = []
        def check(rule, name, ok, detail):
            rows.append({"rule": rule, "file": name, "ok": bool(ok), "detail": detail})
            if not ok: fails.append(f"{b} {rule} {name}: {detail}")
        for k, v in kinds["music"].items():
            ducked = v["lufs"] + db(lv["DUCK_VOLUME"]); full = v["lufs"] + db(lv["MUSIC_VOLUME"])
            check("S1", f"music/{k}", voice - ducked >= 18 - TOL, f"under a voice {voice - ducked:.1f} LU below the narration")
            check("S2", f"music/{k}", voice - full >= 6 - TOL, f"between lines {voice - full:.1f} LU below the narration")
            check("S5", f"music/{k}", abs(v["lufs"] - mus_med) <= 2, f"{v['lufs']:+.1f} LUFS vs median {mus_med:.1f}")
            check("S6", f"music/{k}", v["seconds"] >= 55, f"{v['seconds']} s long")
        for k, v in kinds["ambience"].items():
            ducked = v["lufs"] + db(lv["AMB_DUCK"]); full = v["lufs"] + db(lv["AMB_VOLUME"])
            check("S3", f"ambience/{k}", voice - ducked >= 20 - TOL and voice - full >= 10 - TOL, f"under a voice {voice - ducked:.1f} LU, between lines {voice - full:.1f} LU below")
            check("S5", f"ambience/{k}", abs(v["lufs"] - amb_med) <= 3, f"{v['lufs']:+.1f} LUFS vs median {amb_med:.1f}")
        for k, v in kinds["sfx"].items():
            peak = v["loudest_1s"] + db(lv["SFX_VOLUME"])
            check("S4", f"sfx/{k}", peak - voice <= 3, f"loudest second {peak - voice:+.1f} LU vs the narration")
        # S7: every scene names music and ambience that exist
        for sid, sc in book["scenes"].items():
            beats = sc.get("beats", []) + (sc.get("imagine") or {}).get("back", []) + [x for c in sc.get("choices", []) for x in c.get("aftermath", [])]
            if not sc.get("music"): check("S7", sid, False, "no music named")
            elif sc["music"] != "none" and sc["music"] not in kinds["music"]: check("S7", sid, False, f"music {sc['music']} missing")
            if not sc.get("ambience") and not any(x.get("ambience") for x in beats): check("S7", sid, False, "no ambience named")
            for a in [sc.get("ambience")] + [x.get("ambience") for x in beats]:
                if a and a != "none" and a not in kinds["ambience"]: check("S7", sid, False, f"ambience {a} missing")
            for x in beats:
                # a missing one-shot only notes it (as check-story does): its beat plays without it (cuckoo, rat: owner to pick samples)
                if x.get("sfx") and x["sfx"] not in kinds["sfx"] and f"{b}: {sid} sfx {x['sfx']} missing" not in warns: warns.append(f"{b}: {sid} sfx {x['sfx']} missing")
        used = {sc.get("music") for sc in book["scenes"].values()}
        for k in kinds["music"]:
            if k not in used: warns.append(f"{b}: music/{k} is not used by any scene")
        report["books"][b] = {"narration_lufs": round(voice, 1), "narration_spread": [round(min(narr), 1), round(max(narr), 1)] if narr else None,
                              "music_median": round(mus_med, 1), "ambience_median": round(amb_med, 1), "files": kinds, "checks": rows}
        print((f"{b}: no narration recorded yet, measured against the narration target {voice:.1f} LUFS; " if unvoiced else
               f"{b}: narration {voice:.1f} LUFS (sampled {len(narr)} lines, {min(narr):.1f} to {max(narr):.1f}); ")
              + f"music median {mus_med:.1f}, ambience median {amb_med:.1f}")
    (ROOT / "audit/sound-audit.json").write_text(json.dumps(report, indent=1))
    by = {}
    for f in fails: by.setdefault(f.split(" ")[1], []).append(f)
    for r in sorted(by): print(f"\n{r}: {len(by[r])} failing"); [print("  ✗ " + f) for f in by[r][:60]]
    for w in warns: print("  ! " + w)
    print(f"\n{len(fails)} failing, {len(warns)} warnings")
    sys.exit(1 if fails else 0)

if __name__ == "__main__":
    main()
