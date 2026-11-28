// DIVERIFIKASI 28 Nov 2026: FOMC (federalreserve.gov), NFP/CPI/PPI (bls.gov), PCE (bea.gov). Semua dalam UTC.
// NFP 08:30 ET, CPI 08:30 ET, FOMC 14:00 ET (Dec 8-9, keputusan 9 Des), PCE Nov 2026: BEA 23 Des (satu halaman BEA lama menyebut 18 Des; rilis resmi Oct 2026 menyebut 23 Des).
// BELUM diverifikasi: NFP Jan 2027 dan jadwal FOMC 2027 (The Fed merevisi jadwal 2027 pada 12 Nov 2026). Tambahkan setelah dicek.
export const EVENTS = [
  { n: 'NFP', t: '2026-12-04T13:30:00Z' }, { n: 'FOMC', t: '2026-12-09T19:00:00Z' }, { n: 'CPI', t: '2026-12-10T13:30:00Z' },
  { n: 'PPI', t: '2026-12-15T13:30:00Z' }, { n: 'PCE', t: '2026-12-23T13:30:00Z' }, { n: 'CPI', t: '2027-01-13T13:30:00Z' }, { n: 'PCE', t: '2027-01-28T13:30:00Z' }];
export function macroState(now = Date.now()) {
  for (const e of EVENTS) { const d = (Date.parse(e.t) - now) / 60000;
    if (d <= 60 && d > 0) return { level: 'PRE', mult: 0.5, ev: e, d };
    if (d <= 0 && d >= -30) return { level: 'POST', mult: 0, ev: e, d }; }
  return { level: 'CLEAR', mult: 1, ev: null as any, d: 0 };
}
export const nextEvent = (now = Date.now()) => EVENTS.find(e => Date.parse(e.t) > now);
