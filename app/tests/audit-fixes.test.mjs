import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Owner, 2026-11-25: "Run a full logic and code audit on this game ... no bug in game progress, sound, visual ...
// narration and sound effect", the main menu ("no setting in main menu"; "untidy, throwing buttons around") and
// Developer mode ("skip scene to scene or go back prev scene ... full control"). Report: audit/code-audit-2026-11-25.md.
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const player = read('src/components/Player.tsx'), imagine = read('src/components/Imagine.tsx'), css = read('src/app/globals.css');

test('sound: nothing is cut off, left running, or deaf to the sliders and to pause', () => {
  assert.match(player, /audioUrl\(url\)\.then\(\(b\) => \{ if \(a\.src\) \{ URL\.revokeObjectURL\(b\); return; \}/, 'a saved copy landing late never swaps the source of a playing line');
  assert.match(player, /const done = \(\) => \{ sfxPlaying\.current\.delete\(a\); unroute\(a\); \};/, 'a sound effect lets go of its mixer nodes');
  assert.match(player, /fadeTo\(a, 0, 600\)\.then\(\(\) => \{ a\.pause\(\); unroute\(a\); \}\)/);
  assert.match(player, /await waitUnpaused\(\); \/\/ never under the menu or in the background/, 'a narrator line never starts while paused');
  assert.match(player, /pausedMedia\.current\.filter\(alive\)\.forEach/, 'resume starts only what is still alive');
  assert.match(player, /if \(!setVoiceVolume\(a, v\)\) setLevel\(a, v\); feedVolume\.current\?\.\(v\);/, 'the voice slider reaches the line in flight, levelled or streamed');
  assert.match(read('src/lib/story/pcmFeed.ts'), /setVolume: \(v: number\) => \{ vol = v; if \(started\) gain\.gain\.value = base \* v; \}/);
  assert.match(read('src/components/TitleControls.tsx'), /document\.visibilityState === "hidden"\) audio\?\.pause\(\)/, 'the library theme waits behind another app');
  assert.match(player, /held = \[musicRef\.current\.a, ambRef\.current\.a\]/, 'so does an ending page\'s music');
  assert.match(player, /const a = remoteAudio\(src\);\n\s+attach\(mixer\.current, a\);\n\s+setLevel\(a, volRef\.current\.voice\);\n\s+replay\.current/, 'hear-again goes through the mixer');
});

test('clocks and pictures wait when the game is paused', () => {
  const g = read('src/components/Gestures.tsx');
  assert.match(g, /export function useClock\(/);
  assert.match(g, /useClock\(pace, !!paused, wrong, \[round, tries, verdict\], !!verdict\);/, 'the duel');
  assert.match(player, /useClock\(timeoutExit\?\.within \?\? 0, !!menu \|\| onHold,/, 'the timed talk');
  assert.match(read('src/components/Ambience.tsx'), /if \(halt\.current\) \{ last = now; raf = requestAnimationFrame\(tick\); return; \}/, 'sparks and mist');
  assert.match(css, /\.stage\.halted \.sway, \.stage\.halted \.film,[^{]*\.stage\.halted \.time-bar i \{ animation-play-state: paused !important; \}/);
  assert.match(css, /\.sway\.steady > \.film\.still, \.sway\.steady \.feather-layer \{ animation-play-state: paused; \}/, 'a still under buttons holds still');
});

test('pictures and notes: none lost, none stuck, none invisible', () => {
  assert.match(imagine, /if \(inFlight\.current && inFlight\.current\.t === token\.current\) return;\n\s+if \(\(latest\.current/, 'a new moment gets its own picture, and the one before is not thrown away (2026-11-26)');
  assert.match(imagine, /if \(!got\.length && !whole\) throw new Error\("empty"\);/, 'a cut-off answer is a failed beat, not a silent one');
  assert.match(player, /key=\{noteShow\.n\} style=\{\{ animationDuration: `\$\{noteShow\.ms\}ms` \}\}/, 'a note is shown as long as asked, and again when repeated');
  assert.match(read('public/sw.js'), /if \(await cache\.match\(m\)\) continue;/, 'the library picture is kept in the new shell');
});

test('progress: one book never rewrites another', async () => {
  const { journalOf, lean, newProfile } = await import('../src/lib/state/profile.ts');
  const book = { id: 'neverwhere', scenes: { '4.3': {}, '5.1': {} } };
  const p = { ...newProfile(), journal: [{ scene: '4.3', book: 'sandman', recap: 'a', choice: 'x' }, { scene: '4.3', book: 'neverwhere', recap: 'b' }, { scene: '5.1', recap: 'old save' }, { scene: '9.9', recap: 'gone' }] };
  assert.deepEqual(journalOf(p, book).map((j) => j.recap), ['b', 'old save'], 'the same scene id in another book is another scene');
  assert.equal(lean({ ...p, checkpoints: { x: {} } }).checkpoints, undefined, 'the writers are sent the save without its checkpoints');
  assert.match(player, /\{ scene: sid, book: book\.id, recap:/);
  assert.match(player, /commit\(restartBook\(p \?\? newProfile\(\), book\.id, book\.start\)\);\n\s+setSceneId\(book\.start\);/, '"Start from the beginning" restarts this book only');
  for (const f of ['src/components/Reading.tsx', 'src/app/api/reading/route.ts', 'src/app/api/letter/route.ts']) assert.match(read(f), /journalOf\(/, f);
});

test('Developer mode: back, on, any scene, the map; on as soon as the code is entered', () => {
  assert.match(player, /\{devOn && !menu && started && \(\s*<div className="dev-strip"/);
  for (const label of ['back to the scene before', 'go to any scene', 'play this scene again', 'on to the next scene', 'the map of every scene']) assert.ok(player.includes(`Developer: ${label}`), label);
  assert.match(player, /const to = trail\.current\.pop\(\) \?\? order\[order\.indexOf\(sceneId\) - 1\];/, 'back follows the road actually played');
  assert.match(player, /<select value=\{sceneId\} onChange=\{\(e\) => jump\(e\.target\.value\)\}/);
  assert.match(player, /\}, \[menu\]\);/, 'read again whenever a menu opens or closes');
});

test('the main menu is one panel: the books in order, her own lit, settings in its footer', () => {
  const lib = read('src/components/Library.tsx'), title = read('src/components/TitleControls.tsx'), set = read('src/components/TitleSettings.tsx');
  assert.match(lib, /<nav className="library-menu" aria-label="The books">/);
  assert.match(lib, /const shelf = \[\.\.\.books\]\.sort\(\(x, y\) => PARTS\.indexOf\(x\.part\) - PARTS\.indexOf\(y\.part\)\);/, 'in reading order');
  assert.doesNotMatch(lib, /hot-plate|library-continue|library-prompt/, 'no labels on the doors, no loose button');
  assert.match(title, /aria-label="Settings"/);
  assert.match(title, /open \? "in-menu" : "dim"/, 'the three round buttons sit in the panel\'s footer');
  for (const k of ['volVoice', 'volMusic', 'volSfx', 'textScale', 'vibrate', 'phoneVoice']) assert.ok(set.includes(`"${k}"`), `Settings holds ${k}`);
  assert.match(set, /<DevLock onUnlock=\{\(\) => developer\(true\)\}/, 'Developer mode is switched on from the main menu too');
  assert.match(css, /\.lm-book \{\n\s+width: 100%; min-height: 44px;/, 'rows are at least 44 px tall');
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{ \.library-menu, \.title-hud\.in-menu \{ animation: none; \}/);
});

test('the games ask more of a grown player, and a find is always on the screen', () => {
  const g = read('src/components/Gestures.tsx');
  // Find: by her own light, warmer or colder, and the spot drawn in to where she can reach
  assert.match(g, /x: Math\.min\(window\.innerWidth - m, Math\.max\(m, b\.left \+ spot\.x \* b\.w\)\), y: Math\.min\(floor, Math\.max\(m, b\.top \+ spot\.y \* b\.h\)\)/, 'never off the screen, never under the words');
  assert.match(g, /<div className="find-dark"/);
  assert.match(g, /d < last\.current \? "Warmer\." : "Colder\."/);
  assert.match(g, /if \(dragged\) return;/, 'looking about is not a miss');
  assert.match(g, /\}, 20000\);/, 'still never stuck: it glows after a while');
  // Hold: the ring drifts, but never where letting go is a choice, against a fatal clock, or on a short opening hold
  assert.match(g, /const drift = ms >= 3000 && !onLetGo && !within && !calm && /);
  assert.match(player, /<HoldPad calm=\{!!gesture\.reveal \|\| !!gesture\.fail\}/, 'a threshold or a fatal clock keeps the ring still');
  // Tap: it jumps; Swipe: one quick stroke; Trace: from memory, with mercy after two breaks; Duel: faster each round
  assert.match(g, /else if \(next % 3 === 0 && /);
  assert.match(g, /performance\.now\(\) - since\.current > QUICK_MS/);
  assert.match(g, /\$\{breaks < 2 \? "memory" : ""\}/);
  assert.match(g, /const pace = Math\.round\(within \* \(\[1, 0\.75, 0\.6\]\[round\] \?\? 0\.6\)\);/);
  for (const k of ['FindPad', 'TapPad', 'HoldPad']) assert.ok(g.includes('prefers-reduced-motion'), `${k}: reduced motion keeps the plain game`);
  // every find spot in the books lands inside a 20:9 phone's picture once drawn in (the cropped picture hides y < 0.1 and y > 0.9)
  assert.match(css, /\.find-dark \{[\s\S]*?pointer-events: none;/);
});
