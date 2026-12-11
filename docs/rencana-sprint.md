# Rencana Sprint & Papan Status — BantuKos PWA

Dokumen ini menjadi papan status resmi lintas sesi untuk proyek **BantuKos PWA**. Setiap akhir sesi atau milestone, status tahap dan catatan keputusan wajib diperbarui di sini.

---

## 1. Papan Status Tahap

| Sesi | Tahap | Fokus Pekerjaan | FR / NFR Terikat | Status |
| :--- | :--- | :--- | :--- | :--- |
| **Sesi 1** | **D1 — Perencanaan & Desain** | Drilling 3 putaran, kunci persona, PRD 10 bagian, token visual & peta layar, ADR arsitektur, `.gitignore` (termasuk `AGENTS.md`), dan rencana sprint. | Seluruh `FR` & `NFR` dikunci | **SELESAI** (2026-12-07) |
| **Sesi 2** | **M1 — Pondasi + 6 Komponen Dasar + Seed Bersih** | Setup monorepo (`packages/shared`, `apps/api`, `apps/web`), Prisma SQLite, `ClockService`, manifest PWA, token `@theme` Tailwind v4, 6 komponen interaksi dasar, desain FigCraft + 1 halaman bukti utuh (Beranda), dan seed 12 kamar Kos Melati Jaya (0 transaksi). | `FR-01`, `NFR-01`, `NFR-03`, `NFR-04`, `NFR-05`, `NFR-06`, `NFR-07` | **SELESAI** (2026-12-08) |
| **Sesi 3** | **M2 — Akun Semua Peran & Data Master** | Alur masuk WA + PIN 6 angka (seragam `LandingPage`), aktivasi akun pasca-bayar lewat tautan email (`/aktivasi` atur PIN & profil kos awal + simulasi bayar lunas `LandingPage` untuk uji lokal), pemulihan Lupa PIN email simulasi, proteksi peran server, profil 1 kos, CRUD kamar & penghuni, serta arsip penghuni pindah keluar. | `FR-02`, `FR-03`, `FR-04`, `FR-05`, `NFR-02` | **SELESAI** (2026-12-08) |
| **Sesi 4** | **M3 — Alur Kerja Inti & Kuitansi PDF** | Status jatuh tempo otomatis H-3, kirim tagihan WA 1 klik, catat bayar lunas anti-dobel, kuitansi PDF server-side (PDFKit) + Web Share API + fallback, halaman kuitansi publik tanpa login, serta buku kas kos & laporan bulanan. | `FR-06`, `FR-07`, `FR-08`, `FR-09`, `FR-10`, `FR-11`, `NFR-01`, `NFR-05` | **SELESAI** (2026-12-08) |
| **Sesi 5** | **M4 — Koreksi Kas, Paket Habis, Admin, & `/dev`** | Pembatalan salah catat (koreksi append-only & cap DIBATALKAN), mode baca-saja saat masa paket habis, simulasi perpanjangan paket (Adapter), panel Admin (reset PIN & atur paket), serta panel `/dev` (geser tanggal & reset demo). | `FR-12`, `FR-13`, `FR-14`, `FR-15`, `NFR-01`, `NFR-02`, `NFR-07` | **SELESAI** (2026-12-08) |
| **Sesi 6** | **M5 — Uji Lintas Perangkat & Siap Pamer** | Verifikasi menyeluruh semua peran, skrip akses lintas perangkat di HP lokal/tunnel (`npm run mobile` & `npm run mobile:https`), penyempurnaan PWA standalone layar penuh (manifest, ikon maskable/apple-touch-icon, Service Worker, safe-area), audit aksesibilitas & bahasa manusia, perapihan `README.md`, dan bukti akhir di `docs/bukti/`. | `FR-15`, `NFR-03`, `NFR-04`, `NFR-05` | **SELESAI** (2026-12-08) |
| **Sesi 7** | **M6 — Integrasi LandingPage & PWA** | Penggabungan `LandingPage` ke monorepo `apps/landing` (`@bantukos/landing`), penyatuan harga/skema di `packages/shared`, sentralisasi checkout, kuota promo, order, & webhook Mayar di `apps/api`, alur `/terima-kasih` → `/aktivasi` tanpa login ganda, `ADR-0002`, serta uji `verify:integration`. | `FR-01`, `FR-02`, `FR-13`, `NFR-02`, `NFR-04` | **SELESAI** (2026-12-10) |
| **Sesi 8** | **M6.5 — Penyempurnaan Utilitas Listrik, Panduan Bonus, & Feature Flag v1** | Pembeda utilitas listrik (`TOKEN_MANDIRI`/`MASUK_SEWA`), cuplikan mobile asli di landing page, 3 Panduan Bonus + generator PDF, dan feature flag rilis v1 (`ENABLE_BONUS_GUIDES=false`) pada commit `7697bc4`. | `FR-03`, `FR-07`, `FR-09`, `FR-11` | **SELESAI** (2026-12-10) |
| **Sesi 9** | **M7 — Production Hardening & Integrasi Nyata (`P0` + `P1`)** | Penyatuan & perbaikan integrasi **Mayar nyata untuk kedua jalur** (pembayaran pertama `apps/landing` & perpanjangan paket PWA `/akun`, hapus *silent fallback* ke `SIMULATION`, fix webhook Mayar `status: true`/`transactionId`/`productName`/verifikasi `amount`, dukungan Mayar Sandbox `api.mayar.io` & Live `api.mayar.id`), perbaikan kebocoran `demoMode` & WA Admin di `/masuk`, migrasi penuh PostgreSQL (`docker-compose.dev.yml` + `prisma/migrations`) + `seed:admin` + guard `resetDemo`, kunci zona waktu WIB, format kuitansi `BK-2026-001-8K4P` anti-enumerasi, hardening keamanan (`rate-limit`, `helmet`, CORS whitelist, fail-fast secret, `sessionVersion`), perbaikan Resend + URL PDF + auto-polling `/terima-kasih`, serta *single-origin serving* `apps/web` + `apps/api` & *graceful shutdown*. | `FR-02`, `FR-08`, `FR-09`, `FR-10`, `FR-13`, `NFR-01`, `NFR-02`, `NFR-06` | **DIRENCANAKAN** |
| **Sesi 10** | **M8 — Infrastruktur, Legal, Operasional, & Go-Live (`P2` + `P3`)** | Dockerfile & konfigurasi Railway/VPS, CI GitHub Actions, backup & uji restore PostgreSQL, monitoring Sentry & uptime, peningkatan Panel Admin (pagination, audit log, riwayat order, kirim ulang aktivasi), cron pengingat paket H-7/H-3/H-0 & housekeeping, halaman legal & SEO/OG `apps/landing`, UX lapangan terpilih (**ekspor rekap kas bulanan PDF/CSV & banner offline PWA**), serta cutover & uji transaksi QRIS Mayar nyata. | `FR-13`, `FR-14`, `NFR-03`, `NFR-04`, `NFR-05` | **DIRENCANAKAN** |

---

## 2. Checklist Keluar Tahap D1

- [x] Drilling 3 putaran selesai dan disetujui eksplisit oleh pemilik proyek.
- [x] `AGENTS.md` lokal terisi lengkap dan masuk ke `.gitignore` atas permintaan pemilik.
- [x] `docs/prd/prd.md` terisi lengkap 10 bagian baku tanpa bagian kosong.
- [x] Seluruh `FR-01`–`FR-15` dan `NFR-01`–`NFR-07` terikat ke tahap milestone dan memiliki cara pembuktian.
- [x] `docs/desain/design.md` memuat token warna, tipografi, ukuran sentuh, 6 komponen standar, peta layar inti, dan format Kuitansi PDF.
- [x] `docs/adr/0001-arsitektur-dan-stack-bantukos.md` mengunci arsitektur dan tech stack sebelum M1.

---

## 3. Log Keputusan Penting

| Tanggal | Keputusan | Referensi |
| :--- | :--- | :--- |
| 2026-12-07 | Peran terdiri dari Pemilik Kos, Admin BantuKos, dan Halaman Kuitansi Publik tanpa login penghuni, dengan kuitansi berbentuk file PDF praktis dikirim ke WA. | `docs/prd/prd.md` Bagian 3, 4 |
| 2026-12-07 | Satu akun mengelola satu nama kos, tanggal jatuh tempo per kamar (1–28), dan nominal sewa satu angka utuh tanpa rincian biaya tambahan atau cicilan. | `docs/prd/prd.md` Bagian 1, 6 |
| 2026-12-07 | Skema akun Nomor WA (`62...`), PIN 6 angka (`scrypt`), dan kode paket disamakan dengan `../LandingPage`. | `docs/adr/0001-arsitektur-dan-stack-bantukos.md` |
| 2026-12-07 | Buku kas memakai prinsip append-only (koreksi resmi tanpa hapus riwayat) dan akun masuk mode baca-saja saat masa paket berakhir. | `docs/prd/prd.md` Bagian 8 |
| 2026-12-07 | Berkas `AGENTS.md` lokal dimasukkan ke `.gitignore` atas instruksi eksplisit pemilik proyek. | `.gitignore` |
| 2026-12-08 | Opsi 1 (Paid-Only Onboarding): Pendaftaran & pembayaran paket hanya dilakukan di `LandingPage`; setelah lunas, sistem membuat akun otomatis dan mengirim tombol tautan aktivasi sekali klik lewat email menuju `/aktivasi` di PWA (atur PIN 6 angka & profil kos awal), tanpa pendaftaran gratis mandiri di PWA. | `docs/prd/prd.md` Bagian 3, 4, 6, 10; `docs/adr/0001-arsitektur-dan-stack-bantukos.md` |
| 2026-12-08 | Kunci unik anti bayar ganda memakai kolom opsional `RentPayment.activePeriodLock` (`"${roomId}:${billingPeriod}"` saat `PAID`, `null` saat `VOIDED`) sehingga atomik di tingkat database baik SQLite maupun PostgreSQL sekaligus siap untuk pembatalan koreksi M4. | `apps/api/prisma/schema.prisma`, `apps/api/src/routes/payments.ts` |
| 2026-12-08 | Pembatalan salah catat (`FR-12`) disatukan dalam layanan transaksi atomik `voidLedgerService.ts` yang melayani pembatalan dari `/kas` maupun `/kamar/:id` (kuitansi), menjamin setiap entri hanya boleh dibatalkan sekali (`reversesEntryId @unique`), melepaskan `activePeriodLock`, dan menjaga saldo bulan yang dikoreksi selalu akurat tanpa hapus riwayat. | `apps/api/src/services/voidLedgerService.ts`, `apps/api/src/routes/cash.ts`, `apps/api/src/routes/payments.ts` |
| 2026-12-08 | Opsi A Perpanjangan & Panel Admin: Status langganan di `/akun`, `/admin`, dan `/dev` berfokus pada tanggal & sisa masa aktif (`Aktif s.d. ... · Sisa X hari`), bukan label durasi paket yang tertimpa. Menambah durasi pendek saat akun masih aktif tidak menurunkan `user.plan` (`resolveEffectivePlan`), dan aksi Admin diubah menjadi **Tambah Masa Aktif** (`+30/+180/+365 hari`) dengan catatan opsional yang tersimpan di riwayat perpanjangan. | `packages/shared/src/plans.ts`, `apps/api/src/routes/admin.ts`, `apps/web/src/pages/AdminPage.tsx`, `apps/web/src/pages/AkunPage.tsx` |
| 2026-12-08 | PWA Standalone Layar Penuh & Lintas Perangkat (M5): `vite.config.ts` & `index.html` disempurnakan dengan `display: "standalone"`, `theme_color: "#f2efe9"`, meta iOS/Android layar penuh, ikon bersih 192/512/maskable/apple-touch-icon (tanpa artefak tepi), Workbox SW dengan `navigateFallbackDenylist: [/^\/api\//]` agar unduhan PDF tidak dicegat, safe-area inset CSS, tombol pasang di `/akun`, serta skrip satu origin `npm run mobile` (LAN) & `npm run mobile:https` (Cloudflare Quick Tunnel) agar pemasangan di HP berjalan layar penuh tanpa bilah alamat browser. | `apps/web/vite.config.ts`, `apps/web/index.html`, `apps/web/src/lib/usePwaInstall.ts`, `scripts/start-mobile.mjs`, `docs/bukti/laporan-verifikasi-m5.md` |
| 2026-12-10 | Integrasi Monorepo `apps/landing` & Backend Terpadu (1B + 2A + H2 Railway): `../LandingPage` disalin bersih ke `apps/landing` (`@bantukos/landing`), penyimpanan `.data/store.json` serta rute duplikat dipensiunkan, seluruh order/kuota promo/webhook Mayar disatukan ke `apps/api`, `/masuk` di landing dialihkan ke PWA, dan `/terima-kasih` mengarahkan langsung ke `/aktivasi?token=...`. Target hosting produksi memakai Railway PaaS (`bantukos.id` → `apps/landing`, `app.bantukos.id` → `apps/web` + `apps/api`), tetap portabel ke VPS via `.env` dan `output: "standalone"`. | `docs/adr/0002-integrasi-landing-page-dan-pwa.md`, `apps/landing/`, `apps/api/src/routes/landing.ts`, `apps/api/src/services/landingOrderService.ts` |
| 2026-12-10 | Penambahan pembeda model listrik (`TOKEN_MANDIRI` / `MASUK_SEWA`), cuplikan mobile asli di `apps/landing`, fitur 3 Panduan Bonus + generator PDF, serta feature flag `ENABLE_BONUS_GUIDES=false` untuk rilis produksi v1 (commit `7697bc4`). | `packages/shared/src/features.ts`, `packages/shared/src/bonuses.ts`, `apps/api/src/routes/bonuses.ts`, `apps/web/src/pages/PanduanBonusPage.tsx` |
| 2026-12-12 | Audit kesiapan produksi pasca-M6 menetapkan 2 sprint final menuju *production live*: **M7** untuk `P0+P1` (*production hardening* & integrasi nyata) dan **M8** untuk `P2+P3` (infrastruktur, legal, operasional, & uji Go-Live nyata). | Bagian 4, 5, dan 6 dokumen ini |
| 2026-12-12 | Keputusan pemilik untuk M7 & M8 dikunci: (1) migrasi penuh ke PostgreSQL (+ `docker-compose.dev.yml` lokal), (2) format nomor kuitansi anti-enumerasi `BK-2026-001-8K4P`, (3) ruang lingkup UX M8.4 fokus ke **ekspor rekap kas bulanan (PDF/CSV) & banner offline PWA** (tanpa fitur tunggakan bulan lalu & hapus kamar), dan (4) penyatuan integrasi Mayar nyata untuk pembayaran pertama `LandingPage` maupun perpanjangan PWA (dukungan Sandbox & Live). | Bagian 4, 5, dan 6 dokumen ini |

---

## 4. Rancangan Sprint M7 — Production Hardening & Integrasi Nyata

**Tujuan:** Menutup seluruh celah keamanan, integritas pembayaran, zona waktu, dan konfigurasi produksi (`P0` + `P1`) sebelum deployment *staging online*, tanpa memutus mode demo/simulasi lokal (`DEMO_MODE=true`).

### 4.1 Lapisan `packages/shared` (Kontrak & Aturan Domain)
- [ ] **Kunci Zona Waktu WIB (`Asia/Jakarta` / UTC+7):** Ubah `getBillingPeriod`, `formatDateId`, `formatIsoDateInput`, dan `calculateRoomDueStatus` di `packages/shared/src/date.ts` dan `packages/shared/src/dueStatus.ts` agar mengekstrak tanggal/bulan/tahun berbasis WIB, bukan waktu lokal OS server.
- [ ] **Unit test batas waktu WIB:** Tambahkan pengujian di `packages/shared/tests/domain.test.ts` untuk transisi pukul `00:00–06:59 WIB` (mis. `2026-12-31T18:30:00Z` → `2027-01-01 01:30 WIB`).
- [ ] **Kontrak konfigurasi publik & perpanjangan Mayar:** Tambahkan `PublicAppConfigResponseSchema` (`demoMode`, `features`, `adminWhatsapp`, `landingUrl`), perluas `RenewSubscriptionResponseSchema` untuk mendukung `mode: "simulation"` (`PAID`) dan `mode: "mayar"` (`orderCode`, `checkoutUrl`, `PENDING`), serta selaraskan `PublicReceiptDetailSchema` & `ReceiptDetailSchema` untuk kode verifikasi publik anti-enumerasi.

### 4.2 Lapisan `apps/api` (Database, Keamanan, Integrasi, & Single-Origin Serving)
- [ ] **M7.1 — Integrasi Mayar Penuh (Daftar Baru LandingPage + Perpanjangan PWA):** Satukan pembuat transaksi Mayar (`paymentGatewayAdapter.ts`) untuk `NEW_ACCOUNT` (`apps/landing`) dan `RENEWAL` (`POST /api/subscription/renew` di `routes/subscriptions.ts`) dengan `redirectUrl: "${APP_BASE_URL}/akun?renewOrder=${orderCode}"`; hapus *silent fallback* ke `SIMULATION` saat `DEMO_MODE=false` (wajib *fail-fast* bila `MAYAR_API_KEY` / `MAYAR_WEBHOOK_SECRET` kosong); blokir `/api/checkout/simulasi` saat mode produksi; perbaiki `POST /api/webhooks/mayar` agar menangani `data.status` boolean (`true`) maupun string, key `event` maupun `event.received`, menyimpan `mayarPaymentId` + `transactionId`, memeriksa `productName`, serta memverifikasi nominal `amount` terhadap order DB; dukung konfigurasi Mayar Sandbox (`api.mayar.io`) dan Live (`api.mayar.id`), serta sediakan `GET /api/subscription/orders/:orderCode` untuk cek status di `/akun`.
- [ ] **M7.2 — Migrasi Penuh PostgreSQL, Bootstrap Admin, & Guard Demo:** Pindahkan `schema.prisma` penuh ke `postgresql`, buat migrasi resmi `prisma/migrations/`, dan sediakan `docker-compose.dev.yml` lokal; tambah `User.sessionVersion` (`Int @default(0)`), format kode kuitansi publik anti-enumerasi `BK-2026-001-8K4P`, dan counter atomik nomor kuitansi per `(kosId, year)`; buat skrip idempoten `seed:admin` dari env; pasang guard keras di `resetDemo.ts` agar menolak jalan saat `DEMO_MODE=false` atau `NODE_ENV=production`.
- [ ] **M7.3 — Keamanan Server & Hardening Sesi:** Pasang `@fastify/helmet` dan `@fastify/rate-limit` (ketat di `/api/auth/login`, `/api/auth/recovery/request`, `/api/internal/checkout`, `/api/public/receipts/*`); aktifkan `trustProxy: true` dan whitelist CORS ke `APP_BASE_URL` & `LANDING_BASE_URL`; wajibkan fail-fast startup jika `DEMO_MODE=false` tanpa `SESSION_SECRET`, `INTERNAL_API_SECRET`, atau `DATABASE_URL` valid; naikkan `sessionVersion` saat ganti/reset PIN; tambahkan `GET /api/public/config` dan bersihkan `GET /api/health` agar tidak mengekspos `roomsCount` di produksi.
- [ ] **M7.4 — Penguatan Resend, Webhook Mayar, URL PDF, & Query WIB:** Cek `response.ok` + retry ringan + hapus fallback `.example` di `emailAdapter.ts`; lengkapi verifikasi webhook Mayar (header token/signature + payload `status: true` + `amount`); seragamkan URL verifikasi PDF di `payments.ts` ke `APP_BASE_URL`; ubah query batas bulan di `dashboard.ts` dan `cash.ts` berbasis WIB (`+07:00`).
- [ ] **M7.5 — Single-Origin Production Serving & Graceful Shutdown:** Layani `apps/web/dist` lewat `@fastify/static` di `server.ts` (cache `immutable` untuk `/assets/*`, `no-cache` untuk `index.html`, `sw.js`, `manifest.webmanifest`, dan SPA fallback non-`/api/*`); tambah handler `SIGTERM`/`SIGINT` di `index.ts` (`app.close()` + `prisma.$disconnect()`).

### 4.3 Lapisan `apps/web` & `apps/landing`
- [ ] **PWA (`apps/web`):** Ubah default `demoMode` di `AuthContext.tsx` menjadi `false` dan muat `/api/public/config` saat startup; hapus hardcode WA Admin demo (`6281100009999`) dan `localhost:3000` di `MasukPage.tsx`; dukung redirect `checkoutUrl` + polling `?renewOrder=...` di `AkunPage.tsx`; pasang `ErrorBoundary` global di `App.tsx`.
- [ ] **Landing Page (`apps/landing`):** Tambahkan *auto-polling* ringan pada status `PENDING` di `TerimaKasihClient.tsx` agar otomatis menampilkan tombol aktivasi begitu webhook Mayar masuk tanpa perlu klik muat ulang manual.

### 4.4 Dokumentasi & Kriteria Keluar M7
- [ ] Tulis `docs/adr/0003-production-hardening-postgresql-dan-renewal-mayar.md` dan lengkapi `.env.example` (`SESSION_SECRET`, `ADMIN_WHATSAPP`, `TZ=Asia/Jakarta`, `SERVE_WEB_DIST`, `MAYAR_BASE_URL`, env `seed:admin`).
- [ ] Buat dan luluskan `npm run verify:m7` (daftar baru & perpanjangan Mayar `PENDING` → webhook payload boolean `status: true` + verifikasi `amount`, *fail-fast* bila `MAYAR_API_KEY` kosong saat `PAYMENT_PROVIDER=MAYAR` & `DEMO_MODE=false`, `/api/public/config` saat `DEMO_MODE=false`, rate-limit `429`, invalidasi `sessionVersion`, anti-enumerasi kuitansi `404`, batas bulan WIB) serta pastikan `npm run typecheck`, `npm run test`, `npm run build`, dan `npm run verify:all` lulus 100%.

---

## 5. Rancangan Sprint M8 — Infrastruktur, Legal, Operasional, & Go-Live

**Tujuan:** Membawa sistem yang sudah *hardened* ke domain produksi (`bantukos.id` & `app.bantukos.id`) dengan pipeline CI/CD, observabilitas, kelengkapan legal, panel operasional Admin, serta verifikasi transaksi uang nyata.

### 5.1 Workstream M8.1 — Infrastruktur, Deployment, & CI/CD
- [ ] Siapkan `Dockerfile.api` (multi-stage `shared` + `web` + `api`, menjalankan `prisma migrate deploy` dengan `SERVE_WEB_DIST=true` & `TZ=Asia/Jakarta`) dan `Dockerfile.landing` (Next.js `standalone`), plus konfigurasi Railway (`railway.toml`) / VPS portabel.
- [ ] Buat workflow CI `.github/workflows/ci.yml` (`npm ci` → `typecheck` → `test` → `build`).
- [ ] Aktifkan backup harian otomatis PostgreSQL dan lakukan 1x uji *restore* nyata ke database *staging*.

### 5.2 Workstream M8.2 — Observabilitas, Panel Admin Operasional, & Automasi
- [ ] Integrasikan Sentry error tracking (opsional via `SENTRY_DSN`) di `apps/api`, `apps/web`, dan `apps/landing`, serta setup *uptime monitor* eksternal ke `/api/health` dan `bantukos.id`.
- [ ] Tingkatkan Panel Admin (`admin.ts` & `AdminPage.tsx`): tambah *pagination* daftar pemilik kos, tabel `AdminAuditLog`, tampilan riwayat `SubscriptionOrder` untuk pelacakan CS & proses Garansi 7 Hari, serta tombol **Kirim Ulang Tautan Aktivasi** bagi akun yang belum mengatur PIN.
- [ ] Tambah scheduler/cron harian: pengingat masa paket H-7/H-3/H-0 lewat Resend (memenuhi janji FAQ no. 4) dan pembersihan berkala `MagicToken` kedaluwarsa serta `SubscriptionOrder` `PENDING` usang.

### 5.3 Workstream M8.3 — Legal, SEO, & Kepatuhan (`apps/landing`)
- [ ] Tambahkan halaman `/kebijakan-privasi`, `/syarat-ketentuan`, dan informasi mekanisme **Garansi 7 Hari Uang Kembali** beserta tautannya di footer `LandingPageClient.tsx`.
- [ ] Lengkapi `metadataBase`, `openGraph` image (1200×630), `twitter` card di `apps/landing/src/app/layout.tsx`, serta `robots.ts`, `sitemap.ts`, dan `not-found.tsx`.

### 5.4 Workstream M8.4 — Penyempurnaan UX Lapangan Terpilih
- [ ] Ekspor rekap Buku Kas Kos bulanan (PDF/CSV) di `KasPage.tsx` untuk arsip pemilik.
- [ ] Banner status *offline* ramah pada PWA saat perangkat kehilangan koneksi internet.

### 5.5 Workstream M8.5 — Cutover & Checklist Uji Go-Live Nyata
- [ ] Pasang domain & SSL (`bantukos.id` → `apps/landing`, `app.bantukos.id` → `apps/api` + `apps/web`).
- [ ] Verifikasi DNS domain pengirim di Resend (`SPF`, `DKIM`, `DMARC`) dan pastikan email masuk ke Inbox utama.
- [ ] Atur URL webhook resmi di dasbor Mayar ke `https://app.bantukos.id/api/webhooks/mayar` beserta `MAYAR_WEBHOOK_SECRET`.
- [ ] Jalankan `prisma migrate deploy` & `npm run seed:admin`; pastikan env produksi `DEMO_MODE=false`, `PAYMENT_PROVIDER=MAYAR`, `EMAIL_PROVIDER=RESEND`, `ENABLE_BONUS_GUIDES=false`.
- [ ] Jalankan uji transaksi uang nyata E2E: daftar baru di `bantukos.id` → QRIS Mayar → `/terima-kasih` auto-update → email Resend → `/aktivasi` → Meta Pixel & CAPI; perpanjang paket dari `/akun`; pasang PWA di Android & iOS; tagih WA + catat lunas + Kuitansi PDF + `/kuitansi/...` + Batalkan Catatan; Lupa PIN & Admin Reset PIN.
- [ ] Perbarui status sprint ini dan simpan laporan bukti rilis di `docs/bukti/`.

---

## 6. Keputusan Terkunci untuk Eksekusi M7 & M8

- [x] **Database lokal & produksi:** Pindah penuh ke **PostgreSQL** dengan `docker-compose.dev.yml` lokal dan `prisma/migrations/` agar skema serta query 100% identik antara lokal dan produksi.
- [x] **Format kode kuitansi publik anti-enumerasi:** Nomor kuitansi memakai sufiks acak singkat (contoh: `BK-2026-001-8K4P`) dengan counter atomik per `(kosId, year)` agar mudah dibaca di PDF sekaligus mencegah enumerasi publik.
- [x] **Ruang lingkup UX Lapangan (M8.4):** Fokus pada **ekspor rekap Buku Kas Kos bulanan (PDF/CSV)** dan **banner status offline PWA**; fitur catat tunggakan bulan lalu dan hapus kamar kosong dikeluarkan dari rencana rilis.
- [x] **Pembayaran Mayar nyata:** Kedua jalur (**Daftar Baru via `LandingPage`** dan **Perpanjangan Paket via PWA `/akun`**) disatukan memakai API & webhook Mayar nyata (mendukung Sandbox `api.mayar.io` & Live `api.mayar.id`), tanpa *silent fallback* ke simulasi di produksi.
