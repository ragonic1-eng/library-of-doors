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

/** What she is told instead (owner's play, 2026-11-24: three retries ended on "The house is not answering"). */
export const DECLINED = "That is one thing this story will not write: no one forced, no animals, no children. Your words are kept: change them, or try something else.";
