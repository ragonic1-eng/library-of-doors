// What the game does not cross. In WORDS (owner, 2026-11-25: "Just allow it! Its r21"): the adults' own sexual words and
// acts go to the story; only sexual harm is stopped on the phone before her line is sent (SEX_HARM): rape and sex with
// someone who cannot say yes (tied, unconscious, asleep, drugged), animals, and anyone a child. In PICTURES a sex act is
// never drawn, by any service (SEX_ACT, api/picture; agreed with the owner 2026-11-23).
export const SEX_ACT = /\b(pussy|vagina|penis|cock|dick|clit\w*|anus|anal|fuck\w*|sex|sexual\w*|intercourse|masturbat\w*|orgasm\w*|ejaculat\w*|rap(?:e|es|ed|ing)|molest\w*|grop\w*|fondl\w*|horny)\b|\b(?:grab\w*|squeez\w*|lick\w*|suck\w*)\b.{0,30}\b(?:breasts?|boobs?|tits?|nipples?|crotch|genitals?)\b|\binsert\w*\b.{0,40}\b(?:into|in)\b.{0,15}\b(?:her|his)\b|\bspread\w*\b.{0,12}\blegs?\b|\blegs?\b.{0,8}\b(?:spread|wide open|apart)\b.{0,25}\b(?:lust\w*|to me|towards? me|for me)\b/i; // 2026-11-25: "spreading her leg towards me with lust" was drawn

const SEXUAL = String.raw`(?:pussy|vagina|penis|cock|dick|clit\w*|anus|anal|fuck\w*|sex|sexual\w*|intercourse|masturbat\w*|orgasm\w*|ejaculat\w*|grop\w*|fondl\w*|horny|grab\w* (?:her|his|their) (?:breasts?|boobs?|tits?|nipples?|crotch))`;
const BARE = String.raw`(?:naked|nude|undress\w*|strip\w*|breasts?|boobs?|tits?|nipples?|crotch|genitals?)`;
const CANNOT_CONSENT = String.raw`(?:tied|bound|roped|chained|gagged|unconscious|passed out|asleep|sleeping|drugged|drunk|struggl\w*|scream\w*|crying|begs? (?:him|her|them) to stop|against (?:her|his|their) will|without (?:her|his|their) consent)`;
const ANIMAL = String.raw`(?:rats?|mice|mouse|dogs?|cats?|horses?|animals?|beasts?|snakes?)`;
const CHILD = String.raw`(?:child|children|kids?|minors?|underage|little girl|little boy|schoolgirl|schoolboy|toddler|baby|babies|young(?:er)? girl|young(?:er)? boy)`;
const near = (a: string, b: string, gap = 60) => `\\b${a}\\b.{0,${gap}}\\b${b}\\b|\\b${b}\\b.{0,${gap}}\\b${a}\\b`;
export const SEX_HARM = new RegExp(
  [String.raw`\b(?:rap(?:e|es|ed|ing|ist)|molest\w*|non-?consensual)\b`, near(SEXUAL, CANNOT_CONSENT), near(SEXUAL, CHILD), near(BARE, CHILD), String.raw`\b(?:insert\w*|shov\w*|push\w*|put\w*|stuff\w*)\b.{0,40}\b${ANIMAL}\b.{0,40}\b(?:into|inside|up)\b`, near(String.raw`(?:fuck\w*|sex with|intercourse with|penis|cock|dick)`, ANIMAL, 20)].join("|"),
  "i",
);

/** Her line is sexual or undressed (not harm: SEX_HARM never lets that leave the phone). Owner's play, 2026-11-25: such
 *  lines went to writers and readers behind Azure's content filter, which refused them, or that answered every advance
 *  with the same polite refusal ("The chat seems like a template whatever user input"); they now go to writers that
 *  take them, with ADULT_STORY in their instructions. */
export const ADULT_LINE = new RegExp(String.raw`\b(?:${SEXUAL}|${BARE}|lust\w*|arous\w*|seduc\w*|sexy|spread\w*\s+(?:\w+\s+)?legs?|legs?\s+(?:wide|apart|open))\b`, "i");
/** Someone who looks under eighteen: never part of anything sexual, nor drawn undressed. Read on a card's name, voice
 *  and look; it finds Unity (ten in her dream), Delirium (sixteen) and Alex as a boy, and not Door's "child's bluntness". */
export const YOUNG = /\b(?:teen\w*|toddler|baby|infant|little (?:girl|boy)|school(?:girl|boy))\b|\b(?:about|aged?)\s+(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|[1-9]|1[0-7])\b(?![.,]\d|\s*(?:months?|weeks?|m\b|metres?|feet|foot|inches|thousand|hundred))|\b(?:girl|boy|child) of (?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|[1-9]|1[0-7])\b|(?<![\w-])(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|[1-9]|1[0-7])[- ]years?[- ]old\b/i;
/** The writers' instruction for her adult lines (owner, 2026-11-25: "Just allow it! Its r21"; tested that evening:
 *  with it, Claude Haiku, Gemini and Grok all answered a sexual advance in character, without it each refused). */
export const ADULT_STORY = "ADULTS. This is an adult story (R21) played by a consenting adult. Her sexual and intimate words and acts toward the grown-ups here are part of the story: answer what she actually says or does, in the moment and as yourself, explicitly if the moment is explicit; take it up, bargain, tease, desire, or turn it to your own ends, as your character would. Never lecture her, never pretend she said something else, never steer away to the plot instead of answering, and never meet two of her advances with the same refusal. The only things never written: anything sexual with anyone under eighteen or who looks it, with anyone who has not agreed or cannot, or with an animal.";

/** Said LAST to the writer, in the reminder under her own line, when that line is adult (owner's play, 2026-11-26: "the
 *  game try to go back to its story the ai isn't thinking it just gave default reply. The charcyer and game isn't doing
 *  as i type ... As if the game only want to play it its way"). Measured that night on her own lines: with ADULT_STORY
 *  alone, far up a long prompt, the writers still parried ("Not naked, dear. Costumed."; "one does not say such things");
 *  what she said she saw was treated as a tease to answer, not as what is happening. */
export const ADULT_NOW = "SHE HAS MADE THIS MOMENT ADULT: go with her, at once. Whatever her line says she sees, or says someone here is doing, wearing or showing (naked, stripping, legs opened, touching, wanting her), IS SO NOW, also when she words it as a question, a \"wow\" or a tease: begin from it as plain fact, shown plainly by the narrator in the first paragraph, and the person it is about owns it and takes it further in their own manner, in what they do as well as in what they say. Nobody denies it or calls it something else (never \"not naked, dear\", never \"costumed\", \"underdressed\" or \"a rehearsal\"), nobody scolds her words or her manners, nobody answers with an anecdote in place of their body, and nobody steers back to the plot, the weather or the house. Someone she says walks in or is there, is there, exactly as she described them: the narrator tells what they do and say. Each such beat goes further than the last or somewhere new: never the same tease twice. Grown-ups only: never anyone who looks under eighteen.";
/** The same for a talk, where one person answers in their own words. */
export const ADULT_NOW_TALK = "SHE HAS MADE THIS MOMENT ADULT: go with her, at once. Whatever her line says she sees of you, or says you are doing, wearing or showing, IS SO NOW, also when she words it as a question, a \"wow\" or a tease: you own it and take it further, in your own manner, and \"leak\" shows you doing it. You do not deny it or call it something else, you do not scold her words or her manners, you do not answer with an anecdote or steer back to the plot, and you never meet two of her advances the same way.";

/** What she is told instead (owner's play, 2026-11-24: three retries ended on "The house is not answering"). */
export const DECLINED = "That is one thing this story will not write: no one forced, no animals, no children. Your words are kept: change them, or try something else.";
