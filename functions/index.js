// Backend order proxy. API key hanya ada di Secret Manager. SANDBOX default ON.
const { onSchedule } = require('firebase-functions/v2/scheduler');
const { onRequest } = require('firebase-functions/v2/https');
const { defineSecret } = require('firebase-functions/params');
const admin = require('firebase-admin'); const ccxt = require('ccxt');
admin.initializeApp(); const db = admin.firestore();
const S = Object.fromEntries(['BINANCE_KEY','BINANCE_SECRET','BYBIT_KEY','BYBIT_SECRET','OKX_KEY','OKX_SECRET','OKX_PASSWORD'].map(n => [n, defineSecret(n)]));
const mk = (exchange, market) => { const K = exchange.toUpperCase();
  const ex = new ccxt[exchange === 'binance' && market !== 'spot' ? 'binanceusdm' : exchange]({ apiKey: S[K + '_KEY'].value(), secret: S[K + '_SECRET'].value(), password: exchange === 'okx' ? S.OKX_PASSWORD.value() : undefined, options: { defaultType: market === 'spot' ? 'spot' : 'swap' } });
  if (process.env.LIVE_SANDBOX !== 'false') ex.setSandboxMode(true); return ex; };
const symOf = (m, s) => (m === 'spot' ? s.replace('USDT', '/USDT') : s.replace('USDT', '/USDT:USDT'));
exports.order = onRequest({ secrets: Object.values(S), cors: true, region: 'asia-southeast1' }, async (req, res) => {
  try {
    if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
    const u = await admin.auth().verifyIdToken((req.headers.authorization || '').replace('Bearer ', ''));
    if (u.email !== process.env.ALLOWED_EMAIL) return res.status(403).json({ error: 'forbidden' });
    const { exchange, market, symbol, side, qty, price, sl, tp1, tp2, r, setup, confirm } = req.body;
    if (confirm !== 'LIVE') return res.status(400).json({ error: 'confirm LIVE required' });
    if (!['binance', 'bybit', 'okx'].includes(exchange)) return res.status(400).json({ error: 'bad exchange' });
    if (!(qty > 0) || qty * price > Number(process.env.MAX_NOTIONAL_USD || 200)) return res.status(400).json({ error: 'notional > MAX_NOTIONAL_USD' });
    const ex = mk(exchange, market), sym = symOf(market, symbol), opp = side === 'long' ? 'sell' : 'buy', dir = side === 'long' ? 1 : -1;
    await ex.loadMarkets(); const o = await ex.createOrder(sym, 'market', side === 'long' ? 'buy' : 'sell', qty); const out = { ok: true, id: o.id, sandbox: process.env.LIVE_SANDBOX !== 'false' };
    if (market !== 'spot') { // SL penuh + TP1 50% + TP2 sisa, semua reduceOnly. Dikelola `manage` (BE + trailing).
      const h = Number(ex.amountToPrecision(sym, qty / 2)), ro = { reduceOnly: true };
      const t1 = await ex.createOrder(sym, 'limit', opp, h, tp1, ro); await ex.createOrder(sym, 'limit', opp, Number(ex.amountToPrecision(sym, qty - h)), tp2, ro);
      const s = await ex.createOrder(sym, 'market', opp, qty, undefined, { ...ro, stopLossPrice: sl });
      await db.collection('live').add({ uid: u.uid, exchange, market, sym, side, entry: o.average || price, r, sl, slId: s.id, tp1Id: t1.id, part: false, open: true, setup, t: Date.now() }); out.managed = true;
    } else out.note = 'Spot: tanpa SL/TP otomatis';
    res.json(out);
  } catch (e) { res.status(500).json({ error: String(e.message || e) }); }
});
// EXPERIMENTAL: pindah SL ke BE setelah TP1 terisi, lalu trailing 1R. Cancel+replace punya jeda singkat tanpa SL. UJI DI TESTNET.
exports.manage = onSchedule({ schedule: 'every 1 minutes', secrets: Object.values(S), region: 'asia-southeast1' }, async () => {
  const snap = await db.collection('live').where('open', '==', true).get();
  for (const d of snap.docs) { const t = d.data(); try {
    const ex = mk(t.exchange, t.market), dir = t.side === 'long' ? 1 : -1, opp = dir > 0 ? 'sell' : 'buy'; await ex.loadMarkets();
    const pos = (await ex.fetchPositions([t.sym])).find(p => Math.abs(p.contracts || 0) > 0);
    if (!pos) { await ex.cancelAllOrders(t.sym).catch(() => {}); await d.ref.update({ open: false }); continue; }
    const px = (await ex.fetchTicker(t.sym)).last; let sl = t.sl, part = t.part;
    if (!part && (await ex.fetchOrder(t.tp1Id, t.sym)).status === 'closed') { part = true; sl = t.entry; }
    if (part) { const tr = px - dir * t.r; if ((tr - sl) * dir > 0) sl = tr; }
    if (sl !== t.sl) { await ex.cancelOrder(t.slId, t.sym); const n = await ex.createOrder(t.sym, 'market', opp, pos.contracts, undefined, { reduceOnly: true, stopLossPrice: sl }); await d.ref.update({ sl, slId: n.id, part }); }
  } catch (e) { console.error(t.sym, e.message); } } });
