"""Generate the game's music beds locally with Meta's MusicGen (free, CPU is fine, no account).

    tools/venv/Scripts/python tools/gen_music.py [track-id ...] [--seconds 30] [--model small|medium] [--extend N]

--extend N: continue each existing bed N more times (MusicGen hears the last 10 s and carries on for 30 s, of which
the new 20 s are kept), so a 28 s loop becomes about 68 s with N=2 and a scene stops hearing the same bar every
half minute (sound audit, 2026-11-03: every bed was 28 s). A new track is made first, then extended the same way.
Every file is levelled to -20 LUFS afterwards (tools/level_audio.py).

Writes loop-friendly MP3s to app/public/clips/sandman/audio/music/<track>.mp3 (then `npm run upload` in app/).
Each track is generated, trimmed, and given a short crossfade from tail to head so it loops without a click.
CPU time: about 1 to 3 minutes per 30 s with the small model.
"""
import sys, os, subprocess, tempfile
sys.stdout.reconfigure(encoding="utf-8", errors="replace")
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BOOK_ID = os.environ.get("BOOK_ID", "sandman")  # BOOK_ID=neverwhere writes another book's beds
OUT = os.path.join(ROOT, "app", "public", "clips", BOOK_ID, "audio", "music")
os.makedirs(OUT, exist_ok=True)

# Track id -> prompt. Keep every prompt in one sonic family (dark orchestral, slow, mysterious) so cross-fades feel like one score.
TRACKS = {
    "throne": "dark orchestral fantasy score, vast and mysterious, slow sustained low strings and a distant choir, celesta sparkles like stars, awe and quiet power, cinematic, 60 bpm, no drums",
    "cellar-dread": "tense mysterious underscore, low cello drone, sparse piano notes in a stone cellar, creeping dread, subtle dissonant strings, slow, cinematic horror score, no drums",
    "the-years": "melancholic slow orchestral passage of time, solo violin over soft strings, a ticking clock texture, wistful and sad, cinematic, minor key, no drums",
    "cellar-wait": "quiet suspenseful underscore, hushed strings and a faint music box, sorrow and patience, dusty and still, cinematic, very slow, no drums",
    "escape": "rising mysterious orchestral score, building tension to release, low brass swells, shimmering strings, a sense of awakening power, cinematic, 70 bpm, light percussion",
    "library": "warm mysterious wonder, soft harp and celesta, gentle strings, a vast library at night, magical and curious like a fantasy film main theme, cinematic, slow, no drums",
    "wings": "tender bittersweet film score, solo piano with soft warm strings, gentle and kind, a quiet goodbye, consolation and grace, slow, major key with a touch of sadness, cinematic, no drums",
    "tavern": "warm English folk tune, acoustic guitar and lute with a gentle fiddle melody, cosy old tavern by the fire, friendly and nostalgic, slow waltz, no drums",
    "ruby": "unsettling psychological thriller underscore, detuned music box, ticking clock, eerie high violins, a creeping madness in a late-night diner, slow, no drums",
    # Themes added 2026-10-23: one sound per character or place (leitmotifs), still in the same dark cinematic family.
    "greek-lyre": "beautiful harp and nylon acoustic guitar duet, gentle melodic folk ballad, Mediterranean, warm and romantic, soft strings underneath, cinematic, slow",
    "greek-lament": "sad slow solo cello lament with soft harp and gentle sustained strings, mournful and beautiful, a farewell, cinematic, no drums",
    "faerie": "enchanted faerie forest at night, shimmering harp arpeggios, celesta, high airy strings, a soft tin whistle melody, magical, delicate and otherworldly, slow, no drums",
    "endless": "solemn ancient gathering of gods, deep pipe organ and low brass chords, wordless male choir, vast cathedral reverb, majestic and cold, very slow, no drums",
    "wake": "elegiac funeral orchestral music, slow mournful strings and soft wordless choir, a single solemn bell, grief and dignity, cinematic, very slow, no drums",
    "finale": "hopeful bittersweet orchestral finale, warm full strings and french horns swelling, gentle piano, peace and farewell, cinematic end credits, slow, no drums",
    "delirium": "quirky whimsical orchestral waltz, playful pizzicato strings, celesta and clarinet melody, magical and slightly mad like a dark fairy tale film score, 3/4 time",
    "destruction": "warm cheerful acoustic guitar and mandolin, Mediterranean folk melody, relaxed sunny summer afternoon by the sea, cinematic, gentle",
    "desire": "seductive slow dark tango, sensual cello melody over soft piano and pizzicato bass, dangerous and alluring, cinematic, slow",
    "despair": "sparse melancholic solo piano in an empty grey room, long pauses, soft cold strings, desolate and hopeless, very slow, no drums",
    # 2026-11-18 (owner: "more epic music or fast pace music to trigger anxiety" in every game against the clock): the
    # danger track the player cuts to while a timed game, a duel or a talk against the clock runs. Same orchestral family.
    "danger": "relentless fast cinematic action score, racing staccato string ostinato, pounding taiko and war drums, pulsing heartbeat bass, urgent brass stabs, rising tension and panic, a race against time, epic and frightening, 160 bpm",
    "kindly-ones": "ominous dark orchestral music, low strings ostinato, deep war drums, dissonant brass, an inevitable terrible force approaching, epic and relentless, cinematic, 80 bpm",
    "death": "gentle warm kind music, soft piano and solo cello, comforting and tender, a quiet smile at the end of a life, bittersweet, slow, no drums",
    "corinthian": "dark noir jazz, slow muted trumpet melody, upright bass, soft brushed snare, film noir menace, smoky and cool, slow",
    "lullaby": "gentle sad lullaby melody on celesta and soft piano, delicate high strings, haunting and fragile, cinematic, very slow, no drums",
    "keepers-son": "tender bittersweet film score, a simple childlike piano melody with soft solo cello and gentle warm strings, a lonely boy and a kind secret, slow, no drums",
    "forties": "gentle 1940s English piano ballad, soft romantic piano with muted strings, a quiet secret love in wartime, nostalgic and tender, slow, no drums",
    "lucifer": "dark elegant baroque menace, harpsichord and string quartet, slow minor key, sinister aristocratic grandeur, cinematic, no drums",
    # Neverwhere (2026-10-25), same dark cinematic family: London Above, London Below and its people.
    "london": "lonely modern London at night, sparse solo piano over soft rain-like pads and low strings, melancholy and isolated, cinematic, slow, no drums",
    "below": "dark folk gothic underscore, hurdy-gurdy drone, low cello, distant church bells, a mysterious city under the city, cinematic, slow, no drums",
    "gentlemen": "sinister Victorian music hall waltz, slightly out of tune piano and pizzicato strings, creepy playful menace, cinematic, slow 3/4 time",
    "door": "tender wistful theme, celesta and solo violin over soft strings, a lost young woman's quiet hope, cinematic, slow, no drums",
    "marquis": "sly swaggering dark baroque jazz, cello and harpsichord over a soft brushed snare, charming and dangerous, cinematic, slow",
    "bridge": "dread drone, very low sustained strings and deep sub bass, faint distant whispering choir, total darkness, no melody, no drums",
    "rats": "earthy ritual underscore, a slow frame drum heartbeat, low drone, firelight in a vast cavern, mysterious, cinematic, slow",
    "market": "bustling dark folk market music, hurdy-gurdy and fiddle over a low frame drum, a strange bazaar at night, lively but uncanny, cinematic, moderate tempo",
    "angel": "hushed sacred stillness, high soft wordless female choir and a glass harmonica, candlelight in a vast rock hall, beautiful and cold, very slow, no drums",
    "earl": "pompous faded medieval court music, crumhorn and lute and a slow processional drum, comic and melancholy, an old king in a moving train, cinematic, slow",
    "gala": "elegant string quartet at a glittering evening reception, a graceful classical piece with a faint unease underneath, cinematic, moderate tempo, no drums",
    # Neverwhere finale (sound audit, 2026-10-30): the Beast, Hunter's death, the fallen angel, London Above.
    "beast": "relentless dark orchestral action, pounding taiko drums, low brass stabs, dissonant shrieking strings, a monster charging in the dark, epic and terrifying, cinematic, 100 bpm",
    "hunter": "a dying warrior's lament, solo duduk over soft low strings and a distant slow drum, dignified sorrow and respect, cinematic, very slow",
    "fallen-angel": "sacred music turned sinister, low dissonant wordless choir over a deep organ pedal, a detuned glass harmonica, a fallen angel's cold rage, slow building dread, cinematic, no drums",
    # Leitmotifs added in the sound audit (2026-11-03) for scenes that borrowed a bed that did not fit them.
    "thessaly": "eerie moonlit witchcraft, a low hushed wordless female voice, glass harmonica and soft tremolo strings, an ancient Greek night spell, cold, quiet and patient, cinematic, very slow, no drums",
    "the-game": "tense duel of wits in hell, low pulsing string ostinato, a ticking woodblock, dark choir swells and sudden silences, cinematic thriller underscore, 70 bpm, no melody drums",
    "the-three": "three eerie wordless female voices in close dissonant harmony over a low drone, dark folk witchcraft, ancient and uncanny, cinematic, very slow, no drums",
    "friars": "solemn Gregorian male chant in a candlelit stone abbey, low organ drone, slow and mysterious, a secret kept for centuries, cinematic, no drums",
    "velvets": "seductive cold dark ballad, a breathy wordless female voice, slow cello, glass harmonica, beautiful and deadly, cinematic, slow, no drums",
    "serpentine": "cold severe aristocratic menace, slow low strings and a dry harpsichord, a stern old lady in a ruined grand house, proud and dangerous, cinematic, slow, no drums",
    "farewell": "bittersweet farewell theme, solo violin and piano over warm strings, a door closing behind a friend, hope and loss together, cinematic, slow, no drums",
    "above": "bright warm hopeful London morning, light strings and gentle piano, playful clarinet, sunshine after the dark, relief and joy, cinematic, moderate tempo",
    # Coraline pilot (2026-11-11). The other house plays the real house's plain piano tune made warm and a little too
    # sweet; the other mother's theme is that tune on a music box. BOOK_ID=coraline.
    "other-welcome": "warm sweet lullaby waltz in a major key, celesta and soft strings with a woman humming the melody, cosy and inviting, a little too sweet, like a perfect home, slow, cinematic, no drums",
    "beldam": "eerie slow lullaby on a slightly out of tune music box, a single thin high violin note held above it, unsettling and patient, dark fairy tale, very slow, no drums",
    "rats-dream": "small sinister marching tune, toy piano and tiny hand drums, a creeping children's chant rhythm, mischievous and dark, moderate tempo, cinematic",
    "meanwhile": "a lonely music box playing a slow lullaby in an empty room, long silences between phrases, cold and quiet, very slow, no drums",
    # Coraline Part One (plan-coraline.md section 4a, 2026-11-12). rain-day is the plain tune the other house sweetens.
    "rain-day": "plain solo upright piano, a simple slow melancholy waltz melody with few notes and a lot of space, a bored rainy afternoon in an old house, intimate, very slow, no drums",
    "hall-night": "low bowed double bass and cello holding long dark notes, a dry ticking woodblock figure like a clock, something moving in a dark hallway at night, suspense, very slow, no melody",
    "fog": "muted clarinet playing a slow wandering melody over soft harp harmonics, a garden lost in thick fog, hushed and dreamy, very slow, no drums",
    "parlour-waltz": "a faded old music-hall waltz on a scratchy gramophone heard from the next room, piano and violin, nostalgic and slightly comic, crackle, moderate tempo",
    "cat": "dry plucked double bass walking line with soft jazz brushes on a snare, sly and unhurried, a cat strolling on a wall, cool, slow",
    "theatre": "a small pit orchestra overture slightly out of tune, brass and strings and a bass drum, old music-hall theatre, grand and a little shabby and uncanny, moderate tempo",
    "buttons": "one long held low cello note and a needle-thin very high violin note above it, almost nothing else, cold dread, a terrible offer at a kitchen table, very slow, no drums, no melody",
}

def parse():
    args = sys.argv[1:]
    secs = int(args[args.index("--seconds") + 1]) if "--seconds" in args else 30
    model = args[args.index("--model") + 1] if "--model" in args else "small"
    extend = int(args[args.index("--extend") + 1]) if "--extend" in args else 0
    ids = [a for a in args if not a.startswith("--") and a not in (str(secs), model, str(extend))]
    return ids or list(TRACKS), secs, model, extend

def read_mp3(path, sr):
    import imageio_ffmpeg
    raw = subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), "-v", "error", "-i", path, "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()

def continue_from(model, processor, prompt, wav, sr, keep_s=20, hear_s=10):
    """MusicGen hears the last hear_s of wav and carries on; returns wav with keep_s of new music after it."""
    import torch
    ctx = wav[-int(sr * hear_s):]
    inputs = processor(audio=ctx, sampling_rate=sr, text=[prompt], padding=True, return_tensors="pt")
    with torch.no_grad():
        out = model.generate(**inputs, do_sample=True, guidance_scale=3.0, max_new_tokens=int(keep_s * 50))
    new = out[0, 0].cpu().numpy().astype(np.float32)
    if len(new) > len(ctx) + sr: new = new[len(ctx):]  # the model gives back the prompt with its continuation
    new = new / max(1e-6, np.abs(new).max()) * max(1e-3, np.abs(ctx).max())  # carry on at the same level
    n = int(sr * 0.05)  # a 50 ms join so the seam never clicks
    ramp = np.linspace(0, 1, n)
    return np.concatenate([wav[:-n], wav[-n:] * (1 - ramp) + new[:n] * ramp, new[n:]])

def loopify(wav, sr, xfade_s=2.0):
    """Crossfade the last xfade_s into the first so the file loops cleanly."""
    n = int(sr * xfade_s)
    if len(wav) <= 2 * n:
        return wav
    head, tail = wav[:n], wav[-n:]
    ramp = np.linspace(0, 1, n)
    blended = tail * (1 - ramp) + head * ramp
    return np.concatenate([blended, wav[n:-n]])

def to_mp3(wav, sr, path):
    import imageio_ffmpeg, soundfile as sf
    ff = imageio_ffmpeg.get_ffmpeg_exe()
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as t:
        tmp = t.name
    sf.write(tmp, wav, sr)
    subprocess.run([ff, "-y", "-loglevel", "error", "-i", tmp, "-codec:a", "libmp3lame", "-b:a", "128k", "-af", "loudnorm=I=-20:TP=-2", path], check=True)
    os.remove(tmp)

def main():
    ids, secs, size, extend = parse()
    import torch
    from transformers import AutoProcessor, MusicgenForConditionalGeneration
    torch.set_num_threads(max(1, os.cpu_count() - 1))
    name = f"facebook/musicgen-{size}"
    print(f"loading {name} (first run downloads it)…", flush=True)
    processor = AutoProcessor.from_pretrained(name)
    model = MusicgenForConditionalGeneration.from_pretrained(name)
    model.eval()
    sr = model.config.audio_encoder.sampling_rate
    tokens = int(secs * 50)  # MusicGen: 50 tokens per second
    for tid in ids:
        prompt = TRACKS[tid]
        out = os.path.join(OUT, f"{tid}.mp3")
        if extend and os.path.exists(out):
            wav = read_mp3(out, sr)  # an existing bed: keep what the owner has heard and carry it on
            if len(wav) / sr > 40:
                print(f"= {tid}: already {len(wav)/sr:.0f}s, left as it is", flush=True)
                continue
            print(f"▶ {tid}: extending {len(wav)/sr:.0f}s by {extend} x 20s", flush=True)
        else:
            print(f"▶ {tid}: {secs}s  ({prompt[:60]}…)", flush=True)
            inputs = processor(text=[prompt], padding=True, return_tensors="pt")
            with torch.no_grad():
                audio = model.generate(**inputs, do_sample=True, guidance_scale=3.0, max_new_tokens=tokens)
            wav = audio[0, 0].cpu().numpy().astype(np.float32)
            wav = wav / max(1e-6, np.abs(wav).max()) * 0.9
        for _ in range(extend):
            wav = continue_from(model, processor, prompt, wav, sr)
        wav = loopify(wav, sr)
        to_mp3(wav, sr, out)
        from level_audio import level_file
        level_file(out, -20.0)
        print(f"   saved {os.path.relpath(out, ROOT)}  ({len(wav)/sr:.1f}s)", flush=True)

if __name__ == "__main__":
    main()
