"""One-shot sound effects for the story, generated locally and free with AudioLDM 2.

    tools/venv/Scripts/python tools/gen_sfx.py [sfx-id ...] [--force] [--seed N]

Writes app/public/clips/sandman/audio/sfx/<id>.mp3 (then `npm run upload` in app/). Beats name a cue with
`"sfx": "<id>"` in book.json; the player plays it when that beat starts.
The model (cvssp/audioldm2, about 4.5 GB, CC BY-NC-SA 4.0: fine for this private, non-commercial gift) is cached in
tools/models/huggingface on this drive, never in the user profile on C:. CPU only; a few minutes per effect.
"""
import os, sys, subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault("HF_HOME", os.path.join(ROOT, "tools", "models", "huggingface"))  # keep the 4.5 GB on D:
sys.stdout.reconfigure(encoding="utf-8", errors="replace")

BOOK_ID = os.environ.get("BOOK_ID", "sandman")  # BOOK_ID=neverwhere writes another book's effects
OUT = os.path.join(ROOT, "app", "public", "clips", BOOK_ID, "audio", "sfx")

# id: (seconds, prompt). Written for AudioLDM 2: concrete sources, a place, a distance.
SFX = {
    "glass-break": (4, "A large glass sphere shattering in a stone cellar, glass breaking and shards falling onto a stone floor, echo"),
    "sand-magic": (4, "Fine dry sand pouring and hissing onto stone, then blown away by a soft gust of wind"),
    "door-creak": (4, "A wooden door creaking slowly open in a quiet room"),
    "hell-gates": (6, "A heavy metal gate creaks open slowly, chains rattling, a deep rumble echoing in a large hall"),
    "arena-roar": (5, "A large crowd roars and cheers loudly in a stadium"),
    "ruby-shatter": (4, "A crystal gem smashed on a table, sharp crystal shattering with a bright magical ringing burst"),
    "pigeons": (4, "A flock of pigeons flapping their wings and taking off in a city park, cooing"),
    "feathers": (5, "A large flock of birds flapping their wings and taking off at once, feathers fluttering"),
    "raven": (4, "A raven cawing and flapping its wings as it lands on a wooden table, papers rustling"),
    "church-bell": (6, "A single deep church bell tolling once over a medieval town, long reverberating decay"),
    "tavern-laughter": (5, "People laughing and talking loudly in a crowded pub, glasses clinking"),
    "thunder": (6, "Distant rolling thunder during heavy rain on a city street at night"),
    "ice-creak": (5, "Thick ice cracking and creaking in a vast frozen cavern, deep resonant groan"),
    # Sandman additions (sound audit, 2026-10-30)
    "collapse": (6, "An old brick building collapsing into the street, a roar of falling masonry, rubble and dust settling"),
    "page-turn": (3, "A single heavy parchment page of an enormous old book turning slowly, paper rustling, in a silent hall"),
    "dog-bark": (3, "A big friendly dog barking twice on a beach, waves in the distance"),
    "frog": (4, "A single frog croaking by a quiet roadside ditch, a light breeze"),
    # Neverwhere (sound audit, 2026-10-30): BOOK_ID=neverwhere
    "knife-stab": (3, "A knife blade stabbing hard into wood with a sharp thud and a short metallic ring, in a stone tunnel"),
    "punch": (2, "A heavy punch landing on a body, a dull meaty thud, close"),
    "body-slam": (3, "A body slammed hard against a stone wall, a heavy dull thud echoing in a tunnel"),
    "bolts-slam": (4, "A heavy wooden door slammed shut and iron bolts shot home, a sharp bang echoing in a stone crypt"),
    "iron-door": (4, "Rusted iron bolts drawn back and a heavy iron door crashing open, a metallic groan echoing in a tunnel"),
    "door-slam": (3, "A house front door slammed shut hard, a short wooden bang"),
    "knock": (3, "Three firm knocks on a wooden door, in a quiet flat"),
    "phone-ring": (4, "An old Bakelite telephone ringing once with a mechanical bell in a quiet room, then silence"),
    "train-arrive": (6, "A London Underground train arriving at a platform, brakes screeching, air pushing ahead of it, doors hissing open"),
    "train-pass": (5, "An underground train roaring past a platform at speed, very close, wind and rattling rails"),
    "handbell": (4, "A brass handbell rung three times in a large echoing hall"),
    "bell-three": (8, "A deep church bell tolling three times far away across water in thick fog"),
    "crowbar": (3, "A heavy iron bar whooshing through the air and caught with a metallic clang"),
    "hammering": (5, "A blacksmith's hammer striking hot metal on an anvil, steady ringing blows, a forge"),
    "beast-bellow": (5, "A monstrous giant boar bellowing and roaring in a vast underground cavern, deep guttural, long echo"),
    "beast-charge": (5, "A huge heavy animal charging through shallow water toward the listener, pounding hooves splashing, getting closer, grunting"),
    "wall-scratch": (4, "A knife blade scraping slowly along a brick wall, scratching stone, in a quiet street at night"),
    "wall-hammer": (4, "Fists pounding desperately on a brick wall, dull thuds, in a quiet street at night"),
    "stone-door": (5, "A heavy stone slab grinding and swinging open with a deep rumble, dust falling, stone scraping stone"),
    "wind-gust": (5, "A sudden strong gust of wind on a rooftop, dry leaves and newspaper whirling, feathers fluttering"),
    "crunch": (2, "A small porcelain figurine crushed and bitten with a sharp crunch"),
    "cuckoo": (3, "A cuckoo calling twice, clear and close, on a city street"),
    "howl": (4, "A wolf howling once, long and loud, echoing between buildings on a city street at night"),
    "marsh-belch": (3, "A large bubble of gas bursting from a swamp, a wet belch and a splash of mud"),
    "splash": (2, "A small metal object dropping into shallow water with a splash, in a cave"),
    "flare": (4, "A heavy iron manhole cover dragged open on tarmac, then a signal flare igniting with a loud hiss"),
    "lift-doors": (5, "Old lift doors grinding slowly open, a slow mechanical rumble, echo in an empty station"),
    "light-burst": (4, "A magical burst of light, a bright shimmering whoosh rushing outward with sparkles, then fading"),
    "key-turn": (3, "A large old key turning in a heavy iron lock, a deep metallic click and clunk"),
    "chains": (3, "Iron manacles clicking open and chains dropping onto a stone floor"),
    "bone-crack": (2, "A small bone snapping with a sharp dry crack, close"),
    "feedback": (3, "A microphone feedback squeal, a piercing high electric screech through a PA system in a hall"),
    "beads": (4, "A necklace breaking, dozens of small glass beads scattering, bouncing and rolling on a stone floor"),
    "rat": (2, "A rat squeaking twice and scurrying across a wooden floor"),
    "coins": (3, "A handful of coins falling and clinking onto pavement and cloth"),
    "umbrella": (2, "An umbrella snapping open with a click and a whoosh of cloth, outdoors in the rain"),
    "match": (3, "A match struck and flaring, then an oil lamp's glass chimney set down, in a quiet cellar"),
    "camera": (3, "An old instant camera shutter clicking, a flash whine, and a photo whirring out"),
    "taxi": (4, "A London black cab pulling up to the kerb and idling, diesel engine ticking over, on a city street"),
    "atm": (4, "A cash machine beeping and whirring, then banknotes dispensed with a flutter, on a city street"),
    "vending": (4, "A vending machine rattling and dropping several chocolate bars into a metal helmet, in a train carriage"),
    "glass-dagger": (2, "A glass blade drawn quickly, a sharp bright ring of glass, close"),
}
NEGATIVE = "low quality, music, speech, talking, singing, distortion, noise"
TARGET_DB = -20.0  # speech-like level, between the music beds (about -19) and the voices (-22)


def finish(wave, sr, path, ffmpeg):
    """Trim silence, fade, level, and write an MP3."""
    import numpy as np
    x = wave.astype(np.float32)
    env = np.convolve(np.abs(x), np.ones(400) / 400, mode="same")
    loud = np.flatnonzero(env > env.max() * 0.03)
    if len(loud):
        x = x[max(0, loud[0] - int(0.02 * sr)): min(len(x), loud[-1] + int(0.4 * sr))]
    fade_in, fade_out = int(0.01 * sr), min(len(x) // 3, int(0.35 * sr))
    x[:fade_in] *= np.linspace(0, 1, fade_in)
    x[-fade_out:] *= np.linspace(1, 0, fade_out)
    rms = np.sqrt(np.mean(x ** 2)) + 1e-9
    x *= min(10 ** (TARGET_DB / 20) / rms, 10 ** (-1 / 20) / (np.abs(x).max() + 1e-9))  # level, never above -1 dBFS peak
    pcm = (np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes()
    subprocess.run([ffmpeg, "-v", "error", "-y", "-f", "s16le", "-ar", str(sr), "-ac", "1", "-i", "pipe:0",
                    "-ar", "44100", "-c:a", "libmp3lame", "-b:a", "128k", path], input=pcm, check=True)


def main():
    args = sys.argv[1:]
    force = "--force" in args
    seed = int(args[args.index("--seed") + 1]) if "--seed" in args else 1234
    ids = [a for a in args if not a.startswith("--") and not a.isdigit()] or list(SFX)
    unknown = [i for i in ids if i not in SFX]
    if unknown:
        sys.exit(f"unknown sfx: {unknown}. Known: {', '.join(SFX)}")
    os.makedirs(OUT, exist_ok=True)
    todo = [i for i in ids if force or not os.path.exists(os.path.join(OUT, f"{i}.mp3"))]
    if not todo:
        print("all requested effects exist (use --force to remake)")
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
        secs, prompt = SFX[i]
        print(f"▶ {i}: {secs}s  ({prompt[:60]}...)", flush=True)
        gen = torch.Generator("cpu").manual_seed(seed)
        # Two candidates; the pipeline ranks them with CLAP against the prompt and returns the best first.
        result = pipe(prompt, negative_prompt=NEGATIVE, num_inference_steps=100, audio_length_in_s=secs,
                      num_waveforms_per_prompt=2, guidance_scale=3.5, generator=gen)
        path = os.path.join(OUT, f"{i}.mp3")
        finish(result.audios[0], 16000, path, ffmpeg)
        print(f"   saved {os.path.relpath(path, ROOT)}", flush=True)


if __name__ == "__main__":
    main()
