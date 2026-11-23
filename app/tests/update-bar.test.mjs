import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const player = readFileSync(new URL('../src/components/Player.tsx', import.meta.url), 'utf8');

// Owner, 2026-11-23, 21:2x: "No drawing button?" (a talk on the version before the one that drew talks). "Later" on the
// update bar used to hide it for good, so a tab open all evening never heard of the next version.
test('"Later" skips only the version she dismissed; a newer one brings the bar back', () => {
  assert.match(player, /const \[updateReady, setUpdateReady\] = useState<string \| null>\(null\);/);
  assert.match(player, /if \(j\.id && j\.id !== "dev" && j\.id !== BUILD_ID\) setUpdateReady\(j\.id\);/);
  assert.match(player, /\{updateReady && updateLater !== updateReady && \(/);
  assert.match(player, /onClick=\{\(\) => setUpdateLater\(updateReady\)\}>Later<\/button>/);
  assert.match(player, /const every = setInterval\(check, 5 \* 60_000\);/, 'checked every five minutes');
  assert.match(player, /if \(document\.visibilityState === "visible"\) check\(\);/, 'and whenever she comes back to the tab');
});
