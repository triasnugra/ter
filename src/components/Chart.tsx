'use client';
import { useEffect, useRef } from 'react'; import { createChart, LineStyle } from 'lightweight-charts';
import { useStore } from '@/lib/store'; import { ema, bb, vwapBands, vprofile } from '@/lib/indicators'; import { analyze } from '@/lib/eliz'; import { Button } from '@/components/ui/button';
export default function Chart() {
  const ref = useRef<HTMLDivElement>(null), S = useRef<any>({}), lines = useRef<any[]>([]), extra = useRef<any[]>([]);
  const { candles, positions, sym, tf, setTf, tool, set, drawings, alerts, pend } = useStore();
  useEffect(() => { const ch = createChart(ref.current!, { autoSize: true, layout: { background: { color: '#0a0a0a' }, textColor: '#aaa' }, grid: { vertLines: { color: '#161616' }, horzLines: { color: '#161616' } }, timeScale: { timeVisible: true } });
    const l = (color: string, w = 1, st = 0) => ch.addLineSeries({ color, lineWidth: w as any, lineStyle: st, priceLineVisible: false, lastValueVisible: false });
    S.current = { ch, c: ch.addCandlestickSeries(), e9: l('#ffd400'), e20: l('#ff8c00'), e50: l('#00bfff'), vw: l('#e040fb', 2), v1u: l('#9c27b0', 1, 2), v1l: l('#9c27b0', 1, 2), v2u: l('#6a1b9a', 1, 2), v2l: l('#6a1b9a', 1, 2), bu: l('#666'), bl: l('#666') };
    ch.subscribeClick((pm: any) => { if (!pm.point || !pm.time || !useStore.getState().tool) return; useStore.getState().draw({ time: pm.time, price: S.current.c.coordinateToPrice(pm.point.y) }); }); return () => ch.remove(); }, []);
  useEffect(() => { if (candles.length < 60) return; const s = S.current, cl = candles.map((c: any) => c.close);
    const f = (v: number[]) => v.map((y, i) => ({ time: candles[i].time as any, value: y })).filter(x => isFinite(x.value)), b = bb(cl), vb = vwapBands(candles), band = (k: number) => vb.v.map((x, i) => x + k * vb.sd[i]);
    s.c.setData(candles); s.e9.setData(f(ema(cl, 9))); s.e20.setData(f(ema(cl, 20))); s.e50.setData(f(ema(cl, 50))); s.vw.setData(f(vb.v)); s.v1u.setData(f(band(1))); s.v1l.setData(f(band(-1))); s.v2u.setData(f(band(2))); s.v2l.setData(f(band(-2))); s.bu.setData(f(b.u)); s.bl.setData(f(b.l));
    lines.current.forEach(x => s.c.removePriceLine(x)); lines.current = []; extra.current.forEach(x => s.ch.removeSeries(x)); extra.current = [];
    const add = (price: number, color: string, title: string) => lines.current.push(s.c.createPriceLine({ price, color, title, lineStyle: LineStyle.Dashed, lineWidth: 1, axisLabelVisible: true }));
    const sig = analyze(candles), vp = vprofile(candles.slice(-200)); add(sig.hi, '#888', 'Range H'); add(sig.lo, '#888', 'Range L'); if (sig.mon) { add(sig.mon.hi, '#ba68c8', 'Mon H'); add(sig.mon.lo, '#ba68c8', 'Mon L'); }
    add(vp.poc, '#7e57c2', 'POC'); add(vp.vah, '#5c6bc0', 'VAH'); add(vp.val, '#5c6bc0', 'VAL'); if (sig.state === 'TRIGGER') add(sig.fib!, '#ffa726', 'Fib .75');
    positions.filter((p: any) => p.sym === sym).forEach((p: any) => { add(p.entry, '#fff', 'ENTRY'); add(p.sl, '#f44', 'SL'); add(p.tp, '#4f4', 'TP'); });
    drawings.filter((d: any) => d.sym === sym).forEach((d: any) => { if (d.type === 'h') add(d.a.price, '#4fc3f7', 'H'); else if (d.type === 'zone') { add(d.a.price, '#4fc3f7', 'Zone'); add(d.b.price, '#4fc3f7', 'Zone'); }
      else { const ls = s.ch.addLineSeries({ color: '#4fc3f7', lineWidth: 1, priceLineVisible: false, lastValueVisible: false }); ls.setData([d.a, d.b].sort((x: any, y: any) => x.time - y.time).map((p: any) => ({ time: p.time, value: p.price }))); extra.current.push(ls); } });
    alerts.filter((a: any) => a.sym === sym && !a.done).forEach((a: any) => add(a.price, '#ffeb3b', 'ALERT')); }, [candles, positions, sym, drawings, alerts]);
  const T = (k: string, l: string) => <Button size="sm" variant={tool === k ? 'default' : 'secondary'} onClick={() => set({ tool: tool === k ? null : k, pend: null })}>{l}</Button>;
  return <div className="h-full flex flex-col"><div className="flex gap-1 p-1 items-center">{['1m', '5m', '15m', '1h', '4h'].map(t => <Button key={t} size="sm" variant={tf === t ? 'default' : 'secondary'} onClick={() => setTf(t)}>{t}</Button>)}<span className="mx-2 text-amber-400 text-xs">{sym}</span>
    {T('h', 'Level')}{T('zone', 'Zone')}{T('trend', 'Trend')}{T('alert', 'Alert')}<Button size="sm" variant="outline" onClick={() => set({ drawings: drawings.filter((d: any) => d.sym !== sym), alerts: alerts.filter((a: any) => a.sym !== sym), pend: null })}>Clear</Button>{pend && <span className="text-xs text-sky-400">klik titik ke-2</span>}</div><div ref={ref} className="flex-1" /></div>;
}
