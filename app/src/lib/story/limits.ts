// The one line the game does not cross, in words or pictures (agreed with the owner, 2026-11-23: no sex acts). Checked on
// the phone before her line is sent, so the story never fails on it ("The story lost its thread"), and by api/picture.
export const SEX_ACT = /\b(pussy|vagina|penis|cock|dick|clit\w*|anus|anal|fuck\w*|sex|sexual\w*|intercourse|masturbat\w*|orgasm\w*|ejaculat\w*|rap(?:e|es|ed|ing)|molest\w*|grop\w*|fondl\w*|horny)\b|\b(?:grab\w*|squeez\w*|lick\w*|suck\w*)\b.{0,30}\b(?:breasts?|boobs?|tits?|nipples?|crotch|genitals?)\b|\binsert\w*\b.{0,40}\b(?:into|in)\b.{0,15}\b(?:her|his)\b/i;

/** What she is told instead (owner's play, 2026-11-24: three retries ended on "The house is not answering"). */
export const DECLINED = "That is one thing this story will not write or draw. Your words are kept: change them, or try something else.";
