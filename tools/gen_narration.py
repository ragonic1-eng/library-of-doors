"""Pre-render the narrator for every scene (narration) and every scene-ending hook.

    tools/venv/Scripts/python tools/gen_narration.py --engine gateway [--voice ash] [--force] [--ids id,id] [scene-id ...]
    (each gateway take is transcribed and measured before it is kept; the venv's numpy adds the dead-air check)
    tools/venv/Scripts/python tools/gen_narration.py --engine kokoro [--voice bm_george] [--force]
    NARRATION_OUT=assets/audio/lines-eleven tools/venv/Scripts/python tools/gen_narration.py --engine elevenlabs [--voice <voice id>] [scene-id ...]

Output: assets/audio/lines-raw/<line id>.mp3, then run tools/pace_lines.py, which writes app/public/clips/sandman/audio/lines/<line id>.mp3 for every narrated beat and aftermath line
(then `npm run upload` in app/). The line id is FNV-1a of the text, the same as app/src/lib/story/lines.ts,
so an edited line gets a new file and the game can never play a recording that does not match the words.
Engines:
  gateway  gpt-audio-1.5 through the Infistar gateway, directed as an audiobook narrator (a fraction of a fen per line).
  kokoro   Kokoro-82M, open source, runs on CPU, no account.
  elevenlabs  ElevenLabs Eleven v4 (most expressive), voice George by default. Key: ELEVENLABS_API_KEY in .env.local
              (made by `npx @elevenlabs/cli onboard`; never in code). Each line hears the line before and after it
              (request stitching), so the read flows across a scene. Costs about 1 credit per character: the free plan
              is 10,000 a month, so at most 2 takes per line, and the run stops when the credits left fall under the next line.
  chatterbox  Resemble Chatterbox (MIT), open source, emotion dial; runs on CPU (slow, ~1 min per line). Needs tools/venv-tts.
              --voice <path.wav|mp3> clones that voice; --exaggeration 0.7 --cfg 0.3 for a dramatic read.
Only lines without an existing file are rendered unless --force.
"""
import sys, os, re, json, base64, urllib.request, urllib.error, subprocess, tempfile
sys.stdout.reconfigure(encoding="utf-8", errors="replace")

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# BOOK_ID=neverwhere narrates another book (default the Sandman); line ids are hashes of the words, so files never collide.
BOOK_ID = os.environ.get("BOOK_ID", "sandman")
# BOOK_FILE=production/you/<book>.book.json records a book as it WILL read (app/scripts/you-apply.mjs --preview), so the
# new recordings exist before the words change.
BOOK = os.environ.get("BOOK_FILE") or os.path.join(ROOT, "app", "src", "content", "books", BOOK_ID, "book.json")
# Untouched renders; tools/pace_lines.py tightens them into app/public/clips/sandman/audio/lines/.
RAW = os.environ.get("NARRATION_OUT") or os.path.join(ROOT, "assets", "audio", "lines-raw")

DIRECTION = ("You are the narrator of a prestige dark-fantasy series: think the opening narration of a Netflix thriller, "
             "or a film trailer voice with real acting behind it. Deep male voice, close to the microphone, intimate. "
             "Vary the pace on purpose: short sentences land fast and hard, then slow right down and lean into the long ones. "
             "Build tension across the passage; let the voice drop low and quiet on the eerie beats (always clearly audible, never a whisper) and swell on the big ones. "
             "Take a real pause at every full stop and a longer one at an ellipsis. Place names and years are spoken with weight. "
             "The last sentence is the sting: a breath before it, then say it quietly, like a secret the listener was not meant to hear. "
             "Never flat, never sing-song, never a documentary read. Add nothing to the words.")

def load_env():
    # app/.env.local first (setdefault: the first file wins); the root .env holds an old gateway key (401).
    for f in (os.path.join(ROOT, "app", ".env.local"), os.path.join(ROOT, ".env"), os.path.join(ROOT, ".env.local")):
        if os.path.exists(f):
            for line in open(f, encoding="utf-8"):
                if "=" in line and not line.startswith("#"):
                    k, v = line.rstrip("\n").split("=", 1)
                    os.environ.setdefault(k.strip(), v.strip())

def line_id(text):
    """FNV-1a 32-bit over the UTF-8 text, 8 hex digits (mirrors lineId in the app)."""
    h = 0x811C9DC5
    for b in text.strip().encode("utf-8"):
        h ^= b
        h = (h * 0x01000193) & 0xFFFFFFFF
    return f"{h:08x}"

def speakers(book):
    """Text -> character key for every beat a character says in their own voice ("who"); the rest are the narrator's."""
    out = {}
    for sc in book["scenes"].values():
        for b in list(sc.get("beats", [])) + list((sc.get("imagine") or {}).get("back", [])) + [a for c in sc.get("choices", []) for a in c.get("aftermath", [])]:
            if b.get("who") and (b.get("text") or "").strip():
                out[b["text"].strip()] = b["who"]
    return out

def character_voice(who):
    """(voice, direction) for a character's own line, from the book's character cards (as the live talk uses them)."""
    cards = json.load(open(os.path.join(ROOT, "app", "src", "content", "characters", f"{BOOK_ID}.json"), encoding="utf-8"))
    card = (cards.get("characters") or cards)[who]
    return card.get("ttsVoice") or "marin", ("You are an actor speaking one line of dialogue in a film, in character, to the person in front of you. "
            f"{card.get('voiceDirection') or ''} Natural, present, as if in the same room. Add nothing to the words.")

def sheet_voice(who):
    """(Gemini voice, direction) for a character from the voice sheet (app/src/content/voices.json), which the live
    voice reads too, so a written line and a live reply are the same person (owner, 2026-11-18)."""
    sheet = json.load(open(os.path.join(ROOT, "app", "src", "content", "voices.json"), encoding="utf-8"))
    v = sheet.get(BOOK_ID, {}).get(who)
    return (v["voice"], v["direction"]) if v else (None, None)

def gemini_tts(text, voice, direction):
    """Gemini's text-to-speech model through the gateway: 24 kHz PCM, made into an MP3 like every other line."""
    import imageio_ffmpeg
    base = os.environ["INFISTAR_BASE_URL"].rstrip("/")
    base = base[:-3] if base.endswith("/v1") else base
    model = os.environ.get("MODEL_TTS_MAIN", "gemini-3.1-flash-tts-preview")
    # Google's layout for its speech model (notes, then TRANSCRIPT): asked in one sentence, a short line came back with
    # its direction read aloud (2026-11-18).
    body = json.dumps({"contents": [{"parts": [{"text": f"# AUDIO PROFILE\n## DIRECTOR'S NOTES\n{direction}\n## TRANSCRIPT\n{text}"}]}],
                       "generationConfig": {"responseModalities": ["AUDIO"], "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": voice}}}}}).encode()
    req = urllib.request.Request(f"{base}/v1beta/models/{model}:generateContent", data=body, headers={"Authorization": f"Bearer {os.environ['INFISTAR_API_KEY']}", "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=90) as r:
        j = json.load(r)
    part = next((p["inlineData"] for p in (j.get("candidates") or [{}])[0].get("content", {}).get("parts", []) if p.get("inlineData", {}).get("data")), None)
    if not part: raise RuntimeError("no audio in response")
    rate = int(re.search(r"rate=(\d+)", part.get("mimeType", "")).group(1)) if "rate=" in part.get("mimeType", "") else 24000
    out = subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), "-v", "error", "-f", "s16le", "-ar", str(rate), "-ac", "1", "-i", "pipe:0", "-codec:a", "libmp3lame", "-b:a", "96k", "-f", "mp3", "-"],
                         input=base64.b64decode(part["data"]), capture_output=True, check=True)
    return out.stdout

def lines(book):
    """(scene id, text) for every narrated beat and choice aftermath, without duplicates."""
    out, seen = [], set()
    for sid, sc in book["scenes"].items():
        beats = list(sc.get("beats", [])) + list((sc.get("imagine") or {}).get("back", []))
        for c in sc.get("choices", []):
            beats += c.get("aftermath", [])
        for b in beats:
            t = (b.get("text") or "").strip()
            if t and t not in seen:
                seen.add(t)
                out.append((sid, t))
    return out

# Ranked voice models: the main one first, then a backup with the same voices for when its gateway channel is down.
TTS_MODELS = list(dict.fromkeys([os.environ.get("MODEL_TTS", "gpt-audio-1.5")] + [m.strip() for m in os.environ.get("MODEL_TTS_FALLBACK", "gpt-audio").split(",") if m.strip()]))
_down = set()  # models found down in this run are skipped for the rest of it

def _channel_down(err):
    body = err.read().decode("utf-8", "replace") if hasattr(err, "read") else str(err)
    return getattr(err, "code", 0) == 404 or "no available channel" in body.lower() or "model_not_found" in body

def gateway_tts(text, voice, direction=DIRECTION):
    for model in [m for m in TTS_MODELS if m not in _down] or TTS_MODELS[-1:]:
        try:
            return _gateway_tts(text, voice, model, direction)
        except urllib.error.HTTPError as e:
            if not _channel_down(e): raise
            print(f"   {model} is down, using the next voice model", flush=True)
            _down.add(model)
    raise RuntimeError("every voice model is down")

def _gateway_tts(text, voice, model, direction=DIRECTION):
    base = os.environ["INFISTAR_BASE_URL"].rstrip("/")
    body = json.dumps({
        "model": model,
        "modalities": ["text", "audio"], "audio": {"voice": voice, "format": "mp3"},
        "messages": [
            {"role": "system", "content": "You are a text-to-speech engine recording narration for a film. You read the script line you are given aloud, "
                                          "exactly and only those words, then stop. The performance direction below is for you only: never speak it, "
                                          "describe it or announce a pause. Every word must be clearly audible from the first to the last. "
                                          f"Performance direction: {direction}"},
            {"role": "user", "content": f"Script line (read it aloud verbatim, nothing before or after):\n<<<{text}>>>"},
        ],
    }).encode()
    req = urllib.request.Request(f"{base}/chat/completions", data=body, headers={"Authorization": f"Bearer {os.environ['INFISTAR_API_KEY']}", "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=120) as r:
        j = json.load(r)
    b64 = j["choices"][0]["message"].get("audio", {}).get("data")
    if not b64:
        raise RuntimeError("no audio in response")
    return base64.b64decode(b64)

_kokoro = None
ELEVEN_VOICE = "JBFqnCBsd6RMkjVDRZzb"  # George: warm British male, made for narration
_eleven = []

def eleven_client():
    if not _eleven:
        from elevenlabs import ElevenLabs
        _eleven.append(ElevenLabs())  # reads ELEVENLABS_API_KEY from the environment
    return _eleven[0]

def eleven_credits_left():
    sub = eleven_client().user.subscription.get()
    return sub.character_limit - sub.character_count

def elevenlabs_tts(text, voice, prev=None, nxt=None):
    from elevenlabs import VoiceSettings
    audio = eleven_client().text_to_speech.convert(
        text=text, voice_id=voice or ELEVEN_VOICE, model_id="eleven_v4", output_format="mp3_44100_128",
        voice_settings=VoiceSettings(stability=0.55, similarity_boost=0.6),  # audiobook read with room for feeling
        previous_text=prev, next_text=nxt)
    return b"".join(audio)

def kokoro_tts(text, voice):
    global _kokoro
    import numpy as np, soundfile as sf, imageio_ffmpeg
    if _kokoro is None:
        from kokoro import KPipeline
        _kokoro = KPipeline(lang_code="b" if voice.startswith("b") else "a")
    chunks = [audio for _, _, audio in _kokoro(text, voice=voice, speed=0.88)]
    wav = np.concatenate([np.asarray(c) for c in chunks])
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as t:
        tmp = t.name
    sf.write(tmp, wav, 24000)
    with tempfile.NamedTemporaryFile(suffix=".mp3", delete=False) as t:
        mp3 = t.name
    subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), "-y", "-loglevel", "error", "-i", tmp, "-codec:a", "libmp3lame", "-b:a", "96k", mp3], check=True)
    data = open(mp3, "rb").read()
    os.remove(tmp); os.remove(mp3)
    return data

_cb = None
def chatterbox_tts(text, voice, exaggeration=0.7, cfg=0.3):
    """voice = path to a reference clip (any speaker, 6-20 s) or '' for the built-in voice."""
    global _cb
    import torch, torchaudio, imageio_ffmpeg
    if _cb is None:
        from chatterbox.tts import ChatterboxTTS
        _cb = ChatterboxTTS.from_pretrained(device="cpu")
    ref = None
    if voice and os.path.exists(voice):
        ref = voice
        if not voice.lower().endswith(".wav"):
            ref = os.path.join(tempfile.gettempdir(), "cb_ref.wav")
            subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), "-y", "-loglevel", "error", "-i", voice, "-ac", "1", "-ar", "24000", "-t", "20", ref], check=True)
    # one sentence at a time keeps the model's pacing honest and avoids its 40 s cap
    import re
    parts = [t.strip() for t in re.split(r"(?<=[.!?…])\s+", text) if t.strip()]
    sr = _cb.sr
    pieces = []
    for part in parts:
        wav = _cb.generate(part, audio_prompt_path=ref, exaggeration=exaggeration, cfg_weight=cfg)
        pieces.append(wav.squeeze(0))
        pieces.append(torch.zeros(int(sr * 0.45)))
    audio = torch.cat(pieces).unsqueeze(0)
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as t:
        tmp = t.name
    torchaudio.save(tmp, audio, sr)
    with tempfile.NamedTemporaryFile(suffix=".mp3", delete=False) as t:
        mp3 = t.name
    subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), "-y", "-loglevel", "error", "-i", tmp, "-af", "loudnorm=I=-18:TP=-1.5:LRA=9", "-codec:a", "libmp3lame", "-b:a", "96k", mp3], check=True)
    data = open(mp3, "rb").read()
    os.remove(tmp); os.remove(mp3)
    return data

# ---------- checking a take before it is kept ----------
# The voice model sometimes reads its direction aloud, repeats a phrase, skips words, or goes quiet partway
# through while claiming it read everything. Each gateway take is listened to (faster-whisper on this PC, free; gpt-audio as the backup transcriber)
# and, when numpy is available (tools/venv), measured for dead air. A failed take is recorded again.
_ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
_TENS = "_ _ twenty thirty forty fifty sixty seventy eighty ninety".split()
def _num(n):
    """Spell out 0..9999 the way a narrator says it (1500 -> fifteen hundred), so a transcriber's digits match the script."""
    if n < 20: return _ONES[n]
    if n < 100: return _TENS[n // 10] + ("" if n % 10 == 0 else " " + _ONES[n % 10])
    if n < 10000 and n % 100 == 0 and n // 100 < 100 and n % 1000 != 0: return _num(n // 100) + " hundred"
    if 1100 <= n <= 1999 and n % 100: return _num(n // 100) + " " + _num(n % 100)  # a year: thirteen eighty nine
    if n < 1000: return _ONES[n // 100] + " hundred" + ("" if n % 100 == 0 else " and " + _num(n % 100))
    return _num(n // 1000) + " thousand" + ("" if n % 1000 == 0 else " " + _num(n % 1000))

def _words(t):
    t = re.sub(r"\d[\d,]*", lambda m: _num(int(m.group().replace(",", ""))) if int(m.group().replace(",", "") or 0) < 1000000 else m.group(), t)  # was under 10000: "10,000" for "ten thousand" failed a line 4 takes running (2026-11-16)
    t = t.lower().replace("’", "'").replace("‘", "'")
    t = re.sub(r"[-–—]", " ", t)
    t = re.sub(r"[^a-z0-9' ]+", " ", t)
    # "for ever": the listener writes one word where British spelling has two (Coraline 2.51, 2026-11-16)
    for a, b in (("any more", "anymore"), ("for ever", "forever"), ("centre", "center"), ("whiskey", "whisky"), ("grey", "gray")):
        t = t.replace(a, b)
    return t.split()

def _lev(a, b):
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        cur = [i]
        for j, cb in enumerate(b, 1):
            cur.append(min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (ca != cb)))
        prev = cur
    return prev[-1]

def _same(a, b):
    a, b = a.rstrip("'s"), b.rstrip("'s")
    n = max(len(a), len(b))
    return a == b or (n >= 3 and _lev(a, b) <= max(1, n // 3))  # names are heard many ways: Aurie, Ori, Ari

def compare(script, heard):
    """(script words not heard, runs of 3+ heard words that are not in the script)."""
    a, b = _words(script), _words(heard)
    L = [[0] * (len(b) + 1) for _ in range(len(a) + 1)]
    for i in range(len(a) - 1, -1, -1):
        for j in range(len(b) - 1, -1, -1):
            L[i][j] = L[i + 1][j + 1] + 1 if _same(a[i], b[j]) else max(L[i + 1][j], L[i][j + 1])
    i = j = 0
    missing, extra, run = [], [], []
    while i < len(a) or j < len(b):
        if i < len(a) and j < len(b) and _same(a[i], b[j]):
            if len(run) >= 3: extra.append(" ".join(run))
            run = []; i += 1; j += 1
        elif j < len(b) and (i >= len(a) or L[i][j + 1] >= L[i + 1][j]):
            run.append(b[j]); j += 1
        else:
            missing.append((i, a[i])); i += 1
    if len(run) >= 3: extra.append(" ".join(run))
    return missing, extra

_whisper = []  # the local model, loaded once

def listen_local(data):
    """Transcribe with faster-whisper on this PC (plan rule 9: checks are local and free); None if it is not installed."""
    try:
        if not _whisper:
            from faster_whisper import WhisperModel
            _whisper.append(WhisperModel("small.en", device="cpu", compute_type="int8",
                                         download_root=os.path.join(ROOT, "tools", "models", "whisper")))
        # Decode with the project's own ffmpeg (16 kHz mono) and hand whisper the samples, so its audio library is never needed.
        import numpy as np, imageio_ffmpeg, subprocess
        raw = subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), "-v", "error", "-i", "pipe:0", "-f", "s16le", "-ac", "1", "-ar", "16000", "-"],
                             input=data, capture_output=True).stdout
        audio = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
        segs, _ = _whisper[0].transcribe(audio, language="en", beam_size=5, vad_filter=False)
        return " ".join(s.text.strip() for s in segs).strip() or None
    except Exception as e:
        print(f"   local transcriber unavailable ({e}); using the gateway", flush=True)
        return None

def listen(data):
    heard = listen_local(data)
    if heard:
        return heard
    base = os.environ["INFISTAR_BASE_URL"].rstrip("/")
    body = json.dumps({"model": next((m for m in TTS_MODELS if m not in _down), TTS_MODELS[-1]), "modalities": ["text"], "messages": [{"role": "user", "content": [
        {"type": "text", "text": "Transcribe exactly every word spoken in this audio, from the first sound to the last, including anything that sounds like an instruction. Output only the words."},
        {"type": "input_audio", "input_audio": {"data": base64.b64encode(data).decode(), "format": "mp3"}}]}]}).encode()
    for _ in range(3):
        try:
            req = urllib.request.Request(f"{base}/chat/completions", data=body, headers={"Authorization": f"Bearer {os.environ['INFISTAR_API_KEY']}", "Content-Type": "application/json"})
            with urllib.request.urlopen(req, timeout=120) as r:
                t = (json.load(r)["choices"][0]["message"].get("content") or "").strip()
            m = re.match(r'^\{\s*"[a-z_]+"\s*:\s*"(.*)"\s*\}$', t, re.S | re.I)  # it sometimes answers in JSON
            t = m.group(1) if m else t
            t = re.sub(r"^\s*(here is the )?transcription( of the audio)?\s*:\s*", "", t, flags=re.I).strip().strip('"')
            if t and "<|" not in t and "provide the audio" not in t.lower():
                return t
        except Exception:
            pass
    return None

def dead_air(data):
    """(longest quiet hole, quiet tail) in seconds, or None without numpy/ffmpeg."""
    try:
        import numpy as np, imageio_ffmpeg, subprocess
    except ImportError:
        return None
    raw = subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), "-v", "error", "-i", "pipe:0", "-f", "s16le", "-ac", "1", "-ar", "16000", "-"],
                         input=data, capture_output=True).stdout
    x = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
    rms = np.array([np.sqrt(np.mean(x[i:i + 1600] ** 2)) for i in range(0, len(x) - 1599, 1600)])
    if not len(rms):
        return None
    audible = rms > max(np.percentile(rms, 90) * 0.12, 0.004)
    idx = np.flatnonzero(audible)
    if not len(idx):
        return (len(rms) / 10, len(rms) / 10)
    hole = run = 0
    for v in audible[idx[0]:idx[-1] + 1]:
        run = 0 if v else run + 1
        hole = max(hole, run)
    return (hole / 10, (len(rms) - 1 - idx[-1]) / 10)

def brightness(data):
    """Share (%) of the voiced energy above 4 kHz, or None without numpy/ffmpeg. The voice model's usual takes sit at
    8-20%; a dull take (under 5%) sounds muffled, a breathy one (over 40%) sounds like hiss (owner, 2026-10-29)."""
    try:
        import numpy as np, imageio_ffmpeg, subprocess
    except ImportError:
        return None
    raw = subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), "-v", "error", "-i", "pipe:0", "-f", "s16le", "-ac", "1", "-ar", "24000", "-"],
                         input=data, capture_output=True).stdout
    x = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
    fr = x[: len(x) // 1024 * 1024].reshape(-1, 1024)
    if len(fr) < 4:
        return None
    rms = np.sqrt((fr ** 2).mean(1) + 1e-12)
    s = np.abs(np.fft.rfft(fr[rms > np.percentile(rms, 60)] * np.hanning(1024), axis=1)) ** 2
    return float(s[:, np.fft.rfftfreq(1024, 1 / 24000) > 4000].sum() / s.sum() * 100)

def problem(text, data, tone=True):
    """Why this take should be recorded again, or None. tone=False skips the treble check, which was tuned on the
    gateway voice's muffled takes: ElevenLabs' George is a deep voice with more presence (1-4 kHz) than that narrator
    and less air above 4 kHz, so the check failed every clean take (measured 2026-11-03)."""
    gaps = dead_air(data)
    if gaps and gaps[1] > 1.5: return f"went quiet {gaps[1]:.1f}s before the end"
    if gaps and gaps[0] > 3.5: return f"a {gaps[0]:.1f}s silence mid-line"
    hi = brightness(data) if tone else None
    if hi is not None and hi < 5: return f"muffled ({hi:.1f}% of the voice above 4 kHz)"
    if hi is not None and hi > 40: return f"breathy, sounds like hiss ({hi:.1f}% above 4 kHz)"
    heard = listen(data)
    if heard is None: return None  # the listener failed; do not blame the take
    missing, extra = compare(text, heard)
    # Listeners mishear names (Aurie as Ori, Hob as Bob), so a missing name is not evidence on its own.
    names = {"aurie", "aurie's"} | {w.lower().strip(".,:;!?") for w in re.findall(r"(?<=[a-z,;:] )[A-Z][a-z']+", text)}
    missing = [(i, w) for i, w in missing if w not in names and w.rstrip("'s") not in names]
    n = len(_words(text))
    if extra: return f"spoke extra words: {' | '.join(extra)}"
    if any(i >= n - 2 for i, _ in missing): return f"ending not heard ({' '.join(w for _, w in missing)})"
    if len(missing) > max(1, n // 10): return f"words not heard ({' '.join(w for _, w in missing)})"
    return None

def main():
    args = sys.argv[1:]
    engine = args[args.index("--engine") + 1] if "--engine" in args else "gateway"
    voice = args[args.index("--voice") + 1] if "--voice" in args else ("ash" if engine == "gateway" else "" if engine in ("chatterbox", "elevenlabs") else "bm_george")
    force = "--force" in args
    exag = float(args[args.index("--exaggeration") + 1]) if "--exaggeration" in args else 0.7
    cfg = float(args[args.index("--cfg") + 1]) if "--cfg" in args else 0.3
    flagged = {args[i + 1] for i, a in enumerate(args[:-1]) if a in ("--engine", "--voice", "--exaggeration", "--cfg", "--ids")}
    ids = set(args[args.index("--ids") + 1].split(",")) if "--ids" in args else None
    only = {a for a in args if not a.startswith("--") and a not in flagged}
    load_env()
    book = json.load(open(BOOK, encoding="utf-8"))
    every = lines(book)
    who = speakers(book)  # a character's own lines are recorded in that character's voice (owner, 2026-11-06)
    todo = [(s, t) for s, t in every if (not only or s in only) and (ids is None or line_id(t) in ids)]
    done = skipped = failed = 0
    for sid, text in todo:
        k = every.index((sid, text))
        prev = every[k - 1][1] if k and every[k - 1][0] == sid else None
        nxt = every[k + 1][1] if k + 1 < len(every) and every[k + 1][0] == sid else None
        path = os.path.join(RAW, f"{line_id(text)}.mp3")
        if os.path.exists(path) and not force:
            skipped += 1; continue
        os.makedirs(os.path.dirname(path), exist_ok=True)
        if engine == "gemini" and text not in who:
            skipped += 1; continue  # the Gemini engine records the characters' own lines; the narrator keeps his
        if text in who and engine not in ("gateway", "gemini"):
            print(f"- {sid} {line_id(text)}: {who[text]}'s own line is recorded only with --engine gateway (the characters' voices)", flush=True)
            skipped += 1; continue
        line_voice, line_direction = character_voice(who[text]) if text in who else (voice, DIRECTION)
        try:
            if engine == "gemini":
                g_voice, g_direction = sheet_voice(who[text])
                if not g_voice: raise RuntimeError(f"{who[text]} is not on the voice sheet")
                for take in range(1, 4):
                    data = gemini_tts(text, g_voice, g_direction)
                    why = problem(text, data, tone=False)
                    if not why: break
                    print(f"  take {take} of {line_id(text)} rejected: {why}", flush=True)
                else:
                    raise RuntimeError(f"no clean take in 3 tries (last: {why})")
            elif engine == "gateway":
                dull = []  # takes whose only fault is tone: pace_lines lifts the treble of a dull one
                for take in range(1, 5):
                    data = gateway_tts(text, line_voice, line_direction)
                    why = problem(text, data)
                    if not why:
                        break
                    if why.startswith("muffled"):
                        dull.append((brightness(data) or 0, data))
                    print(f"  take {take} of {line_id(text)} rejected: {why}", flush=True)
                else:
                    if not dull:
                        raise RuntimeError(f"no clean take in 4 tries (last: {why}); kept nothing")
                    data = max(dull, key=lambda d: d[0])[1]
                    print(f"  kept the brightest muffled take of {line_id(text)}; pace_lines lifts its treble", flush=True)
            elif engine == "elevenlabs":
                if eleven_credits_left() < len(text) + 50:
                    print(f"stopping: ElevenLabs credits left ({eleven_credits_left()}) will not cover the next line", flush=True)
                    break
                for take in range(1, 3):
                    data = elevenlabs_tts(text, voice, prev, nxt)
                    why = problem(text, data, tone=False)
                    if not why: break
                    print(f"  take {take} of {line_id(text)} rejected: {why}", flush=True)
            else:
                data = chatterbox_tts(text, voice, exag, cfg) if engine == "chatterbox" else kokoro_tts(text, voice)
            open(path, "wb").write(data)
            done += 1
            print(f"✓ {sid} {line_id(text)}  {text[:60]}", flush=True)
        except Exception as e:
            failed += 1
            print(f"✗ {sid} {text[:40]}: {e}", flush=True)
    print(f"rendered {done}, kept {skipped}, failed {failed}")

if __name__ == "__main__":
    main()
