# EliZ Scalping Terminal

Terminal trading ala Bloomberg untuk crypto scalping, berbasis logika scenario @eliz883: range edge, deviation+reclaim, breakout-retest. **No trigger, no trade.**

> ## ⚠ DISCLAIMER
> Ini alat trading **berisiko sangat tinggi**. Tidak ada jaminan profit. Leverage bisa menghabiskan seluruh modal. Ini bukan nasihat keuangan dan logikanya belum terbukti profitable secara statistik. Gunakan Paper mode dulu, lalu testnet, baru uang kecil. Semua risiko ada pada Anda.

## Arsitektur (penting)
GitHub Pages hanya hosting **statis**, jadi Next.js API Routes / Server Actions **tidak bisa jalan** di sana. Maka:
- **Frontend** (Next.js static export di GitHub Pages): chart, order book, tape, sinyal, paper trading. Data langsung dari WebSocket publik Binance.
- **Backend live trading** (`functions/`, Firebase Cloud Functions + ccxt): API key exchange hanya di Firebase Secret Manager, tidak pernah di browser/repo. Dilindungi Firebase Auth (hanya `ALLOWED_EMAIL`), konfirmasi `LIVE`, batas `MAX_NOTIONAL_USD`, dan **sandbox/testnet ON secara default**.

## 1. Upload ke GitHub (lewat web)
1. Ekstrak zip di komputer. GitHub web **tidak** mengekstrak zip otomatis.
2. Repo baru > Add file > Upload files > seret **isi** folder (bukan zip).
3. Folder `.github` sering tersembunyi. Cek di tab Code bahwa `.github/workflows/deploy.yml` ada. Jika tidak: Add file > Create new file, ketik nama `.github/workflows/deploy.yml`, tempel isi file `deploy.yml` yang disertakan.

## 2. GitHub Pages
Settings > Pages > Source: **GitHub Actions**. Push ke `main` akan men-deploy otomatis. URL: `https://USER.github.io/NAMA-REPO/`.
(Jika repo bernama `USER.github.io`, hapus baris `NEXT_PUBLIC_BASE_PATH` di workflow.)

## 3. Firebase (opsional, hanya untuk LIVE)
1. Firebase Console: buat project, upgrade ke **Blaze** (wajib untuk Functions, Scheduler, Secret Manager). Build > **Firestore Database** > Create (production mode). Rules di `firestore.rules` ikut ter-deploy oleh workflow.
2. Authentication > Sign-in method > aktifkan **Google**. Settings > Authorized domains > tambahkan `USER.github.io`.
3. Project settings > Web app: salin config.
4. Buka **Google Cloud Shell** (console.cloud.google.com, ikon terminal). Isi secret:
   ```
   firebase functions:secrets:set BINANCE_KEY --project PROJECT_ID
   firebase functions:secrets:set BINANCE_SECRET --project PROJECT_ID
   ```
   Ulangi untuk `BYBIT_KEY/SECRET`, `OKX_KEY/SECRET/PASSWORD`. Untuk exchange yang tidak dipakai, isi nilai dummy.
5. API key di exchange: **tanpa izin withdraw**, batasi IP jika bisa. Mulai dengan key testnet.
6. IAM > Service Accounts: buat service account dengan role *Cloud Functions Admin*, *Service Account User*, *Firebase Admin*, *Cloud Scheduler Admin*, *Secret Manager Viewer*. Buat key JSON.
7. GitHub Settings > Secrets and variables > Actions:
   - **Secret** `FIREBASE_SERVICE_ACCOUNT` = isi JSON key.
   - **Variables**: `FIREBASE_API_KEY`, `FIREBASE_AUTH_DOMAIN`, `FIREBASE_PROJECT_ID`, `FIREBASE_APP_ID`, `ALLOWED_EMAIL`, `MAX_NOTIONAL_USD` (mis. 50), `LIVE_SANDBOX` (`true`), `DEPLOY_FUNCTIONS` (`true`), `ORDER_URL` (URL function `order` dari log deploy pertama, lalu jalankan ulang workflow).
8. Hanya set `LIVE_SANDBOX=false` setelah testnet terbukti jalan.

## Fitur
- **Dashboard** drag/resize (layout tersimpan). Chart multi-TF: EMA 9/20/50, VWAP + band ±1σ/±2σ (reset harian UTC), Bollinger. RSI/MACD/ATR di panel sinyal.
- **Volume Profile** (200 bar terakhir, POC/VAH/VAL, juga digaris di chart).
- **Drawing tools**: Level, Zone, Trend (klik chart). **Alert level**: tombol Alert lalu klik harga; bunyi + notifikasi di header. Alert juga berbunyi saat ada TRIGGER baru.
- **News / X**: berita CryptoCompare dengan filter keyword, dan embed timeline @eliz883 (bisa kosong jika X memblokir embed).
- **Jurnal**: tersimpan lokal (500 trade terakhir), di-hash-chain (SHA-256), export CSV, dan sync ke Firestore (`users/{uid}/journal`) setelah klik "Login & sync DB".
- **UI**: shadcn/ui (Button, Tabs, Input, Badge) + Tailwind; `components.json` siap untuk `npx shadcn add`.
- Shortcut: `B` long, `S` short, `Shift+B/S` force tanpa trigger, `X` tutup semua.

## Engine EliZ (src/lib/eliz.ts)
Range edge, deviation+reclaim, breakout-retest, **Monday Range**, **Fib 0.75** (konfluensi), **OBV confirmation** (wajib), volume (wajib), RR minimal 2. Hanya candle **tertutup** yang dipakai (anti look-ahead). Paper fill pesimistis: slippage 0.02% melawan Anda, fee 0.04%.
> Detail konsep diimplementasi dari ringkasan riwayat chat, bukan dari file sumber. **Cocokkan dengan transkrip/file EliZ asli Anda** (terutama definisi Fib 0.75 dan Monday Range).

## Validasi statistik (protokol terkunci)
Panel Jurnal menghitung WR, PF, rata-rata R, SQN, dan CI95 batas bawah expectancy. Gate LIVE: **n ≥ 150 trade, ≥ 20 minggu, CI95 low > 0R**. Jika belum lulus, mode LIVE meminta Anda mengetik `TANPA VALIDASI`. Gate lulus **bukan** jaminan profit.

## Kalender makro (diverifikasi 28 Nov 2026)
Sumber: federalreserve.gov, bls.gov, bea.gov. Isi `src/lib/macro.ts`: NFP 4 Des, FOMC 9 Des (19:00 UTC), CPI 10 Des, PPI 15 Des, PCE 23 Des 2026, CPI 13 Jan 2027, PCE 28 Jan 2027. PCE Nov: satu halaman BEA lama menyebut 18 Des, rilis resmi Oct 2026 menyebut 23 Des (dipakai). **Belum diverifikasi**: NFP Jan 2027 dan FOMC 2027 (jadwal direvisi The Fed pada 12 Nov 2026).

## Live trading
Entry market + SL penuh + TP1 (50% di 1R) + TP2 (sisa), semuanya reduceOnly. Fungsi terjadwal `manage` (tiap 1 menit) memindah SL ke BE setelah TP1 terisi, lalu trailing 1R. **EXPERIMENTAL**: cancel+replace SL punya jeda singkat tanpa proteksi, dan perilaku reduceOnly/stopLossPrice berbeda per exchange. Wajib uji di testnet. Spot hanya entry tanpa SL/TP.

## Batasan
Paper P&L hanya dipantau untuk simbol yang sedang dibuka. Tidak ada backtest engine. Hasil paper lebih optimis dari realita.
