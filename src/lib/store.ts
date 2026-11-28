'use client';
import { create } from 'zustand'; import { persist } from 'zustand/middleware';
import { C, atr } from './indicators'; import { analyze } from './eliz'; import { macroState } from './macro'; import { sizeFor } from './risk'; import { liveOrder } from './live'; import { sha, syncJournal } from './journal';
export type Pos = { id: number; sym: string; side: 'long' | 'short'; entry: number; qty: number; sl: number; tp: number; r: number; part: boolean; rk: number; pnl: number; setup: string };
const SLIP = 0.0002; let ws: WebSocket | null = null; // fill pesimistis: slippage 0.02% melawan kita
const beep = () => { try { const a = new AudioContext(), o = a.createOscillator(); o.connect(a.destination); o.frequency.value = 880; o.start(); o.stop(a.currentTime + 0.25); } catch {} };
export const useStore = create<any>()(persist((set, get) => ({
  sym: 'BTCUSDT', tf: '15m', candles: [] as C[], bids: [], asks: [], trades: [], last: 0, toasts: [], tool: null, pend: null,
  mode: 'paper', ex: 'binance', market: 'swap', balance: 10000, start: 10000, dayPnl: 0, day: new Date().toDateString(),
  riskPct: 0.5, dailyLimit: 3, maxNotional: 5000, positions: [] as Pos[], closed: [] as any[], layout2: null, drawings: [] as any[], alerts: [] as any[],
  setSym: (sym: string) => { set({ sym }); get().connect(); }, setTf: (tf: string) => { set({ tf }); get().connect(); }, set: (p: any) => set(p),
  toast: (m: string) => { beep(); set((s: any) => ({ toasts: [{ m, t: Date.now() }, ...s.toasts].slice(0, 5) })); },
  draw: (pt: any) => { const s = get(), id = Date.now();
    if (s.tool === 'h') set({ drawings: [...s.drawings, { id, sym: s.sym, type: 'h', a: pt }] });
    else if (s.tool === 'alert') set({ alerts: [...s.alerts, { id, sym: s.sym, price: pt.price, dir: pt.price > s.last ? 'up' : 'down', done: false }] });
    else if (s.tool === 'zone' || s.tool === 'trend') { if (!s.pend) set({ pend: pt }); else set({ pend: null, drawings: [...s.drawings, { id, sym: s.sym, type: s.tool, a: s.pend, b: pt }] }); } },
  connect: async () => {
    const { sym, tf } = get(); ws?.close();
    const r = await fetch(`https://api.binance.com/api/v3/klines?symbol=${sym}&interval=${tf}&limit=500`).then(r => r.json());
    const candles = r.map((k: any) => ({ time: k[0] / 1000, open: +k[1], high: +k[2], low: +k[3], close: +k[4], volume: +k[5] }));
    set({ candles, last: candles.at(-1).close, trades: [] }); const s = sym.toLowerCase();
    ws = new WebSocket(`wss://stream.binance.com:9443/stream?streams=${s}@kline_${tf}/${s}@depth20@100ms/${s}@aggTrade`);
    ws.onmessage = e => { const { stream, data: d } = JSON.parse(e.data); let px = 0;
      if (stream.includes('kline')) { const k = d.k, c = { time: k.t / 1000, open: +k.o, high: +k.h, low: +k.l, close: +k.c, volume: +k.v }; px = c.close;
        set((st: any) => { const a = st.candles.slice(); a.at(-1).time === c.time ? (a[a.length - 1] = c) : a.push(c); return { candles: a, last: px }; }); }
      else if (stream.includes('depth')) set({ bids: d.bids.map((x: string[]) => [+x[0], +x[1]]), asks: d.asks.map((x: string[]) => [+x[0], +x[1]]) });
      else { px = +d.p; set((st: any) => ({ trades: [{ p: px, q: +d.q, sell: d.m, t: d.T }, ...st.trades].slice(0, 40), last: px })); }
      if (px) get().tick(px); };
  },
  seal: async (id: number) => { const s = get(), i = s.closed.findIndex((x: any) => x.id === id); if (i < 0) return; const e = s.closed[i], prev = s.closed[i + 1]?.hash || 'GENESIS';
    const hash = await sha(prev + JSON.stringify({ ...e, hash: undefined, prev: undefined })), ne = { ...e, prev, hash }; // hash-chain jurnal
    set((st: any) => ({ closed: st.closed.map((x: any) => x.id === id ? ne : x) })); syncJournal(ne); },
  close: (id: number, px: number, frac = 1) => { const s = get(), p = s.positions.find((x: Pos) => x.id === id); if (!p) return;
    const q = p.qty * frac, d = p.side === 'long' ? 1 : -1, pnl = d * (px - p.entry) * q - px * q * 0.0004, rest = p.qty - q, tot = (p.pnl || 0) + pnl; let closed = s.closed, positions;
    if (rest > 1e-9) positions = s.positions.map((x: Pos) => x.id === id ? { ...x, qty: rest, pnl: tot } : x);
    else { positions = s.positions.filter((x: Pos) => x.id !== id); closed = [{ id, t: Date.now(), sym: p.sym, side: p.side, mode: 'paper', entry: p.entry, exit: px, pnl: tot, r: tot / p.rk, setup: p.setup }, ...closed].slice(0, 500); }
    set({ balance: s.balance + pnl, dayPnl: s.dayPnl + pnl, positions, closed }); if (rest <= 1e-9) get().seal(id); },
  tick: (px: number) => { const s = get(); if (s.day !== new Date().toDateString()) set({ day: new Date().toDateString(), dayPnl: 0 });
    s.alerts.forEach((a: any) => { if (!a.done && a.sym === s.sym && (a.dir === 'up' ? px >= a.price : px <= a.price)) { set((st: any) => ({ alerts: st.alerts.map((x: any) => x.id === a.id ? { ...x, done: true } : x) })); get().toast(`ALERT ${a.sym} ${a.dir === 'up' ? '≥' : '≤'} ${a.price.toFixed(2)}`); } });
    for (const p of s.positions) { if (p.sym !== s.sym) continue; const d = p.side === 'long' ? 1 : -1, upd = (o: any) => set((st: any) => ({ positions: st.positions.map((x: Pos) => x.id === p.id ? { ...x, ...o } : x) }));
      if ((px - p.sl) * d <= 0) get().close(p.id, p.sl * (1 - d * SLIP)); else if ((px - p.tp) * d >= 0) get().close(p.id, p.tp);
      else if (!p.part && (px - p.entry) * d >= p.r) { get().close(p.id, px, 0.5); upd({ part: true, sl: p.entry }); }
      else if (p.part) { const t = px - d * p.r; if ((t - p.sl) * d > 0) upd({ sl: t }); } } },
  trade: async (side: 'long' | 'short', force = false) => {
    const s = get(), sig = analyze(s.candles), m = macroState(), a = atr(s.candles).at(-1)!, d = side === 'long' ? 1 : -1, e = s.last * (1 + d * SLIP);
    if (m.mult === 0) return alert(`MACRO LOCK: ${m.ev.n} baru rilis. Tunggu 30 menit.`);
    if (s.dayPnl <= -s.start * s.dailyLimit / 100) return alert('Daily loss limit tercapai. Stop trading hari ini.');
    let sl: number, tp: number, setup = 'FORCE';
    if (sig.state === 'TRIGGER' && sig.side === side) { sl = sig.sl!; tp = sig.tp2!; setup = sig.why; }
    else if (force) { const r = 1.2 * a; sl = e - d * r; tp = e + d * 2 * r; } else return alert('NO TRIGGER, NO TRADE. (Shift = force)');
    let qty = sizeFor(s.balance, s.riskPct, e, sl, m.mult); if (qty * e > s.maxNotional) qty = Math.floor(s.maxNotional / e * 1e6) / 1e6; if (!qty) return;
    const r = Math.abs(e - sl);
    if (s.mode === 'live') {
      if (!confirm('LIVE = UANG SUNGGUHAN. Lanjut?') || !confirm(`Konfirmasi ${side.toUpperCase()} ${qty} ${s.sym} SL ${sl.toFixed(2)} TP ${tp.toFixed(2)}`) || prompt('Ketik LIVE untuk eksekusi') !== 'LIVE') return;
      try { alert(JSON.stringify(await liveOrder({ exchange: s.ex, market: s.market, symbol: s.sym, side, qty, price: s.last, sl, tp1: e + d * r, tp2: tp, r, setup }))); } catch (x) { alert(String(x)); }
    } else set({ positions: [...s.positions, { id: Date.now(), sym: s.sym, side, entry: e, qty, sl, tp, r, part: false, rk: r * qty, pnl: 0, setup }] });
  },
}), { name: 'eliz-terminal', partialize: (s: any) => ({ sym: s.sym, tf: s.tf, balance: s.balance, start: s.start, dayPnl: s.dayPnl, day: s.day, riskPct: s.riskPct, dailyLimit: s.dailyLimit, maxNotional: s.maxNotional, positions: s.positions, closed: s.closed, layout2: s.layout2, ex: s.ex, market: s.market, drawings: s.drawings, alerts: s.alerts }) }));
