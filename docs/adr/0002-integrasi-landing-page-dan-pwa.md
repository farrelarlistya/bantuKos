# ADR-0002: Integrasi LandingPage ke Monorepo (`apps/landing`) & Penyatuan Backend `apps/api`

- **Status:** Disetujui (Tahap Integrasi)
- **Tanggal:** 2026-12-10
- **Pemutus:** Pemilik Proyek

---

## Konteks

Seluruh milestone M1–M5 PWA BantuKos (`packages/shared`, `apps/api`, `apps/web`) telah selesai dikerjakan dan diverifikasi. Sementara itu, proyek saudara `../LandingPage` (Next.js 15) masih berjalan terpisah memakai penyimpanan lokal `.data/store.json`, implementasi Mayar/Resend terpisah, serta halaman `/masuk` yang masih berupa stub.

Kondisi terpisah tersebut menyulitkan pemeliharaan dua repositori dan berisiko membuat data pesanan, kuota promo, serta akun pengguna tidak sinkron saat aplikasi memasuki tahap produksi komersial.

---

## Keputusan

### 1. Penggabungan ke Monorepo (`apps/landing`, `@bantukos/landing`)
- Proyek `../LandingPage` disalin bersih ke dalam monorepo ini sebagai `apps/landing` (`@bantukos/landing`). Folder `../LandingPage` tetap dibiarkan utuh sebagai cadangan lokal hingga pemilik menyatakan tidak diperlukan lagi.
- `apps/landing` mengonsumsi `@bantukos/shared` secara langsung sehingga nominal paket, harga promo tahunan (`Rp249.000`), normalisasi WhatsApp `62...`, dan kontrak validasi Zod berasal dari satu sumber kebenaran.
- `apps/landing/next.config.ts` mengaktifkan `transpilePackages: ["@bantukos/shared"]` dan konfigurasi `output: "standalone"` (pada lingkungan non-Windows atau saat `NEXT_STANDALONE=true`) dengan `outputFileTracingRoot` mengarah ke akar monorepo agar siap dijalankan sebagai kontainer mandiri di Railway maupun VPS/Docker.

### 2. Topologi Split-Domain & Target Hosting (H2 — Railway PaaS, Portabel ke VPS)
- **Domain Publik / Penawaran (`bantukos.id`)** → `apps/landing` (Next.js 15 untuk SEO, Meta Pixel/CAPI, checkout, halaman terima kasih, dan unduhan panduan bonus).
- **Domain Aplikasi PWA & API (`app.bantukos.id`)** → `apps/web` + `/api/*` diarahkan ke `apps/api` pada **satu origin** melalui reverse proxy agar cookie sesi `HttpOnly` (`bantukos_session`) bekerja mulus di Safari iOS maupun Chrome Android serta bebas dari skrip pelacakan marketing di Service Worker PWA.
- **Target Hosting Awal:** **Railway PaaS** (paket Free untuk uji coba online awal tanpa domain kustom, lalu paket Hobby USD 5/bulan saat *go-live* untuk domain kustom, server selalu nyala 24 jam, dan Managed PostgreSQL). Seluruh konfigurasi memakai variabel lingkungan standar (`.env`) sehingga tetap 100% portabel ke **VPS + Coolify/Docker** kapan saja tanpa mengubah kode aplikasi.

### 3. `apps/api` sebagai Satu Sumber Kebenaran (*Single Source of Truth*)
- Penyimpanan `.data/store.json` serta rute duplikat di `apps/landing` (`/api/auth/login`, `/api/auth/magic`, `/api/pin`, dan `/api/webhooks/mayar`) dipensiunkan dan dihapus dari `apps/landing`.
- Tabel `SubscriptionOrder` di Prisma diperluas untuk menampung dua tujuan:
  - `NEW_ACCOUNT`: pesanan yang masuk dari `apps/landing` (sebelum `User` dibuat, `userId` boleh `null` saat `PENDING`).
  - `RENEWAL`: perpanjangan paket dari `/akun` di PWA atau penyesuaian oleh Admin.
- Kuota promo gelombang awal (`PROMO_QUOTA_LIMIT`, `PROMO_END_TIMESTAMP`) dihitung langsung dari jumlah `SubscriptionOrder` di database dengan `status = "PAID"` dan `isPromoAnnual = true`.
- Komunikasi server-ke-server antara `apps/landing` dan `apps/api` dilindungi header `X-Internal-Secret` (`INTERNAL_API_SECRET`):
  - `GET /api/public/promo-status` — status kuota promo publik.
  - `POST /api/internal/checkout` — membuat order `PENDING` dan mengambil tautan pembayaran Mayar atau simulasi.
  - `POST /api/internal/orders/:orderCode/simulate-paid` — menandai lunas pada mode simulasi lokal.
  - `GET /api/internal/orders/:orderCode` — mengambil status order, akses bonus, dan tautan aktivasi sekali pakai untuk `/terima-kasih` dan verifikasi unduhan bonus.
- Integrasi API Mayar dan webhook resmi dipusatkan pada `apps/api/src/services/paymentGatewayAdapter.ts` dan `POST /api/webhooks/mayar`.

### 4. Onboarding Tanpa Gesekan (*Frictionless*) & Kasus Pemilik Lama
- Halaman `/masuk` di `apps/landing` langsung melakukan *redirect* ke `${NEXT_PUBLIC_APP_URL}/masuk` agar pengguna selalu masuk lewat PWA resmi.
- Halaman `/terima-kasih?order=BK-...` menampilkan ringkasan lunas, 3 panduan bonus (untuk Paket 6 Bulan & 1 Tahun), dan **satu tombol utama** menuju `${NEXT_PUBLIC_APP_URL}/aktivasi?token=...` sehingga pemilik kos baru langsung mengatur PIN 6 angka + profil kos awal dan otomatis masuk ke Beranda tanpa login dua kali.
- **Kasus pemilik lama membeli ulang lewat LandingPage:** saat webhook/simulasi lunas menemukan pengguna yang sudah terdaftar (berdasarkan nomor WhatsApp ter-normalisasi atau email), sistem memperpanjang `activeUntil` dengan `calculateExtendedActiveUntil` dan `resolveEffectivePlan` secara atomik dan idempoten (tidak pernah gagal `409`), lalu tetap menerbitkan `MagicToken` agar pengguna bisa langsung masuk ke PWA.

---

## Konsekuensi

- **Positif:** Satu repositori dan satu perintah `npm run dev` menjalankan LandingPage, API, dan PWA sekaligus; integritas transaksi & kuota promo terjaga di Prisma DB; alur pembayaran dan webhook Mayar hanya dirawat di satu titik (`apps/api`).
- **Perlu diperhatikan:** Pada deployment produksi Railway, pastikan `INTERNAL_API_SECRET` di service `@bantukos/landing` dan `@bantukos/api` bernilai sama dan acak panjang, `DEMO_MODE=false`, `PAYMENT_PROVIDER=MAYAR`, `EMAIL_PROVIDER=RESEND`, serta URL webhook di dasbor Mayar diarahkan ke `https://app.bantukos.id/api/webhooks/mayar`.
