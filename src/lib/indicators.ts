export type C = { time: number; open: number; high: number; low: number; close: number; volume: number };
export const ema = (v: number[], n: number) => { const k = 2 / (n + 1); let p = v[0]; return v.map((x, i) => (i ? (p = x * k + p * (1 - k)) : p)); };
export function rsi(c: number[], n = 14) { const o = [NaN]; let g = 0, l = 0;
  for (let i = 1; i < c.length; i++) { const d = c[i] - c[i - 1], u = Math.max(d, 0), w = Math.max(-d, 0);
    if (i <= n) { g += u / n; l += w / n; } else { g = (g * (n - 1) + u) / n; l = (l * (n - 1) + w) / n; }
    o.push(i < n ? NaN : 100 - 100 / (1 + g / (l || 1e-9))); } return o; }
export function macd(c: number[]) { const f = ema(c, 12), s = ema(c, 26), m = f.map((x, i) => x - s[i]), sg = ema(m, 9); return { m, s: sg, h: m.map((x, i) => x - sg[i]) }; }
export function bb(c: number[], n = 20, k = 2) { const u: number[] = [], l: number[] = [];
  c.forEach((_, i) => { if (i < n - 1) { u.push(NaN); l.push(NaN); return; } const w = c.slice(i - n + 1, i + 1), mu = w.reduce((a, b) => a + b) / n, sd = Math.sqrt(w.reduce((a, b) => a + (b - mu) ** 2, 0) / n); u.push(mu + k * sd); l.push(mu - k * sd); });
  return { u, l }; }
export function atr(cs: C[], n = 14) { const o: number[] = []; let p = 0;
  cs.forEach((c, i) => { const tr = i ? Math.max(c.high - c.low, Math.abs(c.high - cs[i - 1].close), Math.abs(c.low - cs[i - 1].close)) : c.high - c.low; p = i < n ? (p * i + tr) / (i + 1) : (p * (n - 1) + tr) / n; o.push(p); }); return o; }
export function vwap(cs: C[]) { let pv = 0, v = 0, d = -1; return cs.map(c => { const k = Math.floor(c.time / 86400); if (k !== d) { d = k; pv = 0; v = 0; } pv += ((c.high + c.low + c.close) / 3) * c.volume; v += c.volume; return pv / (v || 1); }); }
export function vwapBands(cs: C[]) { let pv = 0, p2 = 0, v = 0, d = -1; const o: number[] = [], sd: number[] = [];
  cs.forEach(c => { const k = Math.floor(c.time / 86400); if (k !== d) { d = k; pv = p2 = v = 0; } const tp = (c.high + c.low + c.close) / 3; pv += tp * c.volume; p2 += tp * tp * c.volume; v += c.volume; const m = pv / (v || 1); o.push(m); sd.push(Math.sqrt(Math.max(p2 / (v || 1) - m * m, 0))); }); return { v: o, sd }; }
export function obv(cs: C[]) { let o = 0; return cs.map((c, i) => (i ? (o += c.close > cs[i - 1].close ? c.volume : c.close < cs[i - 1].close ? -c.volume : 0) : 0, o)); }
export function vprofile(cs: C[], bins = 40) { const hi = Math.max(...cs.map(c => c.high)), lo = Math.min(...cs.map(c => c.low)), st = (hi - lo) / bins || 1, v: number[] = Array(bins).fill(0);
  cs.forEach(c => { v[Math.min(bins - 1, Math.floor(((c.high + c.low + c.close) / 3 - lo) / st))] += c.volume; });
  const p = v.indexOf(Math.max(...v)); let a = p, b = p, s = v[p]; const T = v.reduce((x, y) => x + y, 0) * 0.7;
  while (s < T && (a > 0 || b < bins - 1)) { const u = b < bins - 1 ? v[b + 1] : -1, d = a > 0 ? v[a - 1] : -1; if (u >= d) { b++; s += v[b]; } else { a--; s += v[a]; } }
  const px = (i: number) => lo + st * (i + 0.5); return { v, lo, st, poc: px(p), vah: px(b), val: px(a), pi: p, ai: a, bi: b }; }
