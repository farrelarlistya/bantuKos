# BantuKos PWA

Aplikasi web HP (**Progressive Web App**) untuk membantu pemilik kos kecil sampai menengah memantau tanggal jatuh tempo kamar, mengirim tagihan sopan 1 klik lewat WhatsApp pribadi, menerbitkan kuitansi PDF resmi atas nama kos, dan memisahkan buku kas kos dari belanja harian.

---

## Status Proyek

Seluruh tahapan **D1 sampai M6 (Integrasi LandingPage & PWA)** telah selesai dan terverifikasi menyeluruh ([lihat laporan bukti M5](docs/bukti/laporan-verifikasi-m5.md)):

- **D1 — Perencanaan & Desain:** Selesai
- **M1 — Pondasi + 6 Komponen Dasar + Beranda + Seed Bersih:** Selesai
- **M2 — Akun Semua Peran, Aktivasi Pasca-Bayar, & Data Master:** Selesai
- **M3 — Alur Kerja Inti, Kuitansi PDF, Halaman Publik, & Buku Kas:** Selesai
- **M4 — Koreksi Kas Permanen, Mode Baca-Saja, Panel Admin, & `/dev`:** Selesai
- **M5 — Uji Lintas Perangkat, PWA Layar Penuh Mobile, & Siap Pamer:** Selesai
- **M6 — Integrasi Monorepo LandingPage, API Terpadu, & Webhook Mayar:** Selesai

---

## Struktur Monorepo

- `packages/shared` — Kontrak skema Zod, normalisasi WhatsApp (`62...`), kalkulator jatuh tempo otomatis H-3, format Rupiah bulat, rumus buku kas *append-only*, utilitas paket & harga promo langganan, dan unit test Vitest.
- `apps/landing` — Halaman penawaran Next.js 15 (`@bantukos/landing`), checkout QRIS, halaman `/terima-kasih` + panduan bonus, serta redirect `/masuk` ke PWA.
- `apps/api` — Backend Fastify + Prisma ORM (SQLite lokal siap pindah PostgreSQL), `ClockService` terpusat, generator kuitansi PDF ringan (`PDFKit`), pembatalan kas atomik (`voidLedgerService`), manajemen order/kuota promo/webhook Mayar, proteksi peran & mode baca-saja di server, serta Adapter simulasi pembayaran & email.
- `apps/web` — PWA React 19 + Vite + `vite-plugin-pwa` (Workbox Service Worker + manifest `standalone`) + Tailwind CSS v4 (ergonomi One UI 8 & palet hangat buku kas).
- `scripts/start-mobile.mjs` — Peluncur mode PWA produksi satu origin (LAN Wi-Fi & HTTPS Quick Tunnel) untuk uji langsung dan pemasangan aplikasi di HP.

---

## Cara Menjalankan di Lokal

Pastikan **Node.js 20+** dan **npm 10+** sudah terpasang. Pastikan juga `apps/api/.env` (dari `.env.example`) dan `apps/landing/.env.local` (dari `apps/landing/.env.example`) sudah tersedia dengan `INTERNAL_API_SECRET` yang sama.

```bash
# 1. Pasang seluruh dependensi monorepo
npm install

# 2. Siapkan database SQLite dan isi 12 kamar Kos Melati Jaya (0 transaksi)
npm run db:push
npm run demo:reset

# 3. Mode pengembangan (LandingPage port 3000 + API port 3001 + Vite PWA port 5173)
npm run dev
```

Buka **`http://localhost:3000`** (Landing Page) atau **`http://localhost:5173`** (PWA BantuKos) di browser komputer.

---

## Membuka & Memasang sebagai Aplikasi HP (Layar Penuh Tanpa Bilah Browser)

Agar BantuKos dapat ditambahkan ke **Layar Utama HP** dan terbuka **layar penuh selayaknya aplikasi asli (tanpa bilah alamat/pencarian browser)**, jalankan mode produksi PWA (Service Worker aktif penuh):

### Opsi A — Rekomendasi Utama: Tautan HTTPS (Android & iOS Layar Penuh)
Android Chrome mewajibkan tautan **HTTPS** agar tombol *"Tambahkan ke layar utama"* memasang aplikasi **standalone** tanpa bilah browser:

```bash
npm run mobile:https
```

Perintah di atas otomatis membangun bundle PWA (bila belum ada), menjalankan API + server PWA satu origin, dan membuka terowongan aman **Cloudflare Quick Tunnel** (`https://xxxx.trycloudflare.com`).

1. Buka tautan `https://...` tersebut di **Chrome (Android)** atau **Safari (iPhone)**.
2. **Android Chrome:** Ketuk menu titik tiga (`⋮`) → **Tambahkan ke layar utama** → pilih **Instal** (atau buka tab **Akun → Pasang di Layar Utama HP** untuk pemasangan 1 klik).
3. **iPhone Safari:** Ketuk tombol **Bagikan** (kotak panah ke atas) → **Tambah ke Layar Utama** → **Tambah**.
4. Buka ikon **BantuKos** dari Layar Utama HP — aplikasi langsung terbuka layar penuh tanpa bilah pencarian browser.

### Opsi B — Akses Cepat di Wi-Fi Lokal (LAN)
Jika komputer dan HP berada di jaringan Wi-Fi yang sama untuk pratinjau cepat:

```bash
npm run mobile
```

Terminal akan menampilkan alamat lokal (misal `http://192.168.1.10:4173`) yang bisa langsung dibuka dari browser HP.

---

## Akun Seed Demo (`DEMO_MODE=true`)

| Peran | Nama | Nomor WhatsApp | Email | PIN Demo |
| :--- | :--- | :--- | :--- | :--- |
| Pemilik Kos | Ibu Ratna | `081234567890` | `ratna@kosmelati.demo` | `123456` |
| Admin BantuKos | Admin BantuKos | `081100009999` | `admin@bantukos.demo` | `123456` |

- **Panel Kontrol Demo:** buka `/dev` untuk menggeser tanggal (`ClockService`), mensimulasikan pembayaran lunas `LandingPage` → `/aktivasi`, mensimulasikan masa paket berakhir, atau mereset data kembali bersih ke **12 kamar & 0 transaksi**.

---

## Perintah Pengujian & Verifikasi

```bash
npm run typecheck          # Cek tipe TypeScript seluruh workspace (shared, api, web, landing)
npm run build              # Bangun produksi shared, api, bundle PWA web, dan apps/landing
npm run test               # Jalankan unit test Vitest pada packages/shared
npm run verify:integration # Uji alur integrasi LandingPage ↔ API ↔ PWA & webhook Mayar
npm run verify:all         # Jalankan seluruh uji unit + integrasi M2, M3, M4, M5, & LandingPage
npm run demo:reset         # Reset cepat database ke 12 kamar Kos Melati Jaya (0 transaksi)
```

---

## Dokumen Utama

- [Papan Status & Rencana Sprint](docs/rencana-sprint.md)
- [PRD BantuKos (10 Bagian)](docs/prd/prd.md)
- [Panduan Desain & Token Visual](docs/desain/design.md)
- [ADR-0001: Arsitektur 3 Lapis, Database, Kuitansi PDF](docs/adr/0001-arsitektur-dan-stack-bantukos.md)
- [ADR-0002: Integrasi LandingPage ke Monorepo & API Terpadu](docs/adr/0002-integrasi-landing-page-dan-pwa.md)
- [Kredit Aset Visual](docs/desain/gambar/CREDITS.md)
- [Laporan & Bukti Verifikasi M5](docs/bukti/laporan-verifikasi-m5.md)
