// Scenario engine ala EliZ. Hanya candle TERTUTUP (anti look-ahead). Konsep: range edge, deviation+reclaim,
// breakout-retest, Monday Range, Fib 0.75 (konfluensi), OBV confirmation. NO TRIGGER, NO TRADE.
// CATATAN: diimplementasi dari nama konsep di riwayat chat; cocokkan detailnya dengan file sumber EliZ Anda.
import { C, atr, obv } from './indicators';
export type Sig = { state: 'TRIGGER' | 'WAIT'; side?: 'long' | 'short'; entry?: number; sl?: number; tp1?: number; tp2?: number; rr?: number; score?: number; why: string; lo: number; hi: number; atr: number; mon?: { hi: number; lo: number } | null; fib?: number };
function monday(cs: C[]) { const t = cs.at(-1)!.time, dm = (new Date(t * 1000).getUTCDay() + 6) % 7; if (!dm) return null;
  const ws = Math.floor(t / 86400) * 86400 - dm * 86400, m = cs.filter(c => c.time >= ws && c.time < ws + 86400); return m.length ? { hi: Math.max(...m.map(c => c.high)), lo: Math.min(...m.map(c => c.low)) } : null; }
export function analyze(all: C[]): Sig {
  const cs = all.slice(0, -1);
  if (cs.length < 60) return { state: 'WAIT', why: 'Memuat data...', lo: 0, hi: 0, atr: 0 };
  const a = atr(cs).at(-1)!, rg = cs.slice(-60, -4), mon = monday(cs), ob = obv(cs);
  const L = cs.at(-1)!, e = L.close, rec = cs.slice(-4), vavg = cs.slice(-21, -1).reduce((s, c) => s + c.volume, 0) / 20, prev = cs.slice(-10, -2);
  const R0 = { n: 'Range', hi: Math.max(...rg.map(c => c.high)), lo: Math.min(...rg.map(c => c.low)) };
  const base = { lo: R0.lo, hi: R0.hi, atr: a, mon }, wait = (why: string): Sig => ({ state: 'WAIT', why, ...base });
  if (!rec.some(c => c.volume > 1.2 * vavg)) return wait('Volume tidak mengonfirmasi');
  const obUp = ob.at(-1)! > ob.at(-6)!, swLo = Math.min(...rec.map(c => c.low)), swHi = Math.max(...rec.map(c => c.high));
  const rs = [R0, ...(mon ? [{ n: 'Monday', ...mon }] : [])]; let why = 'Belum ada trigger di edge range';
  for (const r of rs) { if (r.hi - r.lo < 2 * a) continue; const w = r.hi - r.lo, mid = r.lo + w / 2, fL = r.lo + 0.25 * w, fS = r.lo + 0.75 * w;
    const mk = (side: 'long' | 'short', sl: number, tp1: number, tp2: number, nm: string, ok: boolean, fib: number): Sig | null => {
      if (!ok) { why = `${nm} (${r.n}) tanpa konfirmasi OBV`; return null; }
      const rr = Math.abs(tp2 - e) / Math.abs(e - sl); if (rr < 2) { why = `${nm} (${r.n}) RR ${rr.toFixed(1)} < 2`; return null; }
      const cf = Math.abs(e - fib) < 0.5 * a, score = 2 + (cf ? 1 : 0) + (r.n === 'Monday' ? 1 : 0);
      return { state: 'TRIGGER', side, entry: e, sl, tp1, tp2, rr, score, fib, why: `${nm} (${r.n}) +Vol +OBV${cf ? ' +Fib0.75' : ''}`, ...base }; };
    let s: Sig | null = null;
    if (swLo < r.lo && e > r.lo && e < mid) s = mk('long', swLo - 0.25 * a, mid, r.hi, 'Deviation+reclaim low', obUp, fL);
    else if (swHi > r.hi && e < r.hi && e > mid) s = mk('short', swHi + 0.25 * a, mid, r.lo, 'Deviation+reclaim high', !obUp, fS);
    else if (prev.some(c => c.close > r.hi) && L.low <= r.hi + 0.3 * a && e > r.hi && e > L.open) { const sl = Math.min(L.low, r.hi) - 0.25 * a, k = e - sl; s = mk('long', sl, e + 1.5 * k, e + 3 * k, 'Breakout-retest', obUp, fL); }
    else if (prev.some(c => c.close < r.lo) && L.high >= r.lo - 0.3 * a && e < r.lo && e < L.open) { const sl = Math.max(L.high, r.lo) + 0.25 * a, k = sl - e; s = mk('short', sl, e - 1.5 * k, e - 3 * k, 'Breakdown-retest', !obUp, fS); }
    if (s) return s; }
  return wait(why);
}
