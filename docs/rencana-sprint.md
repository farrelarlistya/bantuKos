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
