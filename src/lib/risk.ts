export const sizeFor = (bal: number, riskPct: number, entry: number, sl: number, mult = 1) => {
  const d = Math.abs(entry - sl); return d > 0 ? Math.floor(((bal * riskPct / 100 * mult) / d) * 1e6) / 1e6 : 0; };
export const rr = (e: number, sl: number, tp: number) => Math.abs(tp - e) / (Math.abs(e - sl) || 1);
