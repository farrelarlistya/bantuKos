# BantuKos PWA

Aplikasi web HP (PWA) untuk membantu pemilik kos kecil sampai menengah memantau tanggal jatuh tempo kamar, mengirim tagihan sopan 1 klik lewat WhatsApp pribadi, menerbitkan kuitansi PDF resmi atas nama kos, dan mencatat buku kas kos yang terpisah dari uang pribadi.

## Status Proyek

- **D1 — Perencanaan & Desain:** Selesai
- **M1 — Pondasi + 6 Komponen Dasar + Halaman Utama Beranda + Seed Bersih:** Selesai
- **M2 — Akun Semua Peran & Data Master:** Berikutnya

## Struktur Monorepo

- `packages/shared` — Skema validasi Zod, normalisasi WhatsApp `62...`, rumus jatuh tempo H-3, format Rupiah bulat, kalkulator buku kas permanen, dan unit test Vitest.
- `apps/api` — Backend Fastify + Prisma ORM (SQLite lokal siap pindah PostgreSQL) + `ClockService` + skrip seed bersih 12 kamar Kos Melati Jaya (`0` transaksi).
- `apps/web` — Aplikasi PWA React 19 + Vite + `vite-plugin-pwa` + Tailwind CSS v4 (`@theme` token desain) + 6 komponen dasar (`Modal`/`ConfirmDialog`/`PromptDialog`, `Toast`, `Skeleton`, `EmptyState`, `Field`, `AppShell`) + halaman utama Beranda Pemilik.

## Cara Menjalankan di Lokal

Pastikan **Node.js 20+** dan **npm 10+** sudah terpasang.

```bash
# 1. Pasang seluruh dependensi monorepo
npm install

# 2. Siapkan database SQLite dan isi 12 kamar Kos Melati Jaya (0 transaksi)
npm run db:push
npm run demo:reset

# 3. Jalankan backend (port 3001) dan frontend PWA (port 5173) bersamaan
npm run dev
```

Buka **`http://localhost:5173`** di browser komputer atau HP (pada jaringan lokal yang sama).

### Perintah Verifikasi

```bash
npm run typecheck   # Cek tipe seluruh paket (shared, api, web)
npm run test        # Jalankan unit test Vitest pada packages/shared
npm run build       # Bangun produksi shared, api, dan bundle PWA web
npm run demo:reset  # Reset cepat ke 12 kamar Kos Melati Jaya & 0 transaksi (< 1 detik)
```

### Akun Seed Demo (`DEMO_MODE=true`)

| Peran | Nama | Nomor WhatsApp | Email | PIN Demo |
| :--- | :--- | :--- | :--- | :--- |
| Pemilik Kos | Ibu Ratna | `081234567890` | `ratna@kosmelati.demo` | `123456` |
| Admin BantuKos | Admin BantuKos | `081100009999` | `admin@bantukos.demo` | `123456` |

## Dokumen Utama

- [Rencana Sprint](docs/rencana-sprint.md)
- [PRD BantuKos (10 Bagian)](docs/prd/prd.md)
- [Panduan Desain & Token Visual](docs/desain/design.md)
- [Catatan Keputusan Arsitektur (ADR)](docs/adr/0001-arsitektur-dan-stack-bantukos.md)
- [Kredit Aset Visual](docs/desain/gambar/CREDITS.md)
