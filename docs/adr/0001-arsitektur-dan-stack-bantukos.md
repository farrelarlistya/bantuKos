# ADR-0001: Arsitektur 3 Lapis, Database, Kuitansi PDF, & Keselarasan dengan LandingPage

- **Status:** Disetujui (Tahap D1)
- **Tanggal:** 2026-12-07
- **Pemutus:** Pemilik Proyek (melalui sesi Drilling D1)

---

## Konteks

PWA BantuKos perlu dibangun cepat, rapi, mudah didemokan di komputer lokal maupun HP, kuat secara integritas keuangan (anti bayar ganda dan buku kas permanen), praktis mengirim file PDF kuitansi ke WhatsApp penghuni, serta siap dihubungkan dengan proyek `../LandingPage` yang sudah menangani pembelian paket via Mayar dan skema masuk Nomor WA + PIN 6 angka.

---

## Keputusan

### 1. Monorepo TypeScript 3 Lapisan
Struktur repositori dibagi menjadi tiga paket dengan batas tanggung jawab tegas:
- `packages/shared`: Tipe data, skema validasi Zod, rumus status jatuh tempo, kalkulasi kas, normalisasi nomor WA, generator pesan WA, dan unit test Vitest.
- `apps/api`: Server backend Fastify (TypeScript), Prisma ORM, generator PDF, `ClockService`, proteksi peran, dan Adapter layanan pihak ketiga.
- `apps/web`: Aplikasi PWA React 19 + Vite + `vite-plugin-pwa` + Tailwind CSS v4.

**Alasan:** Sesuai standar alur kerja 3 lapis di `AGENTS.md`, sangat cepat untuk iterasi lokal, dan API backend yang terpisah memudahkan integrasi webhook atau sinkronisasi akun dari `../LandingPage` di kemudian hari.

### 2. SQLite Lokal dengan Prisma ORM (Siap Pindah PostgreSQL)
Pengembangan dan demo lokal menggunakan SQLite melalui Prisma ORM. Skema menghindari fitur khusus SQLite yang menyulitkan migrasi ke PostgreSQL, serta menyimpan seluruh nilai uang sebagai `Int` (Integer Rupiah).

**Alasan:** Tidak memerlukan server database tambahan atau Docker aktif terus-menerus saat demo, reset demo selesai dalam hitungan detik, dan perpindahan ke PostgreSQL untuk produksi cukup mengganti datasource Prisma dan menjalankan migrasi ulang.

### 3. Pembuatan Kuitansi PDF di Server (`PDFKit`) + Berbagi via Web Share API
File PDF kuitansi dihasilkan langsung oleh `apps/api` memakai `PDFKit` (ukuran A5, < 100 KB). Di sisi frontend HP, tombol "Kirim Kuitansi PDF" mengambil file PDF lalu memanggil `navigator.share({ files: [pdfFile] })` agar pemilik langsung memilih kontak WhatsApp penghuni. Pada browser atau laptop yang tidak mendukung berbagi file, tombol otomatis menyediakan unduh PDF plus tombol buka WhatsApp dengan tautan kuitansi publik `/kuitansi/:kode`.

**Alasan:** Isi PDF identik antara pemilik dan halaman publik penghuni, ukuran file sangat ringan untuk jaringan HP, teks tetap tajam, dan tidak membebani server dengan mesin browser Chromium seperti Playwright.

### 4. Buku Kas Permanen (*Append-Only Ledger*) & `ClockService`
- Catatan pembayaran dan buku kas tidak memiliki aksi hapus atau ubah nominal. Salah catat ditangani dengan menambah entri pembalik yang merujuk entri asal, serta mengubah status kuitansi menjadi `VOIDED`.
- Semua perhitungan tanggal (jatuh tempo H-3, periode tagihan, dan masa aktif paket) membaca waktu dari `ClockService` yang mendukung pergeseran hari (`offsetDays`) untuk pengujian dan demo `/dev`.

**Alasan:** Menjamin rekam jejak kas jujur, mencegah kuitansi yang sudah beredar berbeda dengan data server, dan memastikan uji jatuh tempo serta paket habis bisa dibuktikan kapan saja tanpa menunggu waktu nyata.

### 5. Keselarasan Skema Akun, Aktivasi Pasca-Bayar, & Paket dengan `../LandingPage`
- **Alur *Paid-Only Onboarding*:** Pendaftaran dan pembayaran paket hanya dilakukan di `../LandingPage` (Nama, Nomor WA, Email, pilihan paket). PWA tidak menyediakan pendaftaran mandiri gratis. Setelah pembayaran terkonfirmasi lunas, akun dibuat otomatis (dengan `pinHash`/`pinSalt` bernilai `null` bila pelanggan belum membuat PIN di halaman Terima Kasih) dan email konfirmasi mengirim tombol tautan sekali klik (*magic link* aktivasi) menuju `/aktivasi` di PWA untuk mengatur PIN 6 angka serta profil kos awal.
- Nomor WhatsApp dinormalisasi ke awalan `62` (hanya digit).
- PIN 6 angka di-hash dengan `crypto.scryptSync(pin, salt, 64)` memakai salt acak 16 byte.
- Kode paket langganan memakai `monthly` (30 hari, Rp35.000), `semiannual` (180 hari, Rp165.000), dan `annual` (365 hari, Rp299.000 normal / Rp249.000 promo).
- Layanan eksternal (Mayar & Resend Email) dibungkus melalui antarmuka Adapter yang berjalan dalam mode `SIMULATION` saat lokal, termasuk simulasi konfirmasi bayar lunas dari `LandingPage` untuk menguji alur aktivasi lokal di PWA.

**Alasan:** Memastikan akun yang mendaftar melalui `../LandingPage` dapat langsung disatukan ke database PWA BantuKos tanpa konversi ulang PIN atau format nomor.

---

## Konsekuensi

- **Positif:** Kecepatan pengembangan tinggi, pengujian deterministik, bukti kuitansi PDF ringan dan konsisten, serta jalur integrasi ke `LandingPage` dan PostgreSQL sudah terbuka bersih sejak hari pertama.
- **Perlu diperhatikan:** Pada `apps/web` dan `apps/api` yang berjalan di dua port saat lokal, Vite proxy perlu diarahkan ke `apps/api` agar cookie sesi dan permintaan PDF berjalan satu origin tanpa hambatan CORS. Saat naik ke PostgreSQL produksi, perlu menambahkan partial unique index untuk `(roomId, billingPeriod) WHERE status = 'PAID'` sebagai pengaman lapisan database melengkapi transaksi aplikasi.
