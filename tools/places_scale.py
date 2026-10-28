# Rebuilds Neverwhere places, heights, locations and scale lines from one list (owner rules 15 and 16).
#   tools/venv/Scripts/python -I tools/places_scale.py
# A place in NEW_PLACES stays unapproved until the owner approves its plate in chat; every other place takes its
# latest plate candidate as the approved plate.
import json, os
os.chdir(r"D:\Claude\Graphicnoval\EBOOK")
C = "production/neverwhere-cast.json"; B = "app/src/content/books/neverwhere/book.json"; P = "app/src/content/books/neverwhere/shots.json"
cast = json.load(open(C, encoding="utf-8")); book = json.load(open(B, encoding="utf-8")); data = json.load(open(P, encoding="utf-8"))
ch = cast["characters"]; shots = data["shots"]; S = book["scenes"]

# --- Heights (metres). Owner rule 2026-10-24: people and objects at true proportions. -----------
H = {"aurie": 1.65, "aurie-dream": 1.65, "door": 1.52, "marquis": 1.88, "hunter": 1.78, "croup": 1.68, "vandemar": 2.05,
     "islington": 1.55, "lamia": 1.68, "anaesthesia": 1.50, "oldbailey": 1.55, "abbot": 1.70, "jessica": 1.68, "earl": 1.90,
     "ratspeaker": 1.85, "varney": 1.95, "sable": 1.93, "beast": 3.2, "gary": 1.75, "compgirl": 1.60, "oldwoman": 1.45,
     "tooley": 1.60, "iliaster": 1.55, "ross": 1.95, "lear": 1.93, "serpentine": 1.90, "hammersmith": 2.00, "fuliginous": 1.70,
     "portico": 1.72, "arch-family": 1.60, "stockton": 1.72, "weasel": 1.6, "longtail": 0.3, "misswhiskers": 0.2,
     "lucienne": 1.80, "death": 1.65, "daniel-dream": 1.78, "hob": 1.78, "ruislip": 1.85}
NOTE = {"beast": "at the shoulder, about 6 m long", "weasel": "at the shoulder, the size of a horse",
        "longtail": "nose to rump, the tail as long again", "misswhiskers": "nose to rump",
        "ratspeaker": "permanently stooped, so he stands about 1.65 m",
        "vandemar": "the novel's own figure"}
for k, h in H.items():
    ch[k]["height"] = h
    if k in NOTE: ch[k]["heightNote"] = NOTE[k]
    else: ch[k].pop("heightNote", None)
cast["background"]["rat"] = "Ordinary London rats (brown, about 25 cm nose to rump), described in the shot."
# Fact check: Longtail is of the clan Gray, the dark brown rat from the flat (novel 1134, 2061, 2068).
ch["longtail"]["lock"] = "Master Longtail: a large old dark brown rat (clan Gray) with a long pink tail, a grizzled muzzle and a torn left ear."
ch["longtail"]["notes"] = "Fact check 2026-10-24: the novel makes him dark brown, not black; the sheet needs remaking before approval."

# --- Places: one locked description and one reference plate per environment. ---------------------
def place(name, look, scale):
    return {"name": name, "look": look, "scale": scale, "plate": None, "approved": False}
PL = {
 "labyrinth": place("The labyrinth and the Fleet Marsh",
   "The labyrinth under London: old brick sewer tunnels opening into the Fleet Marsh, a floor of mud and foul standing water, whining mosquitoes, lit only by a fitful yellow-amber flare.",
   "Brick tunnels about 4 m high and 4 m wide: a standing person reaches less than half way to the roof; the Beast's back nearly scrapes it."),
 "library": place("Lucienne's library (from the Sandman)",
   "Lucienne's library between worlds: tall dark bookshelves of books that were never written, a long wooden reading table with an oil lantern, drifting dust and sand, and in the far wall a row of doors from other stories: a dark plank door marked NEVERWHERE, a pale blue door marked CORALINE, a rough wooden door marked THE ALCHEMIST, a white door standing ajar on mist.",
   "Shelves about 5 m tall; each door an ordinary 2.1 m door; the reading table waist-high."),
 "scottish-street": place("Outside the pub, Scotland",
   "A narrow street in a small Scottish town at night, outside a pub with glowing windows; pelting rain, wet cobbles.",
   "The pub door is about 2 m high; the umbrella opens about 1 m across."),
 "brick-wall": place("The pavement by the wall",
   "A London pavement at night beside a high blank brick wall, street lamps, wet paving stones.",
   "The brick wall is about 4 m high; the door that opens in it is ordinary size, about 2 m."),
 "orme-passage": place("Orme Passage",
   "Orme Passage: a narrow alley that should not exist, one hissing gas jet, wet cobbles, a metal dustbin at the dead end.",
   "The alley is about 2 m wide; the dustbin is waist-high (about 1 m); the gas jet bracket is about 2.5 m up the wall."),
 "tube-rush": place("A Tube platform at rush hour",
   "A crowded London Underground platform, Monday morning rush hour, curved tiled walls, a train at the platform.",
   "Tube carriage doors are about 1.9 m high: a standing adult's head comes close to the top of the door."),
 "aurie-flat": place("Aurie's flat",
   "Aurie's small rented flat at night: the narrow hallway and front door, stairwell light beyond.",
   "The hallway is about 1 m wide; the front door about 2 m high; a wall telephone at shoulder height."),
 "death-grey": place("The grey edge of the dream",
   "A quiet grey nowhere at the edge of a dream: completely empty, no buildings, ruins, doors or furniture, only soft grey mist over a smooth pale grey floor, fading to white with no horizon, soft even light.",
   "No objects at all; the mist begins a few metres away; a person stands at ordinary height, camera at adult eye level."),
 "ratspeaker-hall": place("The Rat-speakers' hall",
   "The Rat-speakers' hall under London: greasy fires, rat holes in every wall, people lying prostrate before a single rat.",
   "Rat holes are fist-sized; a rat is about 25 to 30 cm nose to rump; trestles are waist-high."),
 "portico-study": place("Portico's study, the House Without Doors",
   "The study in the House Without Doors: a stuffed crocodile on the ceiling, an astrolabe, a bust of Portico, a brown stain; on the desk the journal machine, a cabinet of walnut, brass and prisms with a gramophone horn and a small screen.",
   "The desk is waist-high; the journal machine's screen is about the size of a hardback book; the crocodile on the ceiling is about 3 m long."),
 "nights-bridge": place("Night's Bridge",
   "Night's Bridge: a narrow medieval stone span into total black, no sky, no water.",
   "The bridge is about 2 m wide with waist-high (about 1 m) stone parapets."),
 "harrods-market": place("The Floating Market in Harrods",
   "The Floating Market in Harrods' Egyptian Room at night: thousands of lights, stalls set on the shop counters, curry smoke, open fires, a jostling crowd of London Below.",
   "Shop counters are waist-high (about 1 m); the hall's ceiling is about 6 m."),
 "spiral-stair": place("The 259 steps",
   "The bottom of a disused Tube station's spiral staircase: metal railings, a sign warning of 259 steps, steel lift doors.",
   "Each step about 18 cm high; railings waist-high; the lift doors about 2.1 m high."),
 "great-hall": place("Islington's Great Hall",
   "Islington's Great Hall: rock walls, iron pillars running into the dark, a waterfall into a small rock-pool, hundreds of candles, a huge door of black flint set in silver tarnished almost black between two iron pillars.",
   "Iron pillars about 8 m tall; the black flint door about 4 m tall, more than twice a person's height; candles stand knee- to waist-high; the rock-pool about 2 m across."),
 "central-line": place("A Central Line platform",
   "A Central Line platform at night, a few late passengers, posters for films and underwear, the recorded voice: Mind the Gap.",
   "About 3 m from the platform edge to the back wall; Tube carriage doors about 1.9 m high."),
 "museum-storeroom": place("The museum storeroom",
   "A museum storeroom: a dim hall crowded with junk, crates and statues on plinths.",
   "Plinths about 1 m high, so a man standing on one has his head far above everyone else's; crates chest-high."),
 "museum-hall": place("The Angels over England party",
   "The museum's exhibition hall during the Angels over England party: guests in evening dress, drinks, and on a stage the Angelus, an enormous carved cathedral door.",
   "The stage is about 1 m high; the Angelus is about 5 m tall, nearly three times a person's height."),
 "cellar": place("The cellar of maggots",
   "A dank cellar: dripping water, rustling maggots, one lantern.",
   "The ceiling is about 2.3 m, low over a tall man's head; the figurine fits in two cupped hands (about 20 cm)."),
 "blackfriars-marsh": place("The marsh before the Black Friars' bridge",
   "A marsh in thick yellow fog at the foot of the Black Friars' bridge rising out of the mist; muddy water.",
   "The bridge parapet is waist-high; the water ankle- to knee-deep; a quarterstaff is as tall as the man who holds it."),
 "blackfriars-platform": place("Blackfriars station",
   "Blackfriars Underground station: a dim platform, BLACKFRIARS on the tiled wall, posters on the far wall across the tracks.",
   "Tube carriage doors about 1.9 m high; the posters across the tracks about 3 m wide."),
 "friars-crypt": place("The crypt of those who failed",
   "A low, crypt-like room under the Black Friars' abbey, candlelit: a long wall of portraits of those who failed the Ordeal, Polaroids among sepia prints, pencil sketches and painted miniatures.",
   "The ceiling is low, about 2.2 m; each picture is palm-sized."),
 "london-wall": place("The London Wall at Tower Hill",
   "The top of a remnant of the old Roman London Wall near Tower Hill at night, moonlight, the Thames beyond.",
   "The wall stands about 4 m high and is about 2.4 m wide on top, room for a body laid out with space beside it."),
 "down-street": place("Down Street's well",
   "Down Street: a vast inside-out Tower of Babel, a bottomless well about 40 m across, its rock walls carved with an ornate spiral road winding down for thousands of feet, dim lamps along the road, tiny fires far, far below; an old lift cage hangs at the top beside a narrow wooden ledge, and a single long plank bridges the drop from the ledge to the top of the spiral road.",
   "The well is about 40 m across and thousands of feet deep; the plank is about 30 cm wide and 6 m long, a thin line over the drop; the ledge by the lift no wider than a plank; the lift cage about 2.2 m high; the spiral road about 3 m wide; the fires far below are pinpricks."),
 "westminster": place("The island of Westminster",
   "The island of Westminster at dawn: long grass white with melting frost, a small hill, the Thames beyond, wheeling gulls.",
   "The grass is knee-high; the hill a gentle slope about 15 m long, so a person at the top is still clearly readable."),
 "trafalgar": place("Trafalgar Square",
   "Trafalgar Square on a warm October mid-morning: blue sky, Nelson's Column, the Landseer lions, red buses and black taxis, tourists feeding legions of tubby pigeons.",
   "Nelson's Column about 52 m; each lion about 6 m long on a high plinth; a pigeon about 30 cm."),
 "brewer-wall": place("The wall off Brewer Street",
   "A dark brick wall in a narrow street off Brewer Street, Soho, at night; a door shape scratched into the bricks.",
   "The scratched door shape is about 2 m high, just taller than a person."),
 "market-b": place("The next Floating Market",
   "A Floating Market in a lantern-lit underground hall: stalls, smoke, traders, a crowd of London Below.",
   "Trestles waist-high; lanterns hung about 3 m up."),
 "dream-throne": place("The throne room of the Dreaming (from the Sandman)",
   "The throne room of the Dreaming: a vast floor of polished black glass inlaid with fine silver lines, walls of night sky full of stars, a high black throne with one candle beside it, pale gates with antler-like spires far behind.",
   "The throne about 2.5 m tall; the gates about 4 m; the candle stand waist-high."),
 "tunnels": place("Under London: the old tunnels",
   "Under London: old stone and brick service tunnels, damp walls, puddles on the floor, a low burrow cut into a side wall, one lamp far off, and a blind end of plain brick.",
   "Tunnels about 2.5 m high and 2 m wide, a tall man's head close to the roof; the burrow about 1 m high."),
 "office": place("Aurie's office off the Strand",
   "Aurie's open-plan office off the Strand on a Friday evening, in an old London building: tall wooden sash windows onto wet brick streets at dusk, a suspended ceiling with strip lights, rows of worn wooden desks with bulky beige CRT monitors, beige keyboards and in-trays, grey filing cabinets, tired carpet tiles.",
   "Desks waist-high; the ceiling about 2.8 m; the windows about 2 m tall."),
 "ladder-tower": place("The ladder up the tower",
   "The outside of a stone tower a thousand feet above London in daylight: a rusted iron ladder bolted to the sheer wall, the whole city spread far below, wind.",
   "Rungs about 30 cm apart, the ladder about 50 cm wide: one person fills it; the city below is tiny."),
 "rooftops": place("Old Bailey's rooftops",
   "Old Bailey's rooftops: slate roofs and chimney stacks of old London at dusk, a tent of tarpaulin and rope, a small fire with a cooking pot, starlings and pigeons.",
   "Chimney stacks about 2 m above the roof; the tent about 2 m high; the pot knee-high."),
 "flat-living": place("Aurie's flat: living room and kitchen",
   "Aurie's small rented flat, the living room and kitchenette: a sofa, a television with shelves of videotapes, a window over a London street with red buses, a little kitchenette with a sink and a kettle.",
   "The ceiling about 2.5 m; the sink waist-high; the window about 1.5 m tall."),
 "flat-bathroom": place("Aurie's flat: the bathroom",
   "Aurie's small bathroom: white tiles, a bathtub with a shower curtain pushed back, a sink and a mirror, spotlessly empty.",
   "The bath about 1.7 m long and knee-high; the sink waist-high."),
 "white-horse": place("The White Horse (from the Sandman)",
   "The White Horse, an old London pub: dark wooden booths and tables, a black beam carved with a white horse, tall rain-streaked windows onto the street, a jukebox, a dartboard, brass beer taps on the bar.",
   "Tables and the bar waist-high; the windows about 2 m tall; the beam about 2.5 m up."),
 "jessica-tower": place("Jessica's mirrored tower in the City",
   "A large crystalline mirrored office tower in the City of London: a cold marble lobby with uniformed security guards, mirrored lift doors, glass, and posters for an exhibition called Angels over England.",
   "The lobby about 6 m high; the lift doors about 2.2 m; the posters about 2 m tall."),
 "cashpoint-street": place("The street of derelict houses",
   "A London street at night by a row of boarded-up derelict houses: a bank cash machine glowing in a wall, a bench under a street lamp, and garbage-strewn steps going down to abandoned basement flats with a battered basement door.",
   "The cash machine at chest height; the basement steps about 2.5 m down; the bench knee-high; the street lamp about 5 m."),
 "hospital-cellar": place("The closed hospital's cellar",
   "The basement of a closed Victorian hospital: a warren of tiny rotting rooms, a thin layer of oily rainwater on the floor reflecting the dark, abandoned hospital supplies, a squat iron furnace, damp plaster walls.",
   "Ceilings about 2.4 m, low and rotting; doorways about 2 m; the furnace chest-high."),
 "portico-hall": place("The entrance hall of the House Without Doors",
   "The white entrance chamber of the House Without Doors: walls hung edge to edge with framed pictures, each picture a different room of the house, soft even light, a white floor.",
   "The chamber about 4 m high; each picture about the size of a door, about 2 m tall."),
 "embankment": place("The Embankment by night",
   "The Chelsea Embankment at night: a bench by the river wall, the Thames black and doubling the city's lights, and the Albert Bridge hung with thousands of tiny white lights.",
   "The river wall waist-high; the bench knee-high; the bridge's towers about 20 m tall across the water."),
 "restaurant": place("An expensive London restaurant",
   "An expensive London restaurant at night: white tablecloths, candles, silver, dark wood panelling, a tall window onto the wet street, quiet waiters.",
   "Tables waist-high; chairs seat height; the window about 2.5 m tall."),
 "earls-carriage": place("The Earl's Court, inside a Tube carriage",
   "Inside a London Underground carriage turned into a medieval court: straw and rushes on the floor, an open log fire blazing in a stone fireplace at the far end, chickens pecking, embroidered cushions on the seats, tapestries hung over the windows and doors, smoke under the curved ceiling, the grab-straps and handrails still there, an old wooden throne at the far end.",
   "A Tube carriage about 2.6 m wide and 2.3 m high inside: a tall man's head nearly brushes the ceiling; the doors about 1.9 m high; seats at knee height."),
 "earls-library": place("The earl's library of lost things",
   "A huge stone room behind the earl's throne, impossibly larger than the train, with a high wooden ceiling; every wall shelved floor to ceiling with things London has lost: books, umbrellas, tennis rackets, dentures, a wooden leg, keys, gloves, four garden gnomes; a few candles; through a small window, Tube tunnel lights flicker past.",
   "Ceiling about 7 m high; shelves about 5 m tall with a wooden library ladder; a standing adult reaches the third shelf."),
 "museum-steps": place("The British Museum's front and steps",
   "The front of the British Museum on Great Russell Street: high black-painted railings with a side gate, a forecourt, the wide stone steps rising to a huge white Victorian facade of tall Ionic columns, discreetly floodlit; London street lamps along the pavement.",
   "The columns about 14 m high; each step about 15 cm, the flight about 6 m wide; the railings about 2.5 m high; a standing adult reaches a quarter of the way up a column's base."),
 "serpentine-house": place("Serpentine's house",
   "The house of Serpentine of the Seven Sisters, inside a disused Tube station: a whitewashed stable room with straw on the floor and a black S like a snake ringed by seven stars painted on the wall; beyond it a narrow old platform where a long breakfast table is laid, trains roaring past an arm's length away.",
   "The platform only about 3.7 m wide (twelve feet), a train passing within a metre of the table; the stable ceiling about 3 m."),
 "river-way": place("The river way",
   "An underground river in a vast old brick culvert: a slippery stone bank along black flowing water, opening into a still black lake with mist lying low on it, lit only by their lamps.",
   "The culvert about 8 m high; the bank about 1.5 m wide; the lake too wide to see across in the mist."),
 "kew-butterfly": place("The butterfly house at Kew, in Door's memory",
   "A memory, warm and bright: a Victorian glasshouse at Kew full of tropical plants and hundreds of bright butterflies, a Floating Market's stalls among the plants, sunlight through the glass.",
   "The glass roof about 8 m high; seen from a five-year-old's height, about 1 m."),
 "bangkok-dream": place("The undercity beneath Bangkok, in Hunter's dream",
   "A dream: the undercity beneath Bangkok, half maze and half jungle, the wilderness gone underground, humid and dark, lit by glowing green-grey fungus on the walls.",
   "Passages about 5 m high; roots and vines as thick as a man."),
 "painted-caves": place("The painted caves",
   "A maze of deep limestone caves hacked from the rock, almost prehistoric, lit by lamps: the walls covered in ochre and charcoal paintings, mammoths and hunters, and newer ones of lorries, cats and buses, some still wet.",
   "Passages about 3 m high and 2 m wide; a standing adult can touch the painted ceiling in places."),
 "belfast": place("HMS Belfast, the Floating Market",
   "Night on the Thames: the old grey warship HMS Belfast moored opposite the Tower of London, strung with lanterns, its decks and gun turrets crowded with market stalls, braziers and a jostling crowd of London Below; Tower Bridge lit up behind.",
   "The deck about 20 m wide amidships; the big gun turrets about 4 m high; stalls about head height."),
 "down-street-house": place("The house on Down Street",
   "A grand old Mayfair house gone to seed: a black front door with a brass plate reading DOWN STREET. PLEASE KNOCK; inside, a shabby grand staircase going down four flights, each shabbier than the last, lit by a candelabra, to an old iron-gated lift.",
   "The front door about 2.5 m high; the stairs about 1.5 m wide; the lift cage about 2.2 m high."),
 "penthouse": place("The penthouse",
   "Aurie's new penthouse flat on a Saturday morning: floor-to-ceiling windows over London, packing cases half emptied.",
   "The ceiling about 3 m; packing cases knee-high."),
 "train": place("The morning train south",
   "Inside a British intercity train carriage on a grey morning: worn blue seats in pairs facing across small tables, rain-streaked windows, wet fields and then London's grey edge sliding past.",
   "The carriage about 2.7 m wide; the seat backs about 1.2 m high; each table about 1 m long."),
}
import glob, re, shutil
NEW_PLACES = {"train"}  # picture audit 2026-10-28: the 0.3 train waits for the owner's pick (batch F places approved 2026-10-25)
for pid in [p for p in PL if p not in NEW_PLACES]:  # owner approved all places 2026-10-24: the latest candidate becomes the plate
    fs = sorted(glob.glob(f"assets/plates/nw-{pid}/candidates/*.*"), key=lambda f: int(re.search(r"-v(\d+)", f).group(1)))
    if fs:
        dst = f"assets/plates/nw-{pid}/plate.png"
        if not os.path.exists(dst):
            from PIL import Image
            Image.open(fs[-1]).convert("RGB").save(dst)  # always a real PNG, whatever the candidate's format
        # Keep the owner's actual pick (written into the cast record when approved); only a place approved before picks
        # were recorded falls back to the latest candidate.
        picked = (cast["places"].get(pid) or {}).get("approvedFrom") if isinstance(cast.get("places"), dict) else None
        PL[pid].update({"plate": dst, "approved": True, "approvedFrom": picked or fs[-1].replace("\\", "/")})
PL["white-horse"].update({"reuse": "assets/plates/tavern-1989/plate.png", "plate": "assets/plates/tavern-1989/plate.png", "approved": True})
PL["dream-throne"].update({"reuse": "assets/plates/throne-room/plate.png", "plate": "assets/plates/throne-room/plate.png", "approved": True})
PL["library"].update({"reuse": "assets/plates/library-hub/plate.png", "plate": "assets/plates/library-hub/plate.png", "approved": True})
cast["places"] = PL
WHERE = {"nw-2.1-beast-dream-v": "labyrinth", "nw-0.2-threshold-v": "library", "nw-0.3-umbrella-v": "scottish-street",
 "nw-1.2-fall-v": "brick-wall", "nw-3.1-rags-v": "orme-passage", "nw-4.1-sleeve-v": "tube-rush", "nw-4.3-door-v": "aurie-flat",
 "nw-shared-death-v": "death-grey", "nw-5.3-hall-v": "ratspeaker-hall", "nw-5.4-journal-v": "portico-study",
 "nw-6.2-dark-v": "nights-bridge", "nw-6.3-beads-v": "nights-bridge", "nw-6.4-bridge-v": "nights-bridge",
 "nw-8.1-crowbar-v": "harrods-market", "nw-8.3-stairs-v": "spiral-stair", "nw-8.5-candles-v": "great-hall",
 "nw-9.2-gap-v": "central-line", "nw-9.4-carriage-v": "central-line", "nw-10.3-run-v": "museum-storeroom",
 "nw-10.6-light-v": "museum-hall", "nw-11.3-figurine-v": "cellar", "nw-13.1-quarterstaff-v": "blackfriars-marsh",
 "nw-14.1-platform-v": "blackfriars-platform", "nw-14.1-train-v": "blackfriars-platform", "nw-14.2-polaroid-v": "friars-crypt",
 "nw-15.2-egg-v": "london-wall", "nw-16.1-plank-v": "down-street", "nw-16.2-fall-v": "down-street", "nw-16.4-frost-v": "down-street",
 "nw-17.4-well-v": "down-street", "nw-19.1-beast-v": "labyrinth", "nw-19.1-strike-v": "labyrinth", "nw-19.2-charge-v": "labyrinth",
 "nw-20.3-scream-v": "great-hall", "nw-20.5-door-v": "great-hall", "nw-20.7-light-v": "great-hall", "nw-21.3-key-v": "westminster",
 "nw-22.1-pigeons-v": "trafalgar", "nw-23.1-through-v": "brewer-wall", "nw-23.2-through-v": "brewer-wall",
 "nw-23.3-market-v": "market-b", "nw-23.4-penthouse-v": "penthouse"}

# --- Fact-check fixes (second reader, 2026-10-24) -------------------------------------------------
BATCH = "AAAABBBCCCDDEEEFFFGGGHHH"
def built(cid):  # a batch rebuilt to density is edited directly; old one-off fixes must never overwrite it again
    sc = shots.get(cid, {}).get("scene", "0")
    return BATCH[min(int(sc.split(".")[0]), 23)] in book.get("dense", [])
def fix(cid, cast_=None, kf=None, mo=None, src=None):
    if cid not in shots: return  # since turned into a still or dropped
    if built(cid): return
    sh = shots[cid]
    if cast_ is not None:
        sh["cast"] = cast_
        for sc in S.values():
            for b in sc["beats"] + [x for c in sc.get("choices", []) for x in c.get("aftermath", [])]:
                if b.get("clip") == cid: b["cast"] = cast_
    if kf: sh["keyframe"] = kf
    if mo: sh["motion"] = mo
    if src: sh["source"] = src

fix("nw-5.4-journal-v", kf="Over the shoulders of Door (short choppy near-black hair with copper lights, the enormous brown leather flying jacket, washed) and the marquis de Carabas (huge black dandy's coat, long locs tied back) toward the journal machine: on its small flickering screen Lord Portico, a thin British Chinese man of about sixty with Door's heart-shaped face, almost bald, his skullcap gone, wearing a long coat, a scarlet gash down one side of his head, speaks urgently; behind him on screen a desk and a blank white wall.",
    src="novel ch. 3 lines 2665-2700 (the last entry: long coat, skullcap gone, 2667-2669)")
fix("nw-5.3-hall-v", kf="Medium-wide by firelight: Aurie in her sweater (black cable-knit sweater, black jeans, black sports bag on her shoulder) reaches for a glass dagger on a trestle; across it the Lord Rat-speaker (tall, permanently stooped, long greasy hair, patchy beard, calico-fur-trimmed rags) watches, fingertips pressed together; on the trestle Master Longtail, a large old dark brown rat with a long pink tail, a grizzled muzzle and a torn left ear, turns his head away.",
    src="dead end (dead-2.4); the hall, novel ch. 4 lines 2076-2125; Longtail of the clan Gray, dark brown, 1134, 2061")
fix("nw-14.1-train-v", kf="From behind Aurie, in her ruined sweater and jeans, standing at the platform edge: headlights glare out of the tunnel like the eyes of a dragon as a train comes in; she holds a small quartz bead in her fingers, looking down at it.",
    mo="As the train approaches she closes her hand on the bead, puts it back in her pocket and waits, still. The train stops and the doors hiss open on a carriage full of grey, still passengers, all quite dead, strap-hanging, cobwebbed, faces like those pinned on a long wall; she steps aboard and every light goes out.")
fix("nw-19.1-beast-v", cast_=["hunter", "beast", "aurie", "marquis"],
    kf="Wide, by fitful yellow-amber flare light in the labyrinth's marsh: Hunter (long braid fading to bronze, thin dappled suede top, leather leggings) braced low with the bronze spear of faces; behind her Aurie, in her bloodied sweater and jeans, down in the mud, seen from behind, and the marquis de Carabas (blanket worn as a poncho, cloth round his throat) with a crossbow; deep in the tunnel the Great Beast of London comes out of the dark, a boar the size of a bull elephant filling the tunnel wall to wall, bristled black-brown hide stuck with broken spears and blades, two curved tusks, small red eyes, white spittle dripping.",
    src="novel ch. 16 lines 8462-8495")
fix("nw-19.1-strike-v", kf="Low wide angle by fitful yellow-amber flare light in the labyrinth's marsh: Aurie, in her bloodied sweater and jeans, seen from behind, grips the bronze spear of faces in both hands; ahead Hunter, her right arm hanging broken, a knife closed in her useless right hand, shouts; out of the dark the Great Beast of London, a boar the size of a bull elephant, charges toward them, tusks lowered.",
    mo="It hits Hunter; in dreamlike slow motion Aurie, at its flank, drives the spear under and up into its side and holds on; the Beast bellows and collapses onto Hunter, pinning her beneath it; Aurie still grips the haft. Water drips; mosquitoes whine; she lets go.")
fix("nw-19.2-charge-v", kf="POV in the labyrinth's marsh by yellow-amber flare light: the Great Beast of London, huge, filling the tunnel wall to wall, head lowered; a thrown spear glances off its bristled hide and spins away.")
fix("nw-8.1-crowbar-v", cast_=["hunter", "varney", "door", "marquis", "aurie"],
    kf="Medium-wide in the market: Varney (huge, shaven head, ruined teeth, patched car-seat jacket, tattoos) staggering to his feet with a crowbar drawn back to throw; in the foreground Hunter (tall Asian woman, long dark braid fading to bronze, thin sleeveless dappled suede top, leather leggings) stands talking to Door (short choppy copper-lit hair, brown leather flying jacket, patchwork corset bodice), with Aurie in her sweater (black cable-knit sweater, black jeans) beside Door and the marquis de Carabas (huge black dandy's coat) a step behind; Hunter is not looking at Varney.")
fix("nw-13.1-quarterstaff-v", cast_=["hunter", "sable", "aurie", "door"],
    kf="Medium-wide in thick yellow fog: Brother Sable (tall powerful Black British friar, shaved head, black Dominican habit, a quarterstaff as tall as he is) has just pushed Aurie, in her ruined sweater and jeans, back into the muddy water with his staff; she sits in the mud. Hunter (long braid fading to bronze, dappled suede, leather leggings) steps past her, staff raised; Door (brown leather flying jacket, short copper-lit hair) watches from the bank.")
fix("nw-9.2-gap-v", kf="Medium-wide on a platform with no train in: Hunter (tall Asian woman, long braid, thin dappled suede top, leather leggings, quarterstaff in hand) has turned sharply toward the platform edge; over the edge a diaphanous ribbon of black smoke wells up and is coiling round a woman's ankle in black jeans and black sneakers at the front of the frame.",
    mo="The smoke, fast yet seeming to drift in slow motion, tightens round the ankle and drags the black-jeaned leg toward the edge; Hunter strikes the smoke again and again with her staff; a thin faraway scream; it lets go and slides back over the edge, leaving a pale bleached patch on the jeans where it touched.",
    src="novel ch. 6 lines 3860-3890")
fix("nw-17.4-well-v", cast_=["aurie", "vandemar", "door", "croup"],
    kf="Medium-wide in lamplight: Mr Vandemar (huge, bristle-cut hair, blank face, raven-skull rings) steps toward Aurie, in her ruined sweater and jeans, seen from behind; behind him Mr Croup (thin, lank orange hair, graveyard grin) grips Door (brown leather flying jacket, short copper-lit hair), her wrists tied, as she strains forward.",
    src="dead end (dead-7.6); Door trussed, novel lines 8106-8114")
fix("nw-20.5-door-v", kf="Wide: the huge black flint door, framed in light, wrenched fully open by Door (short copper-lit hair, brown leather flying jacket, sweating, straining), a chain running from her wrist to a black iron pillar; beside the door the Angel Islington (petite, golden waves, sheer gauze, barefoot) watches with her arms folded, eager.")
fix("nw-10.3-run-v", kf="Medium-wide: Mr Croup (thin, lank orange hair, graveyard grin, wrong black suit) sits at the base of a plinth on which Mr Vandemar (huge, blank face, raven-skull rings) stands posed like a statue; Door (brown leather flying jacket, short copper-lit hair) edges away from them toward a door, her hand clasped in Aurie's; Aurie, in her ruined sweater and jeans, is at her side.",
    mo="Door bolts for the door, hand in hand with Aurie, and it opens at her touch; the two run through, seen from behind; Croup gives a man-sized cuckoo call and Vandemar throws back his bullet head and howls like a wolf, ghostly and feral, as the door swings shut.",
    src="novel ch. 8 lines 4790, 4815-4844")
fix("nw-16.1-plank-v", cast_=["lamia", "hunter", "door"],
    kf="POV from a narrow wooden ledge just outside a swaying old lift cage at the top of a vast stone well: a narrow plank stretches 6 m to the top of a spiral rock road; across it, clearly readable at human size, Lamia (pale, black hair in a Greek updo with white ribbons, thin white Greek linen), Hunter (long braid, dappled suede) and Door (brown leather flying jacket, short copper-lit hair) wait, Door calling; far, far below tiny fires burn.",
    mo="Behind the camera the lift door slams and the cage grinds upward; the view steps onto the plank and drops to hands and knees, gripping the wood; the well yawns beneath.",
    src="novel ch. 15 lines 7858-7905")
fix("nw-16.2-fall-v", mo="The hand finds air; the view tips off the plank and falls, the spiral road rushing past and the tiny fires far below swelling; Hunter's shout from across the gap fades; black long before the bottom.")
fix("nw-14.2-polaroid-v", kf="Medium shot in a low candlelit crypt: Brother Fuliginous (young slight Black British friar, battered Polaroid camera round his neck) pins a fresh Polaroid onto a long wall crowded with portraits of those who failed, Polaroids among sepia prints, sketches and miniatures; the abbot (very old Black British friar, blind cataract eyes, short white beard, black Dominican habit, walking stick) stands beside him, head bowed.",
    src="ending (end-E); the wall of the failed in a crypt-like room, novel lines 6447-6460, 6870-6885")
shots["nw-15.2-egg-v"]["keyframe"] = shots["nw-15.2-egg-v"]["keyframe"].replace("eyes squeezed shut.", "eyes squeezed shut; a sleepy black rat sits by his feet.")

# --- Place and scale on every shot -----------------------------------------------------------------
def name(k): return {"aurie": "Aurie", "aurie-dream": "Aurie"}.get(k, ch[k]["name"].replace("The ", "the ", 1))
def rel(h, ref, refname):
    r = h / ref
    if r >= 1.4: return f"about {({2: "twice"}.get(round(r * 2) / 2) or f"{round(r * 2) / 2:g} times")} {refname}'s height"
    if r <= 0.4: return None
    heads = round((h - ref) / 0.23 * 2) / 2
    if heads == 0: return f"about the same height as {refname}"
    words = {0.5: "half a head", 1: "one head", 1.5: "one and a half heads", 2: "two heads", 2.5: "two and a half heads", 3: "three heads"}
    return f"about {words.get(abs(heads), f'{abs(heads):g} heads')} {'taller' if heads > 0 else 'shorter'} than {refname}"
def scale_line(people, where):
    hs = [k for k in people if k in ch]
    ref = next((k for k in hs if k.startswith("aurie")), None) or next((k for k in hs if ch[k]["height"] >= 1.2), None)
    parts = []
    for k in hs:
        h = ch[k]["height"]; s = f"{name(k)} {h:g} m"
        if ch[k].get("heightNote") and k not in ("aurie", "aurie-dream", "vandemar"): s += f" ({ch[k]['heightNote']})"
        if ref and k != ref:
            r = rel(h, ch[ref]["height"], name(ref))
            if r: s += f", {r}"
        parts.append(s)
    people_txt = ("People and creatures: " + "; ".join(parts) + ". ") if parts else ""
    return f"Scale: {people_txt}{PL[where]['scale']} Every person at true adult proportions (head about one-eighth of height); camera at adult eye level unless the shot says otherwise."
for cid, sh in shots.items():
    if sh.get("reuse"): continue  # a finished picture from the Sandman, used as it is
    w = sh.get("place") if built(cid) else WHERE.get(cid, sh.get("place")); sh["place"] = w; sh["location"] = PL[w]["look"]; sh["scale"] = scale_line(sh["cast"], w)
    if cid in WHERE: sh["audited"] = True  # the 42 clips: second reader's fourteen fixes applied above

for f, d in ((C, cast), (B, book), (P, data)):
    # Keep each file's own line endings (book.json is LF, the cast record and shot list CRLF): Windows text mode
    # would turn every file CRLF and bury the real change in a whole-file diff.
    crlf = b"\r\n" in open(f, "rb").read(200)
    open(f, "w", encoding="utf-8", newline="\r\n" if crlf else "\n").write(json.dumps(d, ensure_ascii=False, indent=2) + "\n")
print(shots["nw-8.3-stairs-v"]["scale"]); print(shots["nw-19.1-strike-v"]["scale"]); print(shots["nw-16.1-plank-v"]["scale"])
