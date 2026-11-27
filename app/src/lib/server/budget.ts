// Server-only: a spending cap on the parts of the game that are made while she plays (written beats, live pictures).
// The owner (2026-11-12): "can we set a reasonable cap?"
//
// It counts only what the game itself makes. Until 2026-11-15 it read the gateway's meter for the whole key, so a day
// of production rendering on the same key (36 yuan of clips on 14 November) used up the day's cap and switched her
// free play off (audit/playthrough-2026-11-15.md, A1). Now every beat and picture the game makes adds its measured
// price to a small ledger in the Blob store, and nothing else does.
// When a day's or a month's count reaches its cap, the extras stop and the authored story carries on (conversations
// are never stopped: they are the game, not an extra). Caps in yuan, from Vercel's settings:
//   LIVE_CAP_DAY_CNY (default 20)   LIVE_CAP_MONTH_CNY (default 250)
import { put } from "@vercel/blob";

const TOKEN = process.env.BLOB_READ_WRITE_TOKEN;
const ORIGIN = process.env.NEXT_PUBLIC_CLIP_BASE?.replace(/\/clips\/?$/, "");
const CAP_DAY = Number(process.env.LIVE_CAP_DAY_CNY ?? 20), CAP_MONTH = Number(process.env.LIVE_CAP_MONTH_CNY ?? 250);
const PATH = "budget/own.json";
const RECHECK_MS = 60_000;

// What one of each is counted as, in yuan, with room to spare. A beat: two calls to the story writer, measured
// 2026-11-15 on the gateway's meter at 0.02 with gpt-4.1 writing; counted at four times that, since the first-choice
// writer costs more. A picture: 0.009 plus 0.003 for its gate (api/picture, measured 2026-11-12). A look-up on the web
// (lib/server/understand.ts): about 8,000 tokens of found pages and a search fee (2026-11-21, an estimate, with room).
// A Venice picture (api/picture, its filter off): $0.04 an edit, about ¥0.29, counted at ¥0.3 (2026-11-24).
export const PRICE = { beat: 0.08, picture: 0.02, lookup: 0.1, venice: 0.3 } as const;

export interface Ledger { day: string; daySpent: number; month: string; monthSpent: number }
export interface Spend { day: number; month: number; capDay: number; capMonth: number; over: boolean; reason?: string }

/** The ledger as of `today` (YYYY-MM-DD, UTC): a new day or month starts its count again. */
export function rolled(l: Partial<Ledger> | null, today: string): Ledger {
  const month = today.slice(0, 7);
  return { day: today, daySpent: l?.day === today ? Number(l.daySpent) || 0 : 0, month, monthSpent: l?.month === month ? Number(l.monthSpent) || 0 : 0 };
}

/** The ledger after the game has spent `yuan` more. */
export function added(l: Partial<Ledger> | null, today: string, yuan: number): Ledger {
  const r = rolled(l, today);
  return { ...r, daySpent: r.daySpent + yuan, monthSpent: r.monthSpent + yuan };
}

/** A ledger against the caps. */
export function against(l: Ledger, capDay = CAP_DAY, capMonth = CAP_MONTH): Spend {
  const s: Spend = { day: l.daySpent, month: l.monthSpent, capDay, capMonth, over: false };
  if (s.day >= capDay) { s.over = true; s.reason = `today's cap of ¥${capDay} is reached`; }
  else if (s.month >= capMonth) { s.over = true; s.reason = `this month's cap of ¥${capMonth} is reached`; }
  return s;
}

let memo: { at: number; ledger: Ledger } | null = null;
const today = () => new Date().toISOString().slice(0, 10);

async function readLedger(): Promise<Partial<Ledger> | null> {
  try {
    const r = await fetch(`${ORIGIN}/${PATH}`, { cache: "no-store", signal: AbortSignal.timeout(2500) });
    return r.ok ? ((await r.json()) as Partial<Ledger>) : null;
  } catch {
    return null;
  }
}

/** What the game has spent today and this month, against the caps. Without a Blob store (local play) there is no
 *  ledger and nothing is capped. */
export async function spend(): Promise<Spend> {
  if (!ORIGIN) return against(rolled(null, today()));
  if (!memo || Date.now() - memo.at > RECHECK_MS || memo.ledger.day !== today()) memo = { at: Date.now(), ledger: rolled(await readLedger(), today()) };
  return against(memo.ledger);
}

/** Count one thing the game has just made. Read fresh, added to and saved, so several servers keep one count (two
 *  writing in the same instant may lose one item: the cap is a guard against a runaway, not an invoice). */
export async function charge(what: keyof typeof PRICE): Promise<void> {
  if (!ORIGIN || !TOKEN) return;
  const ledger = added(await readLedger() ?? memo?.ledger ?? null, today(), PRICE[what]);
  memo = { at: Date.now(), ledger };
  try {
    await put(PATH, JSON.stringify(ledger), { access: "public", token: TOKEN, addRandomSuffix: false, allowOverwrite: true, contentType: "application/json", cacheControlMaxAge: 0 });
  } catch (e) {
    console.error("budget: ledger not saved:", (e as Error).message.slice(0, 120));
  }
}

// Venice has its own count as well (owner, 2026-11-24, on topping it up: "make sure we spend carefully"): a number of
// pictures a day and a month, from Vercel's settings: VENICE_CAP_DAY (default 50, about $2; owner, 2026-11-27: "Max 50 a day"; before that, 2026-11-25: "cap at
// 20", after a night that spent 11 of 10) and VENICE_CAP_MONTH
// (default 150, about $6). Past it, the moment goes to the usual pictures (which may refuse it).
// Since 2026-11-27 a safety ceiling only, above the picture rule: three tries for each of the day's 125 pictures.
const VCAP_DAY = Number(process.env.VENICE_CAP_DAY ?? 375), VCAP_MONTH = Number(process.env.VENICE_CAP_MONTH ?? 375 * 31);
const VPATH = "budget/venice.json";
async function readVenice(): Promise<Partial<Ledger> | null> {
  try {
    const r = await fetch(`${ORIGIN}/${VPATH}`, { cache: "no-store", signal: AbortSignal.timeout(2500) });
    return r.ok ? ((await r.json()) as Partial<Ledger>) : null;
  } catch {
    return null;
  }
}
// THE PICTURE RULE (owner, 2026-11-27: "Its confusing so how many pictures I can generate. I want to cap with image
// instead max 1 day can generate 125 images"): one count, of pictures she is SHOWN, from any service; retries and
// refused tries are not counted. Pictures no longer count against the story's yuan budget, and Venice's own count is a
// safety ceiling only (three tries for each of the 125), so this is the only limit she meets.
const PCAP_DAY = Number(process.env.PICTURE_CAP_DAY ?? 125);
const PPATH = "budget/pictures.json";
async function readPictures(): Promise<Partial<Ledger> | null> {
  try {
    const r = await fetch(`${ORIGIN}/${PPATH}`, { cache: "no-store", signal: AbortSignal.timeout(2500) });
    return r.ok ? ((await r.json()) as Partial<Ledger>) : null;
  } catch {
    return null;
  }
}
/** May one more picture be shown today? */
export async function pictureAllowed(): Promise<{ ok: boolean; shown: number; cap: number }> {
  if (!ORIGIN) return { ok: true, shown: 0, cap: PCAP_DAY };
  const shown = rolled(await readPictures(), today()).daySpent;
  return { ok: shown < PCAP_DAY, shown, cap: PCAP_DAY };
}
/** Count one picture she was shown. */
export async function countPicture(): Promise<void> {
  if (!ORIGIN || !TOKEN) return;
  try {
    await put(PPATH, JSON.stringify(added(await readPictures(), today(), 1)), { access: "public", token: TOKEN, addRandomSuffix: false, allowOverwrite: true, contentType: "application/json", cacheControlMaxAge: 0 });
  } catch (e) {
    console.error("budget: picture count not saved:", (e as Error).message.slice(0, 120));
  }
}
export const PICTURE_CAP_DAY = PCAP_DAY;

/** May one more Venice picture be made? Counted in pictures, not yuan. Without a Blob store (local play) it may. */
export async function veniceAllowed(): Promise<boolean> {
  if (!ORIGIN) return true;
  return !against(rolled(await readVenice(), today()), VCAP_DAY, VCAP_MONTH).over;
}
/** Count one Venice picture: in its own count and, at its price, in the game's. */
export async function chargeVenice(): Promise<void> {
  if (!ORIGIN || !TOKEN) return;
  const ledger = added(await readVenice(), today(), 1);
  try {
    await put(VPATH, JSON.stringify(ledger), { access: "public", token: TOKEN, addRandomSuffix: false, allowOverwrite: true, contentType: "application/json", cacheControlMaxAge: 0 });
  } catch (e) {
    console.error("budget: venice count not saved:", (e as Error).message.slice(0, 120));
  }
}
