'use client';
import { useEffect, useState } from 'react'; import { Responsive, WidthProvider } from 'react-grid-layout';
import { useStore } from '@/lib/store'; import Chart from '@/components/Chart'; import { Watchlist, OrderBook, Tape, Macro } from '@/components/Panels'; import { Signal, Positions, Risk, Journal, VolProfile, News } from '@/components/Panels2';
const RGL = WidthProvider(Responsive);
const def = [{ i: 'chart', x: 0, y: 0, w: 6, h: 14 }, { i: 'vp', x: 6, y: 0, w: 2, h: 14 }, { i: 'book', x: 8, y: 0, w: 2, h: 14 }, { i: 'tape', x: 10, y: 0, w: 2, h: 14 }, { i: 'watch', x: 0, y: 14, w: 2, h: 9 }, { i: 'sig', x: 2, y: 14, w: 3, h: 9 }, { i: 'pos', x: 5, y: 14, w: 3, h: 9 }, { i: 'jr', x: 8, y: 14, w: 4, h: 9 }, { i: 'risk', x: 0, y: 23, w: 3, h: 7 }, { i: 'macro', x: 3, y: 23, w: 3, h: 7 }, { i: 'news', x: 6, y: 23, w: 6, h: 9 }];
export default function Page() {
  const [ok, setOk] = useState(false); const { connect, trade, positions, close, last, layout2, set, mode, toasts } = useStore();
  useEffect(() => { setOk(true); connect(); }, []);
  useEffect(() => { const k = (e: KeyboardEvent) => { if ((e.target as HTMLElement).tagName === 'INPUT' || (e.target as HTMLElement).tagName === 'SELECT') return; const c = e.key.toLowerCase();
    if (c === 'b') trade('long', e.shiftKey); if (c === 's') trade('short', e.shiftKey); if (c === 'x') useStore.getState().positions.forEach((p: any) => close(p.id, useStore.getState().last)); }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, []);
  if (!ok) return null;
  return <div className="min-h-screen"><div className="flex justify-between bg-zinc-900 px-2 py-1 text-xs"><b className="text-amber-400">ELIZ SCALPING TERMINAL</b><span className="text-yellow-300 truncate">{toasts[0]?.m}</span><span className={mode === 'live' ? 'text-red-500 font-bold animate-pulse' : 'text-blue-400'}>{mode.toUpperCase()} MODE</span></div>
    <RGL className="layout" layouts={{ lg: layout2 || def }} breakpoints={{ lg: 900, sm: 0 }} cols={{ lg: 12, sm: 4 }} rowHeight={30} draggableHandle=".drag" margin={[4, 4]} onLayoutChange={(l: any) => set({ layout2: l })}>
      <div key="chart"><div className="h-full bg-black border border-zinc-800"><Chart /></div></div><div key="vp"><VolProfile /></div><div key="jr"><Journal /></div><div key="news"><News /></div><div key="book"><OrderBook /></div><div key="tape"><Tape /></div><div key="watch"><Watchlist /></div><div key="sig"><Signal /></div><div key="pos"><Positions /></div><div key="risk"><Risk /></div><div key="macro"><Macro /></div></RGL>
    <p className="p-2 text-[10px] text-red-400">⚠ DISCLAIMER: Alat trading berisiko SANGAT TINGGI. Tidak ada jaminan profit. Anda bisa kehilangan seluruh modal. Bukan nasihat keuangan. Gunakan paper mode dulu.</p></div>;
}
