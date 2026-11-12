"""Looping ambience beds (rain, Hell's fire, wind, crowds) under the scenes, generated locally and free with AudioLDM 2.

    tools/venv/Scripts/python tools/gen_ambience.py [bed-id ...] [--force] [--seed N]

Writes app/public/clips/sandman/audio/ambience/<id>.mp3 (then `npm run upload` in app/). A scene names its bed with
`"ambience": "<id>"` in book.json (a beat can switch it from that beat on); the player loops it quietly under the
music. Each bed is made seamless: its last 1.5 s is cross-faded into its start, so the loop has no seam or click.
Same model and cache as tools/gen_sfx.py (cvssp/audioldm2 in tools/models/huggingface on this drive).
"""
import os, sys, subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault("HF_HOME", os.path.join(ROOT, "tools", "models", "huggingface"))  # keep the 4.5 GB on D:
sys.stdout.reconfigure(encoding="utf-8", errors="replace")

BOOK_ID = os.environ.get("BOOK_ID", "sandman")  # BOOK_ID=neverwhere writes another book's beds
OUT = os.path.join(ROOT, "app", "public", "clips", BOOK_ID, "audio", "ambience")
SECONDS, XFADE = 10, 1.5

# id: prompt. Concrete, steady sources; no events that would repeat noticeably in a loop.
BEDS = {
    # Neverwhere (2026-10-25)
    "tube": "A London Underground station platform, a distant train rumbling in a tunnel, a crowd shuffling, a faint warm wind",
    "tunnels": "Water dripping slowly in old brick tunnels underground, a low hollow wind, echoes, cold and empty",
    "fires": "A vast underground hall, many small fires crackling, a low murmur of people, meat sizzling on spits",
    "river": "A river at night against a stone embankment, water lapping, distant city traffic, a light wind",
    "void": "Near silence in a vast empty darkness, a very faint low hollow wind, no other sound",
    "office": "A quiet open plan office in the evening, air conditioning hum, a distant printer, muffled traffic outside",
    "dreaming": "Soft wind moving through a vast empty stone hall at night, very quiet, distant and calm",
    "rain": "Steady rain falling on a city street at night, rain on pavement and in gutters, distant traffic",
    "hell": "A huge fire roaring and crackling in a vast cave, a deep low rumble",
    "ice": "Cold wind howling through an icy cave, faint creaking ice",
    "night-forest": "Crickets chirping at night in a field, a light wind blowing",
    "stream": "A gentle stream flowing over stones in the evening, crickets, a light breeze",
    "tavern": "A busy old tavern, a crowd murmuring and talking, a fire crackling, mugs clinking",
    "crowd": "A large indoor crowd murmuring in a big hall, people talking quietly",
    "court": "A log fire crackling inside a moving train carriage, chickens clucking, a dog panting, the train rattling and rumbling on rails",
    "park": "A city park in the morning, birds singing, pigeons cooing, distant traffic",
    "sea": "Gentle ocean waves lapping on a rocky shore, a light wind",
    "diner": "A quiet late night diner, fluorescent lights humming, a coffee machine, distant traffic outside",
    "night-room": "A quiet apartment at night, a clock ticking, distant city traffic",
    # Locations added for Parts One to Seven (2026-10-23)
    "cellar": "Room tone of a cold stone basement, a low steady hum of still air, candles softly fluttering, very quiet",
    "greek-grove": "Cicadas buzzing in olive trees on a hot summer afternoon in the Mediterranean, a warm light breeze",
    "underworld": "A deep dark cavern, a slow underground river flowing, a low hollow wind, cold and eerie",
    "sea-cave": "Sea waves washing and echoing inside a rocky sea cave, water dripping, a soft hollow roar",
    "convocation": "A huge cathedral interior, quiet reverberant room tone, soft distant echoes of footsteps, a faint low hum",
    "banquet": "A great feasting hall, a fire roaring in a hearth, a low murmur of many voices, cups clinking",
    "wake": "A quiet cemetery at night far from any city, gentle wind in trees, crickets, an owl far away",
    "desert": "Strong steady wind blowing over sand dunes in an open desert, gusts of wind outdoors",
    "faerie": "An enchanted forest at night, soft shimmering wind chimes, gentle crickets, a light magical breeze",
    "siege": "A huge raging fire, roaring flames, loud crackling, wooden beams snapping, a deep rumble",
    "desire": "A slow deep heartbeat thumping in a warm hushed room, soft velvet silence, low and intimate",
    "despair": "Soft cold wind blowing outside on a grey winter day, gentle, lonely and steady",
    # Sound audit (2026-10-30): places that had borrowed a neighbour's bed.
    "labyrinth": "A vast underground labyrinth of old stone lanes, water dripping far away, a low moaning draught, deep hollow echoes, cold and ancient",
    "marsh": "An underground marsh at night, knee-deep water sloshing slowly, mosquitoes whining close, bubbles of gas rising and popping in mud, dripping echoes",
    "angel-hall": "A vast cold rock hall, a waterfall falling steadily into a pool, water echoing off stone, hundreds of candles softly hissing, deep still reverb",
    "well": "Wind moaning up a vast bottomless stone shaft, deep hollow echoes, faint fires crackling very far below, a cold updraught",
    "maelstrom": "A roaring vortex of wind rushing through a doorway into nothing, a deep howling pull, loose objects tumbling and clattering past",
    "ghost-station": "An abandoned underground station, deep silence, a train rumbling faintly through a far tunnel, a slow drip, dust and still air",
    "drain": "Inside a brick storm drain, a torrent of water rushing and roaring through the tunnel, splashing, wet echoes",
    "pub": "A busy modern London pub on a Friday night, a crowd chattering and laughing, glasses clinking, a till, music faint in the background",
    "square": "A big city square on a sunny morning, hundreds of pigeons cooing and flapping, fountains splashing, buses and traffic passing, tourists chattering",
    "island-dawn": "Dawn on a wild riverbank with no city at all, a wide river flowing, a dawn chorus of birds, a cold light wind in long grass",
    "hell-empty": "A vast empty cavern after a fire, embers hissing and dying, a faint low wind, a slow drip, cold and silent",
    "meadow": "A summer meadow in the afternoon, bees humming, skylarks singing high up, a soft breeze in long grass",
    # Coraline pilot (2026-11-11). BOOK_ID=coraline.
    "other-kitchen": "A cosy kitchen, a kettle simmering gently on a stove, a small fire crackling softly in a hearth, a slow clock ticking, warm and quiet",
    "other-bedroom": "A quiet bedroom full of clockwork toys, many small mechanisms ticking and softly whirring, a faint music box mechanism turning, no melody",
    # Coraline Part One (plan-coraline.md section 4b, 2026-11-12). BOOK_ID=coraline.
    "old-house-day": "Inside a big old house on a quiet day, a slow grandfather clock ticking, old water pipes knocking faintly, distant traffic far away, still air",
    "fog-garden": "A garden in thick fog, water dripping slowly from leaves, everything muffled and close, a faint distant bird, very still",
    "parlour": "A small cosy sitting room, a mantel clock ticking, old dogs snoring softly, knitting needles clicking steadily, a kettle far off",
    "store": "Inside a busy department store, shoppers murmuring, footsteps, hangers sliding on rails, a faint public address chime far away",
    "other-garden": "A garden at night, crickets chirping steadily, a soft warm breeze in leaves, an unnatural stillness under it",
    "theatre-house": "Inside a small old theatre before the show, many dogs panting softly and shifting in velvet seats, a seat creaking, a hushed audience",
    "passage": "A long cold dark stone passage, slow heavy air moving like breathing, deep hollow echoes, a faint drip, far too big",
}
NEGATIVE = "low quality, music, speech, singing, distortion, noise, clicks"
TARGET_DB = -26.0  # a bed under the music (about -19) and the voices (-22), never competing with them


def loop_and_write(wave, sr, path, ffmpeg):
    """Cross-fade the tail into the head so the bed loops seamlessly, level it, write an MP3."""
    import numpy as np
    x = wave.astype(np.float32)
    n = int(XFADE * sr)
    head, body, tail = x[:n], x[n:len(x) - n], x[len(x) - n:]
    t = np.linspace(0, np.pi / 2, n)
    seam = tail * np.cos(t) + head * np.sin(t)  # equal-power: the end flows into the start
    x = np.concatenate([body, seam])
    rms = np.sqrt(np.mean(x ** 2)) + 1e-9
    x *= min(10 ** (TARGET_DB / 20) / rms, 10 ** (-3 / 20) / (np.abs(x).max() + 1e-9))
    pcm = (np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes()
    subprocess.run([ffmpeg, "-v", "error", "-y", "-f", "s16le", "-ar", str(sr), "-ac", "1", "-i", "pipe:0",
                    "-ar", "44100", "-c:a", "libmp3lame", "-b:a", "96k", path], input=pcm, check=True)


def main():
    args = sys.argv[1:]
    force = "--force" in args
    seed = int(args[args.index("--seed") + 1]) if "--seed" in args else 1234
    ids = [a for a in args if not a.startswith("--") and not a.isdigit()] or list(BEDS)
    unknown = [i for i in ids if i not in BEDS]
    if unknown:
        sys.exit(f"unknown bed: {unknown}. Known: {', '.join(BEDS)}")
    os.makedirs(OUT, exist_ok=True)
    todo = [i for i in ids if force or not os.path.exists(os.path.join(OUT, f"{i}.mp3"))]
    if not todo:
        print("all requested beds exist (use --force to remake)")
        return
    import torch, imageio_ffmpeg
    from diffusers import AudioLDM2Pipeline
    print(f"loading cvssp/audioldm2 (cache: {os.environ['HF_HOME']}) ...", flush=True)
    pipe = AudioLDM2Pipeline.from_pretrained("cvssp/audioldm2", torch_dtype=torch.float32)
    # diffusers 0.41 calls a helper that transformers 5 keeps on GenerationMixin rather than on GPT2Model.
    from transformers import GenerationMixin
    lm = pipe.language_model
    if not hasattr(lm, "_update_model_kwargs_for_generation"):
        lm._update_model_kwargs_for_generation = GenerationMixin._update_model_kwargs_for_generation.__get__(lm)
    ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
    for i in todo:
        print(f"▶ {i}: {BEDS[i][:60]}...", flush=True)
        gen = torch.Generator("cpu").manual_seed(seed)
        result = pipe(BEDS[i], negative_prompt=NEGATIVE, num_inference_steps=100, audio_length_in_s=SECONDS,
                      num_waveforms_per_prompt=1, guidance_scale=3.5, generator=gen)
        path = os.path.join(OUT, f"{i}.mp3")
        loop_and_write(result.audios[0], 16000, path, ffmpeg)
        print(f"   saved {os.path.relpath(path, ROOT)}", flush=True)


if __name__ == "__main__":
    main()
