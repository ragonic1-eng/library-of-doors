// Server-only: a spending cap on the parts of the game that are made while she plays (written beats, live pictures),
// read from the gateway's own meter so nothing is counted twice. The owner (2026-11-12): "can we set a reasonable cap?"
//
// The gateway reports the key's lifetime spend in hundredths of a yuan (/v1/dashboard/billing/usage). The meter's
// reading at the start of today and of this month is kept in one small file in the Blob store; what has been spent
// since is the difference. When a day's or a month's spending reaches its cap, the extras stop and the authored story
// carries on (conversations are never stopped: they are the game, not an extra). Caps in yuan, from Vercel's settings:
//   LIVE_CAP_DAY_CNY (default 20)   LIVE_CAP_MONTH_CNY (default 250)
// The ledger is written at most once a minute per server, so a burst of play never races on it.
import { put } from "@vercel/blob";

const BASE = (process.env.INFISTAR_BASE_URL ?? "https://infistar.ai/v1").replace(/\/$/, "");
const KEY = process.env.INFISTAR_API_KEY ?? "";
const TOKEN = process.env.BLOB_READ_WRITE_TOKEN;
const ORIGIN = process.env.NEXT_PUBLIC_CLIP_BASE?.replace(/\/clips\/?$/, "");
const CAP_DAY = Number(process.env.LIVE_CAP_DAY_CNY ?? 20), CAP_MONTH = Number(process.env.LIVE_CAP_MONTH_CNY ?? 250);
const PATH = "budget/ledger.json";
const RECHECK_MS = 60_000;

interface Ledger { day: string; dayStart: number; month: string; monthStart: number }
export interface Spend { day: number; month: number; capDay: number; capMonth: number; over: boolean; reason?: string }

let memo: { at: number; spend: Spend } | null = null;

/** The key's lifetime spend in yuan, from the gateway's meter; null when it cannot be read. */
export async function meter(): Promise<number | null> {
  try {
    const r = await fetch(`${BASE}/dashboard/billing/usage`, { headers: { Authorization: `Bearer ${KEY}` }, signal: AbortSignal.timeout(6000), cache: "no-store" });
    const j = (await r.json()) as { total_usage?: number };
    return typeof j.total_usage === "number" ? j.total_usage / 100 : null;
  } catch {
    return null;
  }
}

async function readLedger(): Promise<Ledger | null> {
  if (!ORIGIN) return null;
  try {
    const r = await fetch(`${ORIGIN}/${PATH}`, { cache: "no-store", signal: AbortSignal.timeout(2500) });
    return r.ok ? ((await r.json()) as Ledger) : null;
  } catch {
    return null;
  }
}

async function writeLedger(l: Ledger) {
  if (!TOKEN) return;
  try {
    await put(PATH, JSON.stringify(l), { access: "public", token: TOKEN, addRandomSuffix: false, allowOverwrite: true, contentType: "application/json", cacheControlMaxAge: 0 });
  } catch (e) {
    console.error("budget: ledger not saved:", (e as Error).message.slice(0, 120));
  }
}

/** What has been spent today and this month, against the caps. Without a Blob store (local play) there is no ledger
 *  and nothing is capped; without a meter reading the extras are allowed, since a dead meter must not stop the game. */
export async function spend(): Promise<Spend> {
  if (memo && Date.now() - memo.at < RECHECK_MS) return memo.spend;
  const open: Spend = { day: 0, month: 0, capDay: CAP_DAY, capMonth: CAP_MONTH, over: false };
  const now = await meter();
  if (now === null || !ORIGIN) return open;
  const today = new Date().toISOString().slice(0, 10), thisMonth = today.slice(0, 7);
  let l = await readLedger();
  if (!l || l.day !== today || l.month !== thisMonth) {
    l = { day: today, dayStart: l?.day === today ? l.dayStart : now, month: thisMonth, monthStart: l?.month === thisMonth ? l.monthStart : now };
    await writeLedger(l);
  }
  const s: Spend = { day: Math.max(0, now - l.dayStart), month: Math.max(0, now - l.monthStart), capDay: CAP_DAY, capMonth: CAP_MONTH, over: false };
  if (s.day >= CAP_DAY) { s.over = true; s.reason = `today's cap of ¥${CAP_DAY} is reached`; }
  else if (s.month >= CAP_MONTH) { s.over = true; s.reason = `this month's cap of ¥${CAP_MONTH} is reached`; }
  memo = { at: Date.now(), spend: s };
  return s;
}
