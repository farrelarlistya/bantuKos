# Laporan Verifikasi Akhir M5 — BantuKos PWA

Tanggal verifikasi: **2026-12-08**  
Cakupan tahap: **M5 — Uji Lintas Perangkat & Siap Pamer** (`FR-15`, `NFR-03`, `NFR-04`, `NFR-05`, serta verifikasi regresi M1–M4).

---

## 1. Ringkasan Hasil Pengujian Otomatis

| Rangkaian Uji | Perintah | Hasil | Catatan Kunci |
| :--- | :--- | :--- | :--- |
| Typecheck 3 paket (`shared`, `api`, `web`) | `npm run typecheck` | **LULUS** | Nol error tipe TypeScript di seluruh monorepo. |
| Build produksi & bundle PWA | `npm run build` | **LULUS** | Terbentuk `manifest.webmanifest`, `sw.js`, `workbox-*.js`, dan precache 19 berkas. |
| Unit test domain (`packages/shared`) | `npm run test` | **LULUS (20/20)** | Normalisasi WA `62...`, rumus jatuh tempo H-3, format Rupiah, kas permanen, paket langganan. |
| Verifikasi integrasi M2 | `npm --workspace=@bantukos/api run verify:m2` | **LULUS** | Aktivasi pasca-bayar, WA+PIN `scrypt`, pemulihan email, proteksi peran, CRUD kos/kamar, arsip pindah keluar. |
| Verifikasi integrasi M3 | `npm --workspace=@bantukos/api run verify:m3` | **LULUS** | Catat bayar anti-dobel konkurensi, kuitansi PDF, halaman publik, buku kas bulanan. |
| Verifikasi integrasi M4 | `npm --workspace=@bantukos/api run verify:m4` | **LULUS** | Pembatalan koreksi append-only, mode baca-saja 403, perpanjangan simulasi, Panel Admin, geser tanggal `/dev`. |
| Verifikasi menyeluruh M5 | `npm --workspace=@bantukos/api run verify:m5` | **LULUS** | Bundle PWA standalone, audit bebas dialog bawaan & bahasa sehari-hari, skenario demo 9 langkah PRD Bagian 10. |

### Metrik Kinerja Terukur (`NFR-05`, `NFR-07`)
- **Ukuran kuitansi PDF resmi:** `2,9 KB` (batas maksimal `< 100 KB`).
- **Waktu pembuatan kuitansi PDF:** `23 ms` (batas maksimal `< 1.000 ms`).
- **Waktu reset demo bersih ke 12 kamar & 0 transaksi:** `95 ms` (batas maksimal `< 5.000 ms`).

---

## 2. Verifikasi PWA Standalone Layar Penuh (Tanpa Bilah Browser)

| Aspek PWA | Status | Bukti Teknis |
| :--- | :--- | :--- |
| `display: "standalone"` & `display_override` | **LULUS** | Terverifikasi di `dist/manifest.webmanifest` (`start_url: "/"`, `scope: "/"`, `orientation: "portrait"`, `theme_color: "#f2efe9"`). |
| Meta iOS & Android layar penuh | **LULUS** | `apple-mobile-web-app-capable="yes"`, `mobile-web-app-capable="yes"`, `apple-mobile-web-app-status-bar-style="default"`, `viewport-fit=cover`, `apple-touch-icon` (`180×180`). |
| Ikon aplikasi bersih bebas artefak | **LULUS** | `icon-192.png` (`192×192`), `icon-512.png` (`512×512`), `icon-maskable-512.png` (`512×512`, safe-zone 66%), `apple-touch-icon.png` (`180×180`). |
| Service Worker aktif & aman untuk PDF | **LULUS** | `sw.js` aktif via `registerSW({ immediate: true })` dengan `navigateFallbackDenylist: [/^\/api\//]` agar unduhan `/api/.../pdf` tidak dicegat SPA. |
| Safe-area notch & bilah gestur | **LULUS** | CSS `env(safe-area-inset-top)` & `env(safe-area-inset-bottom)` diterapkan pada Header, Main, Floating Pill BottomNav, dan Toast, ditambah `overscroll-behavior-y: none` di `@media (display-mode: standalone)`. |
| Panduan & pasang 1 klik di dalam aplikasi | **LULUS** | Baris **Pasang di Layar Utama HP** di `/akun` menangkap `beforeinstallprompt` (1 klik) serta menyediakan modal panduan ringkas untuk Android Chrome & iOS Safari. |
| Akses lintas perangkat LAN & HTTPS | **LULUS** | Skrip `npm run mobile` (Wi-Fi LAN) dan `npm run mobile:https` (Cloudflare Quick Tunnel satu origin agar Android/iOS memasang PWA layar penuh tanpa bilah alamat). |

---

## 3. Audit Aksesibilitas (`NFR-03`) & Bahasa Manusia (`NFR-04`)

- **Nol dialog bawaan browser:** Audit seluruh berkas `apps/web/src` memastikan `0` penggunaan `window.alert`, `window.confirm`, dan `window.prompt`.
- **Area sentuh minimal 44×44 px:** Seluruh kontrol interaktif (termasuk tombol tutup `Toast`, navigasi bulan `/kas`, dan tombol hapus pencarian di `/kamar` & `/admin`) ditingkatkan minimal `44×44 px` (`h-11 w-11` / `min-h-11`).
- **Keamanan scroll dialog di layar kecil:** `Modal` diberi batas `max-h-[90dvh] overflow-y-auto` agar tidak terpotong pada layar HP kecil.
- **Kamus bahasa sehari-hari:** Seluruh label layar dan pesan kesalahan API bebas dari istilah teknis terlarang (*Invoice*, *Ledger*, *Void*, *Unauthorized*, *Session expired*, *SQL error*, *Webhook*, *Payload*).
- **Verifikasi browser langsung (`http://localhost:4173`):** `0` console error, `0` request gagal setelah login, dan `0` horizontal overflow pada viewport mobile `375×812` maupun desktop `1280×800`.

---

## 4. Bukti Tangkapan Layar Uji Browser Nyata

| Layar | Viewport | Berkas Bukti |
| :--- | :--- | :--- |
| Beranda Pemilik (0 transaksi, 3 Jatuh Tempo, 3 Segera) | Mobile `375×812` | [01-mobile-beranda.png](01-mobile-beranda.png) |
| Halaman Kuitansi Publik (`/kuitansi/BK-2026-001`) | Mobile `375×812` | [02-mobile-kuitansi-publik.png](02-mobile-kuitansi-publik.png) |
| Buku Kas Kos (`/kas`, Sewa Masuk Rp1.150.000) | Mobile `375×812` | [03-mobile-buku-kas.png](03-mobile-buku-kas.png) |
| Modal Panduan Pasang Aplikasi di Layar Utama (`/akun`) | Mobile `375×812` | [04-mobile-pasang-pwa.png](04-mobile-pasang-pwa.png) |
| Beranda Pemilik Desktop (Sidebar + Bento + Daftar Prioritas) | Desktop `1280×800` | [05-desktop-beranda.png](05-desktop-beranda.png) |
| Konfirmasi Reset Demo Bersih (`/dev`) | Desktop `1280×800` | [06-dev-reset-demo.png](06-dev-reset-demo.png) |
