"""One-shot sound effects for the story, generated locally and free with AudioLDM 2.

    [BOOK_ID=neverwhere] tools/venv/Scripts/python tools/gen_sfx.py [sfx-id ...] [--force] [--seed N] [--tries 4]
        [--no-listen] [--steps 200] [--guidance 5] [--gen-seconds 8] [--out DIR]

Writes app/public/clips/<BOOK_ID>/audio/sfx/<id>.mp3 (then `npm run upload` in app/). Beats name a cue with
`"sfx": "<id>"` in book.json; the player plays it when that beat starts.
Every take is checked by ear: the gateway's audio model (gpt-audio) describes the file and says whether it passes as the
prompt; the take is kept only on a yes, otherwise the next seed is tried (--tries), and after the last miss the file is
removed and the key is listed as not made. Descriptions go to <out>/_listen.log. --no-listen skips the check.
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
    "door-creak": (4, "An old wooden door with rusty hinges pushed slowly open, a long slow creak, in a quiet house"),
    "hell-gates": (6, "A heavy metal gate creaks open slowly, chains rattling, a deep rumble echoing in a large hall"),
    "arena-roar": (5, "A large crowd roars and cheers loudly in a stadium"),
    "ruby-shatter": (4, "A crystal gem smashed on a table, sharp crystal shattering with a bright magical ringing burst"),
    "pigeons": (4, "A flock of pigeons startled on a city square, dozens of wings clapping and flapping as they take off, a few coos"),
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
    "knife-stab": (3, "A man stabs a knife hard into a wooden table, the blade thuds into the wood and the handle quivers with a brief twang, in a quiet tunnel"),
    "punch": (3, "A boxer's fist hits a heavy leather punching bag in a quiet gym, one deep dull thump, the man grunts with the effort"),
    "body-slam": (3, "A heavy man is thrown against a brick wall and slumps to the ground, a dull heavy thump, loose grit falling, echo in a tunnel"),
    "bolts-slam": (4, "A heavy wooden door slammed shut and iron bolts shot home, a sharp bang echoing in a stone crypt"),
    "iron-door": (4, "Rusted iron bolts drawn back and a heavy iron door crashing open, a metallic groan echoing in a tunnel"),
    "door-slam": (3, "Someone slams a heavy wooden front door shut in anger, a loud wooden bang, the frame rattles, in a quiet hallway"),
    "knock": (3, "A man knocks three times on a wooden apartment door with his knuckles, firm and slow, heard from inside a quiet flat"),
    "phone-ring": (4, "An old 1950s rotary telephone ringing with its mechanical bells, two long rings, in a quiet room"),
    "train-arrive": (6, "A London Underground train arriving at a platform, brakes screeching, air pushing ahead of it, doors hissing open"),
    "train-pass": (5, "A London Underground train rushing past a platform at full speed without stopping, loud roaring and clattering wheels on rails, a blast of wind as it passes"),
    "handbell": (4, "A brass handbell rung three times in a large echoing hall"),
    "bell-three": (8, "A deep church bell tolling three times far away across water in thick fog"),
    "crowbar": (3, "A heavy iron crowbar thrown spinning through the air with a whoosh, then caught in a hand with a metallic clank"),
    "hammering": (5, "A blacksmith at an anvil hammering a piece of hot iron, heavy ringing hammer blows in a slow rhythm, a forge fire hissing behind"),
    "beast-bellow": (5, "A monstrous giant boar bellowing and roaring in a vast underground cavern, deep guttural, long echo"),
    "beast-charge": (5, "A big angry wild boar snorting and grunting as it gallops through shallow water, hooves splashing and pounding, coming closer and closer"),
    "wall-scratch": (4, "A steel knife blade dragged slowly across a brick wall, a long gritty scraping scratch on brick, in a quiet street at night"),
    "wall-hammer": (4, "A woman pounding on a brick wall with the sides of her fists, slow desperate dull thumps on brick, in a quiet street at night"),
    "stone-door": (5, "A heavy stone slab grinding and swinging open with a deep rumble, dust falling, stone scraping stone"),
    "wind-gust": (5, "A sudden strong gust of wind on a rooftop, dry leaves and newspaper whirling, feathers fluttering"),
    "crunch": (2, "A porcelain figurine crushed in a fist, a short dry crunch of ceramic breaking, small pieces falling onto a table"),
    "cuckoo": (3, "A cuckoo bird calling cuck-oo, cuck-oo, twice, clear, from a tree on a quiet street"),
    "howl": (4, "A wolf howls once, a long rising howl echoing between the buildings of a city street at night"),
    "marsh-belch": (3, "A big bubble of swamp gas rising through thick mud and bursting, a wet gloopy belch, in a bog at night"),
    "splash": (2, "A stone dropped into shallow water in a cave, a short plop and splash, drips echoing afterwards"),
    "flare": (4, "A heavy iron manhole cover dragged across tarmac with a grinding scrape, then a signal flare struck and burning with a loud hiss"),
    "lift-doors": (5, "Old lift doors grinding slowly open, a slow mechanical rumble, echo in an empty station"),
    "light-burst": (4, "A magical burst of light, a bright shimmering whoosh rushing outward with sparkles, then fading"),
    "key-turn": (3, "An old iron key turned in a big rusty door lock, the mechanism clunks and the bolt slides across, in a stone corridor"),
    "chains": (3, "Iron shackles unlocked and heavy chains falling onto a stone floor, a rattle of chain links and a clank"),
    "bone-crack": (2, "A finger bone snapped back until it breaks, a sharp dry crack like a twig breaking, close"),
    "feedback": (3, "A microphone feedback squeal, a piercing high electric screech through a PA system in a hall"),
    "beads": (4, "A string of glass beads breaks, dozens of small beads falling, bouncing and scattering across a stone floor and rolling away"),
    "rat": (2, "A rat squeaking and scurrying across a wooden floor, little claws scratching, quick and close"),
    "coins": (3, "A handful of metal coins dropped onto a stone pavement, clinking and rolling, a few landing on cloth"),
    "umbrella": (2, "A folding umbrella opened quickly, the catch clicks and the cloth canopy snaps open with a whoosh, outdoors in light rain"),
    "match": (3, "Striking a wooden match against a matchbox, the scrape and the flare of the flame catching, then a soft burning hiss"),
    "camera": (3, "An old Polaroid instant camera taking a photo, the shutter clicks, the flash pops, the motor whirs and ejects the picture"),
    "taxi": (4, "A London black cab pulling up to the kerb and idling, diesel engine ticking over, on a city street"),
    "atm": (4, "A cash machine beeping and whirring, then banknotes dispensed with a flutter, on a city street"),
    "vending": (4, "A vending machine rattling and dropping several chocolate bars into a metal helmet, in a train carriage"),
    "glass-dagger": (2, "A glass blade drawn quickly, a sharp bright ring of glass, close"),
    # Coraline pilot (2026-11-11): the other mother's kitchen and the other bedroom. BOOK_ID=coraline.
    "pan-sizzle": (4, "Food frying and sizzling in a hot pan on a kitchen stove, close, steady sizzle"),
    "chair-scrape": (2, "A wooden chair leg scraping across a wooden kitchen floor, short, close"),
    "buttons-click": (2, "Two hard plastic buttons tapped twice on a china plate, small sharp clicks, close, quiet room"),
    "windup-angels": (4, "Small clockwork wind-up toys whirring and fluttering, tin wings flapping quickly, ticking gears"),
    "skulls-chatter": (3, "Small plastic toy teeth chattering rapidly, clacking, close"),
    "rats-pour": (4, "Many small animals scurrying quickly across a wooden floor, dozens of tiny claws skittering, a rush"),
    # Coraline Part One (plan-coraline.md section 4c, 2026-11-12). BOOK_ID=coraline.
    "door-creak-old": (3, "A small old wooden door creaking slowly open on stiff hinges, close, in a quiet room"),
    "cat-land": (2, "A cat jumping down and landing softly on a wooden table, a light thump of paws, close"),
    "pebble-plop-well": (4, "A small stone dropped down a deep well, a long silence, then a faint distant plop of water far below"),
    "long-grass": (3, "Someone walking through long dry grass in a meadow, the grass swishing against legs, close"),
    "cat-drop-wall": (2, "A cat dropping from a garden wall onto soft earth, a soft thud, close"),
    "rain-on-pane": (4, "Heavy rain beating against a window pane, heard from inside a quiet room, steady drumming on glass"),
    "typing-keys": (4, "Someone typing fast on a computer keyboard, keys clattering, in a quiet study"),
    "key-clink-doorframe": (2, "A bunch of old metal keys clinking as they are taken down from a hook, close"),
    "key-turn-clunk": (2, "A big old iron key turning in a heavy lock, a stiff grinding turn and a loud clunk, close"),
    "bricks": (2, "A hand pressing flat against a rough brick wall, a dry scrape of skin on brick, close, quiet room"),
    "scuttle-ttt": (3, "Something small scuttling quickly across a wooden floor in the dark, tiny taps, then silence"),
    "long-creak": (3, "A single long slow creak of an old wooden floorboard in a dark silent house at night"),
    "light-switch": (1, "An old light switch clicked on, a sharp click, close"),
    "boots-wet-steps": (3, "Rubber boots walking slowly up wet stone steps outside, squelching and splashing, close"),
    "mice-feet": (3, "Many tiny feet pattering and scampering overhead on wooden boards, faint and quick"),
    "teacup-china": (2, "A china teacup set down on its saucer, a delicate clink, close"),
    "stone-in-palm": (2, "A small smooth stone dropped into an open palm, a soft tap, then fingers closing round it"),
    "key-cold-clink": (2, "A heavy old iron key swinging and clinking against a door handle, close, quiet room"),
    "cold-air": (3, "A cold draught sighing through a gap from somewhere far below, a hollow low breath of air"),
    "chair-drag": (2, "A heavy wooden chair dragged a short way across a wooden floor, close"),
    "bulbs-buzz": (4, "Old coloured light bulbs flickering and buzzing electrically, a dry fizz, close"),
    "torch-click": (1, "A small torch switched on with a plastic click, close"),
    "unicycle": (3, "A single bicycle wheel rolling and creaking on a wooden stage, a squeaky axle going round"),
    "knife-thud-board": (2, "A thrown knife hitting a wooden board with a hard thud and a short metallic quiver"),
    "dogs-applause": (4, "A small audience of dogs barking and yapping excitedly together, then settling"),
    "chocolate-box": (2, "A paper box of chocolates opened and rustled, sweet wrappers crinkling, close"),
    "buttons-on-china": (2, "Two hard plastic buttons dropped onto a china plate, two small bright clicks, close, silent room"),
    "needle-ting": (1, "A thin steel sewing needle set down on a china plate, a single tiny high ting"),
    "hand-scuttle": (3, "Something with hard fingertips scuttling fast across a wooden table, sharp tapping clicks, then stopping"),
    "heartbeat": (4, "A slow deep human heartbeat, heard close and muffled, thumping steadily"),
    "armchair-settle": (2, "Someone sinking into an old leather armchair, the leather creaking and sighing, close"),
}
NEGATIVE = "low quality, music, speech, talking, singing, distortion, noise, bell, chime, beep, static"
BELL_OK = {"phone-ring", "handbell", "church-bell", "bell-three"}  # these may ring: no bell in their negative prompt
TARGET_DB = -20.0  # speech-like level, between the music beds (about -19) and the voices (-22)


# Rendering (sound audit, 2026-10-30). AudioLDM 2 was trained on 10 s clips: asked for 2 to 4 s it falls back on its
# favourite textures (bells, chimes, static), and one fixed seed gave every short prompt the same starting noise. So every
# effect is now rendered at GEN_SECONDS, the event is cut out of it afterwards (finish()), each key gets its own seed, and a
# listening model (gpt-audio through the gateway) checks the take; a take is kept only when the description matches.
GEN_SECONDS = 8.0
STEPS, GUIDANCE, CANDIDATES = 200, 5.0, 2
TRIES = 4  # seeds tried per key before giving up (the dud is removed, not kept)
LISTEN_MODEL = os.environ.get("SFX_LISTEN_MODEL", "gpt-audio")
LISTEN_BACKUP = os.environ.get("MODEL_LISTEN_BACKUP", "gemini-3-flash")  # hears the take when the main listener is down


def finish(wave, sr, path, ffmpeg, max_secs=None):
    """Cut the event out of the render (from its first loud moment, at most max_secs), fade, level, and write an MP3."""
    import numpy as np
    x = wave.astype(np.float32)
    env = np.convolve(np.abs(x), np.ones(400) / 400, mode="same")
    loud = np.flatnonzero(env > env.max() * 0.03)
    if len(loud):
        x = x[max(0, loud[0] - int(0.02 * sr)): min(len(x), loud[-1] + int(0.4 * sr))]
    if max_secs and len(x) > int(max_secs * sr):
        x = x[: int(max_secs * sr)]
    fade_in, fade_out = int(0.01 * sr), min(len(x) // 3, int(0.35 * sr))
    x[:fade_in] *= np.linspace(0, 1, fade_in)
    x[-fade_out:] *= np.linspace(1, 0, fade_out)
    rms = np.sqrt(np.mean(x ** 2)) + 1e-9
    x *= min(10 ** (TARGET_DB / 20) / rms, 10 ** (-1 / 20) / (np.abs(x).max() + 1e-9))  # level, never above -1 dBFS peak
    pcm = (np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes()
    subprocess.run([ffmpeg, "-v", "error", "-y", "-f", "s16le", "-ar", str(sr), "-ac", "1", "-i", "pipe:0",
                    "-ar", "44100", "-c:a", "libmp3lame", "-b:a", "128k", path], input=pcm, check=True)


def gateway():
    """Base URL and key of the gateway, from the project's .env files (same as the clip and voice tools)."""
    for f in (os.path.join(ROOT, "app", ".env.local"), os.path.join(ROOT, ".env")):
        if os.path.exists(f):
            for line in open(f, encoding="utf-8"):
                if "=" in line and not line.startswith("#"):
                    k, v = line.rstrip("\n").split("=", 1)
                    os.environ.setdefault(k.strip(), v.strip())
    return os.environ.get("INFISTAR_BASE_URL", "").rstrip("/"), os.environ.get("INFISTAR_API_KEY", "")


def describe(path, intent):
    """Ask the listening model what the file sounds like and whether it passes as `intent`. Returns (description, ok)."""
    import base64, json, urllib.request
    base, key = gateway()
    if not base or not key:
        raise SystemExit("no INFISTAR_BASE_URL / INFISTAR_API_KEY: cannot listen (use --no-listen to skip the check)")
    data = base64.b64encode(open(path, "rb").read()).decode()
    ask = ("You are checking a sound effect for a film. First, in one short sentence, say exactly what this recording sounds "
           "like (the object or event, not a mood). Then on a new line write MATCH: yes or MATCH: no. Say yes only if a "
           f"listener would accept it, without being told, as: {intent}. A bell, chime, beep, static or wind is not a match "
           "unless that is what was asked for.")
    body = {"model": LISTEN_MODEL, "modalities": ["text"], "messages": [{"role": "user", "content": [
        {"type": "input_audio", "input_audio": {"data": data, "format": "mp3"}}, {"type": "text", "text": ask}]}]}
    req = urllib.request.Request(f"{base}/chat/completions", data=json.dumps(body).encode(),
                                 headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"})
    try:
        text = json.load(urllib.request.urlopen(req, timeout=120))["choices"][0]["message"]["content"].strip()
    except Exception:
        # The listening model's channel is down (2026-11-11: every gpt-audio channel gone, six takes kept unheard):
        # the backup listener, a Gemini model on the gateway's own route, hears the same file and is asked the same.
        req = urllib.request.Request(f"{base.rsplit('/v1', 1)[0]}/v1beta/models/{LISTEN_BACKUP}:generateContent",
                                     data=json.dumps({"contents": [{"role": "user", "parts": [{"inlineData": {"mimeType": "audio/mp3", "data": data}}, {"text": ask}]}]}).encode(),
                                     headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"})
        parts = json.load(urllib.request.urlopen(req, timeout=120))["candidates"][0]["content"]["parts"]
        return (lambda t: (t, "match: yes" in t.lower()))(" ".join(p.get("text", "") for p in parts).strip())
    if "match:" not in text.lower():  # it answered without listening (rare); one more ask
        text = json.load(urllib.request.urlopen(req, timeout=120))["choices"][0]["message"]["content"].strip()
    ok = "match: yes" in text.lower()
    return text.replace("\n", " "), ok


def main():
    args = sys.argv[1:]
    force = "--force" in args
    listen = "--no-listen" not in args
    opt = lambda name, default, cast: cast(args[args.index(name) + 1]) if name in args else default
    base_seed = opt("--seed", 0, int)  # 0: a seed of its own per key (from its name); N: start every key from N
    steps, guidance, tries = opt("--steps", STEPS, int), opt("--guidance", GUIDANCE, float), opt("--tries", TRIES, int)
    gen_secs, out = opt("--gen-seconds", GEN_SECONDS, float), opt("--out", OUT, str)
    skip = {"--seed", "--steps", "--guidance", "--tries", "--gen-seconds", "--out"}
    ids = [a for i, a in enumerate(args) if not a.startswith("--") and (i == 0 or args[i - 1] not in skip)] or list(SFX)
    unknown = [i for i in ids if i not in SFX]
    if unknown:
        sys.exit(f"unknown sfx: {unknown}. Known: {', '.join(SFX)}")
    os.makedirs(out, exist_ok=True)
    todo = [i for i in ids if force or not os.path.exists(os.path.join(out, f"{i}.mp3"))]
    if not todo:
        print("all requested effects exist (use --force to remake)")
        return
    import zlib, torch, imageio_ffmpeg
    from diffusers import AudioLDM2Pipeline
    print(f"loading cvssp/audioldm2 (cache: {os.environ['HF_HOME']}) ...", flush=True)
    pipe = AudioLDM2Pipeline.from_pretrained("cvssp/audioldm2", torch_dtype=torch.float32)
    # diffusers 0.41 calls a helper that transformers 5 keeps on GenerationMixin rather than on GPT2Model.
    from transformers import GenerationMixin
    lm = pipe.language_model
    if not hasattr(lm, "_update_model_kwargs_for_generation"):
        lm._update_model_kwargs_for_generation = GenerationMixin._update_model_kwargs_for_generation.__get__(lm)
    ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
    log = open(os.path.join(out, "_listen.log"), "a", encoding="utf-8")
    gave_up = []
    for i in todo:
        secs, prompt = SFX[i]
        path = os.path.join(out, f"{i}.mp3")
        print(f"▶ {i}: {secs}s  ({prompt[:60]}...)", flush=True)
        kept = False
        for attempt in range(1, (tries if listen else 1) + 1):
            seed = (base_seed or zlib.crc32(i.encode()) % 100000) + 7919 * (attempt - 1)
            gen = torch.Generator("cpu").manual_seed(seed)
            # Several candidates; the pipeline ranks them with CLAP against the prompt and returns the best first.
            result = pipe(prompt, negative_prompt=NEGATIVE.split(", bell")[0] if i in BELL_OK else NEGATIVE, num_inference_steps=steps, audio_length_in_s=max(gen_secs, secs),
                          num_waveforms_per_prompt=CANDIDATES, guidance_scale=guidance, generator=gen)
            finish(result.audios[0], 16000, path, ffmpeg, max_secs=secs)
            if not listen:
                kept = True
                break
            try:
                text, ok = describe(path, prompt)
            except Exception as e:  # the listener is a check, not the render: keep the take and say so
                text, ok = f"listener failed: {str(e)[:100]}", True
            line = f"{i} try {attempt} seed {seed}: {'KEEP' if ok else 'reject'} | {text}"
            print("   " + line, flush=True)
            log.write(line + "\n"); log.flush()
            if ok:
                kept = True
                break
        if kept:
            print(f"   saved {path if os.path.splitdrive(path)[0] != os.path.splitdrive(ROOT)[0] else os.path.relpath(path, ROOT)}", flush=True)
        else:
            os.remove(path)
            gave_up.append(i)
            print(f"   gave up on {i} after {tries} takes: no file written", flush=True)
    if gave_up:
        print(f"not made (no convincing take): {', '.join(gave_up)}")


if __name__ == "__main__":
    main()
