# PRD BantuKos PWA

Dokumen ini menjadi sumber kebenaran tunggal untuk pengembangan, pengujian, dan desain layar PWA **BantuKos**. Semua kebutuhan fungsional (`FR`) dan non-fungsional (`NFR`) yang sudah dikunci tidak boleh dihapus diam-diam. Setiap perubahan wajib dicatat pada `docs/rencana-sprint.md` atau berkas ADR di `docs/adr/`.

---

## 1. Ringkasan Proyek & Batas Lingkup

**Tahap terkait:** D1 (dikunci), M1–M5 (pelaksanaan).

### Masalah yang Diselesaikan
Pemilik kos kecil sampai menengah (4–35 kamar) umumnya masih mencatat sewa di buku tulis atau chat WhatsApp. Cara manual menimbulkan lima masalah berulang:
1. Sering kecolongan telat menagih karena tanggal bayar setiap kamar berbeda.
2. Sungkan dan lelah mengetik pesan tagihan satu per satu ke WhatsApp penghuni.
3. Bukti transfer tenggelam di riwayat chat atau kuitansi kertas hilang.
4. Uang sewa kos tercampur dengan belanja rumah tangga harian sehingga untung bersih tidak terasa.
5. Biaya perawatan seperti servis keran, perbaikan kamar, atau listrik umum sering lupa dicatat.

### Solusi
BantuKos adalah aplikasi web HP (PWA) ringan untuk menata jadwal sewa per kamar, mengirim pesan tagihan sopan 1 klik lewat WhatsApp pribadi pemilik, menerbitkan kuitansi PDF resmi atas nama kos yang praktis dibagikan ke WhatsApp penghuni, dan memisahkan buku kas kos dari keuangan pribadi. Proyek PWA ini berdiri terpisah di folder `BantuKos`, namun menyamakan skema akun Nomor WhatsApp, PIN 6 angka, dan paket langganan dengan proyek `../LandingPage`.

### Batas Lingkup (Sengaja Tidak Dibuat)
Fitur berikut sengaja dikeluarkan dari versi ini agar aplikasi tetap ringkas seperti buku catatan:
- Pencatatan meteran listrik atau air per kWh / meter kubik (khusus kos listrik token mandiri atau listrik masuk harga sewa).
- Payment gateway untuk transfer uang sewa dari penghuni (penghuni tetap transfer manual ke rekening pemilik).
- Bot WhatsApp otomatis berbayar (pesan dan kuitansi dikirim langsung dari WhatsApp pribadi pemilik).
- Akun login khusus penghuni (penghuni cukup menerima kuitansi PDF atau membuka tautan kuitansi publik).
- Pengelolaan banyak lokasi atau cabang kos dalam satu akun (1 akun mengelola 1 nama kos).
- Rincian biaya tambahan rutin per kamar (nominal sewa kamar dicatat sebagai 1 angka utuh).
- Pembayaran bertahap, cicilan, atau pencatatan deposit kamar.

---

## 2. Persona Pengguna Utama & Kamus Bahasa

**Tahap terkait:** M1–M5 (acuan seluruh copy layar dan uji manual).

### Persona Utama
- **Nama:** Ibu Ratna
- **Usia:** 48 tahun
- **Profil:** Pemilik Kos Melati Jaya berisi 12 kamar (listrik token mandiri).
- **Perangkat utama:** HP Android kelas menengah yang selalu dipakai membuka WhatsApp setiap hari.
- **Kebiasaan:** Memeriksa catatan kos di pagi hari sambil minum teh, ingin langsung tahu kamar mana yang jatuh tempo tanpa banyak klik.
- **Ketakutan utama:** Salah menagih kamar yang sudah bayar, merusak catatan karena salah tekan tombol, dan kehilangan seluruh data jika HP rusak atau ganti HP.

### Kamus Bahasa Layar

| Istilah Teknis (Dilarang Muncul) | Bahasa Sehari-hari BantuKos |
| :--- | :--- |
| `Checkout` / `Submit` | `Bayar` / `Simpan` / `Lanjutkan` |
| `Invoice` / `Billing` | `Tagihan Sewa` |
| `Receipt ID` / `Transaction ID` | `Nomor Kuitansi` / `Nomor Catatan` |
| `Ledger` / `Journal Entry` | `Buku Kas Kos` / `Catatan Kas` |
| `Reversal` / `Void` | `Batalkan Catatan` / `Kuitansi Dibatalkan` |
| `Read-only Mode` / `Subscription Expired` | `Masa Paket Berakhir` |
| `Tenant` / `Occupant` | `Penghuni` |
| `Property` / `Unit` | `Kos` / `Kamar` |
| `Webhook` / `Callback` / `Payload` | `Konfirmasi sistem pembayaran` |
| `Session expired` / `Unauthorized` | `Sesi masuk berakhir. Silakan masuk lagi.` |
| `Exception` / `SQL error` / `500` | Jelaskan masalah secara sopan beserta langkah selanjutnya. |

---

## 3. Matriks Peran, Hak Akses, & Akun Demo

**Tahap terkait:** M1 (seed akun), M2 (masuk, aktivasi pasca-bayar, dan proteksi peran), M4 (panel admin), M5 (verifikasi lintas peran).

### Matriks Peran & Hak Akses

| Peran | Ruang Lingkup Akses | Pembatasan Server |
| :--- | :--- | :--- |
| **Tamu / Publik (Penghuni)** | Membuka halaman verifikasi kuitansi publik (`/kuitansi/:kode`) dan mengunduh file PDF kuitansi tersebut. | Tidak boleh melihat data kamar lain, buku kas, atau profil akun pemilik. |
| **Pemilik Kos (`OWNER`)** | Aktivasi akun baru melalui tautan email pasca-pembayaran `LandingPage` (atur PIN 6 angka & profil kos awal) atau masuk harian dengan Nomor WA dan PIN 6 angka, kelola 1 profil kos, kelola kamar dan penghuni, kirim tagihan WA, catat lunas, bagikan/unduh kuitansi PDF, catat pengeluaran kas, buat pembatalan koreksi, lihat laporan kas bulanan, dan ajukan perpanjangan paket. | Hanya boleh mengakses data milik kos sendiri. Saat masa paket habis, semua aksi tulis (tambah, ubah, catat bayar, catat kas) ditolak server dengan pesan ramah kecuali perpanjangan paket. |
| **Admin BantuKos (`ADMIN`)** | Masuk dengan Nomor WA dan PIN 6 angka, melihat daftar akun pemilik kos dan status masa aktif paket, membantu reset PIN 6 angka pemilik kos, serta mengaktifkan atau memperpanjang masa paket akun. | Tidak boleh mengubah atau menghapus catatan kas pribadi milik kos. |

### Akun Seed Demo (`DEMO_MODE=true`)
Saat `DEMO_MODE=true`, PIN demo **`123456`** selalu diterima untuk akun seed berikut dan dapat direset kapan saja lewat `/dev`:

| Peran | Nama | Nomor WhatsApp | Email | PIN Demo | Paket Awal |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Pemilik Kos | Ibu Ratna | `081234567890` (`6281234567890`) | `ratna@kosmelati.demo` | `123456` | `annual` (aktif +180 hari dari tanggal demo) |
| Admin BantuKos | Admin BantuKos | `081100009999` (`6281100009999`) | `admin@bantukos.demo` | `123456` | Akses Admin penuh |

---

## 4. Kebutuhan Fungsional (`FR`)

Setiap kebutuhan di bawah wajib terhubung ke satu tahap milestone dan memiliki bukti pengujian nyata.

| Kode | Kebutuhan Fungsional | Tahap | Pelaku | Cara Membuktikan Berhasil |
| :--- | :--- | :--- | :--- | :--- |
| `FR-01` | **Pondasi PWA, Token Tema, 6 Komponen Dasar, & Seed Bersih:** Aplikasi dapat dipasang sebagai PWA (manifest + ikon + service worker dasar), menerapkan token desain, menyediakan komponen `Modal`, `ConfirmDialog`, `Toast`, `Skeleton`, `EmptyState`, `Field`, dan memuat 12 kamar Kos Melati Jaya dengan 0 transaksi. | M1 | Sistem | Build hijau, unit test kontrak lulus, seed menghasilkan 12 kamar + 0 pembayaran + 0 kas, halaman pondasi tampil tanpa error. |
| `FR-02` | **Aktivasi Akun Pasca-Bayar (`LandingPage`) & Masuk WA + PIN 6 Angka:** Pendaftaran dan pembayaran paket hanya dilakukan di `LandingPage` (Nama, Nomor WA, Email, pilihan paket); tidak ada pendaftaran gratis mandiri di PWA. Setelah pembayaran lunas, sistem otomatis membuat akun aktif dan mengirim email berisi Nomor WA terdaftar serta tombol masuk sekali klik menuju `/aktivasi` di PWA untuk mengatur PIN 6 angka (jika belum diatur) dan profil kos awal. Halaman `/masuk` dipakai untuk masuk harian dengan Nomor WA dan PIN 6 angka (normalisasi `62...` dan hashing `scrypt` seragam `LandingPage`), dilengkapi pemulihan Lupa PIN lewat tautan email (Adapter simulasi), tombol bantuan WA Admin, dan tautan ke `LandingPage` bagi pengguna yang belum berlangganan. Untuk uji mandiri lokal (`DEMO_MODE=true`), tersedia simulasi pembayaran lunas dari `LandingPage` agar seluruh alur aktivasi dapat diuji ujung ke ujung. | M2 | Pemilik, Admin | Test integrasi simulasi bayar lunas `LandingPage` → terbit akun & tautan email aktivasi → buka `/aktivasi` atur PIN & profil kos → keluar → masuk dengan WA + PIN → gagal PIN salah → login tautan pemulihan email simulasi → akun demo PIN `123456` lulus. |
| `FR-03` | **Kelola Profil Kos (1 Kos per Akun):** Pemilik dapat mengubah nama kos, alamat singkat kos, model listrik (Token Mandiri / Masuk Harga Sewa), dan nama pemilik yang tertera di kuitansi. | M2 | Pemilik | Test API update profil kos dan verifikasi perubahan nama kos langsung muncul di Beranda dan kuitansi baru. |
| `FR-04` | **Kelola Kamar & Penghuni Aktif (CRUD):** Pemilik dapat melihat, mencari, menyaring (Semua, Jatuh Tempo, Segera, Lunas, Kosong), menambah, mengubah, dan mengosongkan kamar. Kolom kamar meliputi kode kamar, harga sewa bulat Rupiah, nama penghuni, Nomor WA penghuni, dan tanggal jatuh tempo bulanan (1–28). | M2 | Pemilik | Test API & UI buat kamar baru, ubah harga sewa, validasi nomor WA dan tanggal 1–28, filter status akurat. |
| `FR-05` | **Penghuni Pindah / Keluar dengan Arsip:** Pemilik dapat menandai penghuni pindah keluar dari kamar melalui konfirmasi in-app. Kamar berubah status menjadi Kosong siap diisi penghuni baru, sedangkan riwayat penghuni dan kuitansi lama tetap tersimpan dan bisa dibaca. | M2 | Pemilik | Test integrasi checkout penghuni → kamar menjadi kosong → penghuni baru masuk di kamar sama → kuitansi penghuni lama tetap utuh. |
| `FR-06` | **Perhitungan Status Jatuh Tempo Otomatis (H-3):** Sistem menghitung status kamar pada periode bulan berjalan secara otomatis menggunakan `ClockService`. Status terdiri dari Kosong (netral), Lunas (hijau), Segera Jatuh Tempo mulai H-3 sampai H-1 (kuning), dan Jatuh Tempo hari H atau telat (merah). | M3 | Sistem, Pemilik | Unit test `packages/shared` untuk semua batas tanggal (H-4, H-3, H-1, H0, H+5, sudah lunas, kosong) + uji geser tanggal di `/dev`. |
| `FR-07` | **Kirim Pesan Tagihan Sopan 1 Klik via WhatsApp Pribadi:** Dari kartu kamar jatuh tempo atau segera jatuh tempo, pemilik menekan tombol Kirim WA untuk membuka `https://wa.me/62...` berisi teks tagihan sopan yang otomatis menyertakan nama penghuni, nomor kamar, periode bulan, dan nominal sewa. | M3 | Pemilik | Unit test generator teks & URL `wa.me` + uji klik di UI menghasilkan pesan bahasa sehari-hari yang benar. |
| `FR-08` | **Catat Pembayaran Lunas Anti Bayar Ganda:** Pemilik menandai kamar lunas untuk periode bulan berjalan lewat konfirmasi in-app. Dalam satu transaksi database, sistem menerbitkan nomor kuitansi unik (`BK-YYYY-NNN`), menyimpan catatan pembayaran, dan menambah baris kas masuk ke buku kas kos. | M3 | Pemilik | Skrip `verify-m3.ts` menguji pembayaran normal sukses, serta 2 permintaan catat bayar bersamaan untuk kamar & periode sama hanya meluluskan 1 transaksi. |
| `FR-09` | **Kuitansi PDF Resmi Server-Side & Kirim Praktis ke WA:** Server membuat file PDF kuitansi ringan (< 100 KB) lewat PDFKit berisi nama kos, alamat singkat, nomor kuitansi, cap LUNAS atau DIBATALKAN, nama penghuni, kamar, periode sewa, nominal Rupiah, dan tanggal catat. Di HP, tombol kirim memakai `navigator.share` membawa file PDF langsung ke WA; jika tidak didukung, tersedia unduh PDF plus kirim tautan kuitansi lewat WA. | M3 | Pemilik | Test endpoint `GET /api/receipts/:code/pdf` mengembalikan `application/pdf` valid < 100 KB + uji manual tombol bagikan dan fallback unduh/WA. |
| `FR-10` | **Halaman Kuitansi Publik Tanpa Login:** Penghuni atau siapa pun yang menerima tautan `/kuitansi/:kode` dapat melihat rincian kuitansi resmi, status sah atau dibatalkan, serta mengunduh file PDF yang sama tanpa perlu login. | M3 | Tamu / Penghuni | Test integrasi akses tanpa token login ke `/api/public/receipts/:code` dan `/pdf` berhasil, sementara kode acak mengembalikan pesan ramah 404. |
| `FR-11` | **Buku Kas Kos & Laporan Bulanan:** Pemilik dapat mencatat pengeluaran kas kos (kategori seperti Servis & Perbaikan, Listrik Umum, Kebersihan/Sampah, Lainnya; nominal bulat Rupiah; catatan singkat; tanggal) dan melihat ringkasan bulan dipilih berupa total sewa masuk, total pengeluaran, untung bersih, serta daftar kronologis catatan kas. | M3 | Pemilik | Test unit rumus total kas + test integrasi tambah pengeluaran → untung bersih berkurang akurat sesuai angka bulat Rupiah. |
| `FR-12` | **Pembatalan Salah Catat (Koreksi Append-Only):** Pemilik dapat membatalkan catatan pembayaran lunas atau catatan pengeluaran kas yang keliru dengan mengisi alasan singkat. Sistem tidak menghapus catatan lama, melainkan menambah entri koreksi pembalik di buku kas, menandai kuitansi lama sebagai DIBATALKAN, dan mengembalikan status kamar pada periode itu ke belum lunas. | M4 | Pemilik | Skrip `verify-m4.ts` membuktikan entri lama tetap ada, saldo kas kembali tepat ke angka sebelum salah catat, dan status kuitansi publik berubah jadi DIBATALKAN. |
| `FR-13` | **Masa Aktif Paket, Mode Baca-Saja, & Perpanjangan Simulasi:** Sistem memeriksa `activeUntil` lewat `ClockService`. Jika masa paket habis, muncul spanduk jelas dan seluruh aksi ubah/catat terkunci di server maupun UI sementara data lama tetap bisa dibaca dan PDF lama tetap bisa diunduh. Pemilik bisa memperpanjang paket (1 bulan Rp35.000, 6 bulan Rp165.000, 1 tahun Rp299.000) lewat Adapter simulasi Mayar. | M4 | Pemilik | Test integrasi majukan jam melewati `activeUntil` → aksi catat bayar ditolak `403` ramah → simulasi perpanjang paket → `activeUntil` bertambah dan aksi kembali terbuka. |
| `FR-14` | **Panel Admin BantuKos:** Admin dapat melihat daftar akun pemilik kos, status masa paket, melakukan reset PIN 6 angka untuk pemilik yang lupa PIN, serta mengaktifkan atau memperpanjang masa paket akun secara manual. | M4 | Admin | Test integrasi role `OWNER` ditolak `403` masuk endpoint admin; role `ADMIN` berhasil reset PIN pemilik lalu pemilik bisa masuk memakai PIN baru. |
| `FR-15` | **Panel Kontrol Demo (`/dev`) & Uji Lintas Perangkat:** Saat `DEMO_MODE=true`, halaman `/dev` menyediakan tombol majukan/mundurkan tanggal (`ClockService`), reset tanggal ke hari ini, simulasi masa paket habis, dan reset seluruh data kembali ke 12 kamar bersih dengan 0 transaksi. Tersedia skrip jalankan lintas perangkat di jaringan lokal/tunnel pada M5. | M4 & M5 | Pengembang / Pemilik Demo | Uji panel `/dev` menggeser tanggal membuat kamar berubah kuning/merah, lalu tombol reset mengembalikan 12 kamar + 0 kas + 0 kuitansi. |

---

## 5. Kebutuhan Non-Fungsional (`NFR`)

| Kode | Kategori & Standar Kualitas | Tahap | Cara Membuktikan Berhasil |
| :--- | :--- | :--- | :--- |
| `NFR-01` | **Integritas Keuangan & Anti Dobel:** Seluruh nominal uang disimpan sebagai integer Rupiah tanpa desimal. Buku kas bersifat *append-only* (tanpa hapus/ubah baris lama). Pencatatan lunas periode kamar memakai kunci unik `(roomId, billingPeriod)` untuk mencegah bayar ganda. | M1, M3, M4 | Schema Prisma integer + unique constraint + skrip `verify-m3.ts` & `verify-m4.ts` lulus. |
| `NFR-02` | **Keamanan Autentikasi & Proteksi Peran Server:** PIN 6 angka di-hash menggunakan `crypto.scrypt` dengan salt acak (seragam `LandingPage`). Sesi memakai HTTP-only cookie atau token bertanda tangan aman. Setiap endpoint memeriksa kepemilikan data dan peran di server. | M2, M4 | Test integrasi akses silang antar akun dan akses endpoint admin oleh `OWNER` selalu ditolak `401`/`403`. |
| `NFR-03` | **Aksesibilitas & Kenyamanan HP:** Ukuran teks utama minimal 16 px, area sentuh tombol utama minimal 44×44 px, kontras warna minimal 4,5:1 (WCAG AA), navigasi bisa dipakai dengan keyboard, dan dilarang memakai `window.alert`/`confirm`/`prompt`. | M1–M5 | Audit kode bebas dialog bawaan browser + verifikasi token CSS di `design.md` + uji layar mobile 375 px. |
| `NFR-04` | **Standar UI Ringkas & Bahasa Manusia:** Bebas istilah teknis di layar, setiap pesan gagal menyertakan langkah pemulihan, tidak ada eyebrow atau kalimat pengantar dekoratif, dan rincian sekunder tertutup secara bawaan. | M1–M5 | Pemeriksaan manual seluruh halaman terhadap Kamus Bahasa di Bagian 2 dan `docs/desain/design.md`. |
| `NFR-05` | **Kinerja & Pengalaman PWA:** Setiap halaman memuat kerangka `Skeleton` saat mengambil data dan `EmptyState` saat kosong. Aplikasi punya `manifest.webmanifest`, ikon aplikasi, serta file kuitansi PDF selesai dibuat di bawah 1 detik dengan ukuran di bawah 100 KB. | M1, M3, M5 | Verifikasi ukuran & waktu respon endpoint PDF + pemeriksaan manifest PWA di browser. |
| `NFR-06` | **Sumber Waktu Terkendali (`ClockService`):** Logika domain status jatuh tempo, periode tagihan, dan masa paket tidak membaca `new Date()` langsung sehingga skenario waktu dapat diuji deterministik. | M1, M3, M4 | Audit kode domain + uji geser tanggal lewat `/dev` dan unit test. |
| `NFR-07` | **Kemudahan Reset Demo:** Satu perintah `npm run demo:reset` atau satu klik di `/dev` mengembalikan database ke 12 kamar Kos Melati Jaya dengan 0 kuitansi, 0 pembayaran, dan 0 catatan kas dalam waktu di bawah 5 detik. | M1, M4 | Jalankan reset setelah membuat transaksi dan pastikan jumlah transaksi kembali ke 0. |

---

## 6. Data Master & Spesifikasi Seed

**Tahap terkait:** M1 (skema awal + seed bersih), M2 (CRUD data master).

### Entitas Data Utama

1. **`User` (Akun Pengguna — Selaras `LandingPage`)**
   - `id`, `role` (`OWNER` | `ADMIN`), `name`, `whatsapp` (unik, format `62...`), `email` (unik, lowercase), `pinHash` (nullable sebelum aktivasi PIN pertama kali), `pinSalt` (nullable sebelum aktivasi PIN pertama kali), `plan` (`monthly` | `semiannual` | `annual`), `activeUntil` (DateTime), `createdAt`, `updatedAt`.
2. **`MagicToken` (Tautan Sekali Klik Email — Aktivasi & Pemulihan PIN)**
   - `token` (PK), `userId`, `purpose` (`ACTIVATION` | `RECOVERY`), `expiresAt`, `usedAt`, `createdAt`.
3. **`KosProfile` (1 Kos per Pemilik)**
   - `id`, `ownerId` (unik), `name` (contoh: `Kos Melati Jaya`), `address` (singkat untuk kepala kuitansi), `utilityModel` (`TOKEN_MANDIRI` | `MASUK_SEWA`), `createdAt`, `updatedAt`.
4. **`Room` (Kamar Kos)**
   - `id`, `kosId`, `code` (unik per kos, contoh `A-01`), `floorLabel` (contoh `Lantai 1`), `monthlyRent` (Integer Rupiah), `dueDay` (Integer 1–28, tanggal bayar bulanan), `status` (`OCCUPIED` | `VACANT`), `activeTenantName` (nullable), `activeTenantWhatsapp` (nullable, format `62...`), `moveInDate` (nullable), `createdAt`, `updatedAt`.
5. **`TenantHistory` (Arsip Penghuni Pindah)**
   - `id`, `roomId`, `tenantName`, `tenantWhatsapp`, `monthlyRent`, `moveInDate`, `moveOutDate`, `note`, `createdAt`.
6. **`RentPayment` (Pembayaran Sewa & Kuitansi)**
   - `id`, `kosId`, `roomId`, `receiptCode` (unik, contoh `BK-2026-001`), `billingPeriod` (string `YYYY-MM`), `tenantNameSnapshot`, `tenantWhatsappSnapshot`, `roomCodeSnapshot`, `amount` (Integer Rupiah), `status` (`PAID` | `VOIDED`), `paidAt`, `voidedAt` (nullable), `voidReason` (nullable), `createdByUserId`, `createdAt`.
   - Constraint unik parsial / aturan penguncian: hanya boleh ada maksimal 1 pembayaran berstatus `PAID` untuk pasangan `(roomId, billingPeriod)`.
7. **`CashLedgerEntry` (Buku Kas Kos — Append-Only)**
   - `id`, `kosId`, `type` (`INCOME` | `EXPENSE`), `category` (`SEWA_KAMAR` | `SERVIS_PERBAIKAN` | `LISTRIK_UMUM` | `KEBERSIHAN_SAMPAH` | `LAINNYA` | `KOREKSI_BATAL`), `amount` (Integer Rupiah, selalu positif; arah dihitung dari `type` dan `isReversal`), `direction` (`IN` | `OUT`), `description`, `entryDate`, `relatedPaymentId` (nullable), `reversesEntryId` (nullable, menunjuk entri lama bila koreksi), `createdByUserId`, `createdAt`.
8. **`SubscriptionOrder` (Riwayat Perpanjangan Paket)**
   - `id`, `userId`, `plan`, `amount` (Integer Rupiah), `status` (`PENDING` | `PAID`), `provider` (`SIMULATION` | `MAYAR`), `externalRef` (nullable), `paidAt`, `createdAt`.
9. **`SystemClockState` (Simulasi Jam Demo)**
   - `id` (singleton `1`), `offsetDays` (Integer, default `0`), `updatedAt`.

### Spesifikasi Seed Bersih (`Kos Melati Jaya` — 12 Kamar, 0 Transaksi)
- **Riwayat pembayaran, kuitansi, dan buku kas:** **0 baris** (bersih total agar demo dimulai dari nol).
- **12 kamar terkurasi** pada tanggal acuan demo (misal tanggal 10 bulan berjalan) sehingga semua warna status langsung terlihat jelas di Beranda:
  - 3 kamar **Jatuh Tempo / Telat** (merah): `A-01` (Budi Santoso, tgl 5, Rp1.100.000), `A-02` (Andi Pratama, tgl 8, Rp1.150.000), `B-01` (Sari Rahma, tgl 10, Rp1.100.000).
  - 3 kamar **Segera Jatuh Tempo H-3** (kuning): `A-03` (Dewi Lestari, tgl 11, Rp1.050.000), `B-02` (Rizky Fauzan, tgl 12, Rp1.200.000), `B-03` (Sari Wulandari, tgl 13, Rp1.200.000).
  - 4 kamar **Belum Jatuh Tempo** (aman/terjadwal): `A-04` (Hendra Wijaya, tgl 18, Rp1.050.000), `A-05` (Nadia Putri, tgl 20, Rp1.100.000), `B-04` (Fajar Nugroho, tgl 24, Rp1.200.000), `B-05` (Tania Kusuma, tgl 26, Rp1.250.000).
  - 2 kamar **Kosong** (netral): `A-06` (Rp1.050.000), `B-06` (Rp1.250.000).
- **Aset visual:** Aplikasi ini memakai ikon vektor bersih (`lucide-react`), logo wordmark lokal BantuKos, dan tata letak kuitansi tipografis tanpa foto kamar stok yang tidak cocok. Sumber aset logo dan ikon dicatat di `docs/desain/gambar/CREDITS.md` saat M1.

---

## 7. Alur Kerja Inti & Peta Status

**Tahap terkait:** M3 (alur inti), M4 (pembatalan & paket habis).

### Urutan Proses Utama (Pemilik Kos)
1. Pemilik membuka Beranda → langsung melihat ringkasan jumlah kamar Jatuh Tempo, Segera Jatuh Tempo, Lunas, dan Kas Bulan Ini.
2. Pemilik menekan tombol **Kirim WA** pada kamar merah/kuning → WhatsApp pribadi terbuka dengan pesan tagihan sopan yang sudah terisi otomatis.
3. Setelah penghuni transfer, pemilik menekan **Catat Lunas** → muncul dialog konfirmasi berisi nama penghuni, kamar, periode, dan nominal → pemilik konfirmasi.
4. Sistem mencatat pembayaran, membuat entri kas masuk di Buku Kas Kos, dan menerbitkan Kuitansi PDF resmi.
5. Layar langsung menampilkan kartu sukses dengan tombol **Kirim Kuitansi PDF ke WA** (Web Share API di HP, atau fallback Unduh PDF + Kirim Tautan WA) dan tombol **Lihat Kuitansi**.
6. Penghuni menerima PDF atau membuka tautan publik `/kuitansi/:kode` untuk mengecek keabsahan dan mengunduh PDF kapan saja.
7. Saat ada biaya perawatan (misal servis keran Rp150.000), pemilik buka tab **Kas** → tekan **Catat Pengeluaran** → pilih kategori, isi nominal dan catatan → Untung Bersih bulan ini langsung diperbarui.

### Peta Perpindahan Status Kamar (Pada Bulan Berjalan)

| Status Tampilan | Kondisi Penentu | Warna Token | Aksi Utama |
| :--- | :--- | :--- | :--- |
| **Kosong** | `room.status === "VACANT"` | Netral (`--surface-muted`) | Isi Penghuni |
| **Lunas** | Ada `RentPayment` berstatus `PAID` untuk `(roomId, bulanBerjalan)` | Hijau Hutan (`--accent-forest`) | Kirim / Lihat Kuitansi PDF |
| **Jatuh Tempo** | Terisi, belum lunas, dan `tanggalHariIni >= dueDay` | Merah Bata (`--pain-terracotta`) | Kirim WA, Catat Lunas |
| **Segera Jatuh Tempo** | Terisi, belum lunas, dan `dueDay - tanggalHariIni` bernilai `1..3` | Perunggu Hangat (`--accent-bronze`) | Kirim WA, Catat Lunas |
| **Terjadwal** | Terisi, belum lunas, dan `dueDay - tanggalHariIni > 3` | Netral Tegas (`--ink-secondary`) | Catat Lunas (bila bayar lebih awal) |

### Peta Status Kuitansi
- `PAID` (**LUNAS**) → diubah oleh Pemilik lewat aksi **Batalkan Catatan** (wajib isi alasan) → `VOIDED` (**DIBATALKAN**). Efek: membuat 1 entri kas pembalik (`direction: OUT`, `reversesEntryId` terisi), kamar kembali belum lunas di periode tersebut, dan tampilan PDF serta halaman publik menampilkan cap **DIBATALKAN**.

### Peta Status Langganan Akun
- `ACTIVE` (`now <= activeUntil`) → saat waktu melewati `activeUntil` → `EXPIRED` (**Masa Paket Berakhir / Mode Baca-Saja**).
- `EXPIRED` → pemilik perpanjang via Adapter simulasi atau Admin aktifkan paket → `ACTIVE` (`activeUntil` ditambah 30, 180, atau 365 hari dari tanggal saat itu).

---

## 8. Aturan Mutlak (*Invariants*), Buku Kas & Kasus Khusus

**Tahap terkait:** M3 (aturan penguncian & kas), M4 (koreksi, paket habis, admin).

1. **Anti Bayar Ganda (Idempotensi & Konkurensi):** Satu kamar tidak boleh memiliki lebih dari satu pembayaran `PAID` pada `billingPeriod` yang sama. Analogi: satu lembar kuitansi untuk satu bulan sewa tidak boleh dicetak dobel kalau tombol tertekan dua kali. Server melindungi ini di dalam transaksi database dan pengecekan status aktif.
2. **Buku Kas Permanen (*Append-Only Ledger*):** Baris pada `CashLedgerEntry` tidak pernah diubah angkanya (`UPDATE`) atau dihapus (`DELETE`) oleh fitur aplikasi. Semua koreksi adalah entri baru yang menunjuk `reversesEntryId`. Total untung bersih bulan X dihitung murni dari `SUM(IN) - SUM(OUT)` pada bulan X.
3. **Satu Entri Hanya Boleh Dibatalkan Sekali:** Jika sebuah pembayaran atau pengeluaran sudah punya entri pembalik, permintaan pembatalan kedua wajib ditolak oleh server agar saldo tidak terbalik dua kali.
4. **Penghuni Pindah Tidak Merusak Sejarah:** Nama penghuni, nomor WA, dan kode kamar disalin (*snapshot*) ke `RentPayment` saat pembayaran dicatat. Mengubah nama penghuni atau mengosongkan kamar di masa depan tidak akan mengubah isi kuitansi PDF lama.
5. **Mode Baca-Saja Ditegakkan di Server:** Middleware otorisasi di `apps/api` memeriksa `activeUntil` lewat `ClockService` pada setiap endpoint tulis milik `OWNER`. Tombol di frontend ikut dinonaktifkan dengan pesan jelas, tetapi keamanan sejati tetap di server.
6. **Tanggal Jatuh Tempo Aman di Februari:** `dueDay` dibatasi 1 sampai 28 agar selalu valid di semua bulan termasuk Februari tanpa loncatan tanggal aneh.

---

## 9. Arsitektur & Tech Stack (Terkunci Sebelum M1)

**Tahap terkait:** D1 (dikunci), M1 (implementasi). Perubahan setelah ini wajib dibuatkan ADR baru di `docs/adr/`.

### Struktur Monorepo (3 Lapisan)
- **`packages/shared` (Kontrak & Aturan Murni):** TypeScript, skema validasi **Zod**, normalisasi nomor WA (`62...`), kalkulator status jatuh tempo kamar, rumus ringkasan kas bulanan, generator pesan WA, dan unit test **Vitest**.
- **`apps/api` (Backend & Dapur):** **Fastify** (TypeScript), **Prisma ORM** dengan **SQLite** lokal (dirancang siap pindah ke **PostgreSQL** saat produksi), **PDFKit** untuk membuat file kuitansi PDF ringan di server, `ClockService`, serta lapisan **Adapter** (`PaymentGatewayAdapter` untuk simulasi/Mayar dan `EmailAdapter` untuk simulasi/Resend).
- **`apps/web` (Frontend PWA):** **React 19** + **Vite** + **vite-plugin-pwa** + **Tailwind CSS v4** (`@theme` token), React Router, dan `lucide-react`.

### Strategi Adapter Pihak Ketiga
- **Pembayaran Paket (`PaymentGatewayAdapter`):** Mode `SIMULATION` (default lokal) langsung menyelesaikan perpanjangan paket untuk demo; siap diganti ke `MAYAR` saat kunci API diisi.
- **Email Aktivasi & Pemulihan PIN (`EmailAdapter`):** Mode `SIMULATION` mencatat tautan aktivasi akun pasca-bayar maupun tautan pemulihan Lupa PIN ke log server dan menampilkannya di panel `/dev` agar mudah diuji lokal; siap diganti ke `RESEND` saat produksi.

---

## 10. Peta Halaman, Spesifikasi Layar & Skenario Demo

**Tahap terkait:** M1 (komponen dasar), M2–M4 (halaman fitur), M5 (verifikasi penuh).

### Peta Halaman per Peran

| Peran | Rute | Isi Ringkas & State Wajib |
| :--- | :--- | :--- |
| Publik | `/masuk` | Masuk dengan Nomor WA + PIN 6 angka, tombol Lupa PIN (tautan email / WA Admin), serta tautan ke `LandingPage` bagi pengguna yang belum berlangganan (tanpa pendaftaran gratis di PWA). Validasi `Field`. |
| Publik | `/aktivasi` | Halaman tujuan tombol email pasca-pembayaran `LandingPage` (`/aktivasi?token=...`). Memverifikasi token sekali pakai, menampilkan Nomor WA terdaftar, form buat PIN 6 angka (bila belum diatur), dan form ringkas profil kos awal sebelum langsung masuk ke Beranda. Punya `EmptyState` ramah bila tautan kedaluwarsa atau sudah dipakai. |
| Publik | `/kuitansi/:kode` | Tampilan kuitansi resmi (cap LUNAS atau DIBATALKAN) dan tombol **Unduh PDF**. Punya `Skeleton` dan `EmptyState` bila kode tidak ditemukan. |
| Pemilik | `/` (Beranda) | Header nama kos + spanduk masa paket (hanya muncul bila hampir habis/habis), 3 kartu ringkas (Jatuh Tempo, Lunas, Kas Bulan Ini), daftar cepat kamar perlu ditagih dengan tombol **Kirim WA** & **Catat Lunas**. Punya `Skeleton`, `EmptyState`, `ConfirmDialog`. |
| Pemilik | `/kamar` | Pencarian + filter status, daftar kartu kamar (kode, penghuni, harga, status warna), tombol **Tambah Kamar**. Punya `Skeleton` dan `EmptyState`. |
| Pemilik | `/kamar/:id` | Detail kamar & penghuni, tombol **Kirim WA**, **Catat Lunas**, **Ubah Kamar**, **Penghuni Pindah** (`ConfirmDialog`), dan riwayat kuitansi kamar tersebut (bisa unduh/bagikan PDF atau batalkan salah catat). |
| Pemilik | `/kas` | Pemilih bulan, 3 angka ringkas (Sewa Masuk, Pengeluaran, Untung Bersih), tombol **Catat Pengeluaran**, dan daftar catatan kas dengan tombol **Batalkan** (`ConfirmDialog` + alasan) untuk entri aktif. Punya `Skeleton` dan `EmptyState`. |
| Pemilik | `/akun` | Profil kos (ubah nama/alamat/model listrik), status masa aktif paket & tombol **Perpanjang Paket**, ubah PIN 6 angka, dan tombol **Keluar**. |
| Admin | `/admin` | Daftar akun pemilik kos, pencarian, status aktif/habis, tombol **Reset PIN** (`Modal`) dan **Perpanjang Paket** (`Modal`). Punya `Skeleton` dan `EmptyState`. |
| Demo | `/dev` | Hanya aktif bila `DEMO_MODE=true`. Tombol geser tanggal (+1 hari, +3 hari, +30 hari, reset hari ini), tombol simulasi pembayaran lunas dari `LandingPage` (terbitkan akun + tautan aktivasi email), tombol simulasi paket habis, kotak lihat tautan email aktivasi/pemulihan terakhir, dan tombol **Reset Demo ke 0 Transaksi** (`ConfirmDialog`). |

### Skenario Demo Ujung ke Ujung (Dari Kondisi 0 Transaksi)
1. Buka aplikasi → masuk sebagai **Ibu Ratna** (`081234567890`, PIN `123456`).
2. Di Beranda terlihat **Kos Melati Jaya (12 Kamar)** dengan 3 kamar merah (Jatuh Tempo), 3 kamar kuning (Segera), 4 kamar terjadwal, 2 kamar kosong, dan **Kas Bulan Ini Rp0**.
3. Ketuk **Kirim WA** pada Kamar `A-02 (Andi Pratama)` → verifikasi pesan tagihan sopan siap kirim terbuka.
4. Ketuk **Catat Lunas** pada Kamar `A-02` → konfirmasi → nomor kuitansi `BK-2026-001` terbit, kas masuk naik Rp1.150.000, lalu uji tombol **Kirim Kuitansi PDF** dan buka halaman publik `/kuitansi/BK-2026-001`.
5. Buka tab **Kas** → catat pengeluaran servis keran Rp150.000 → verifikasi Untung Bersih menjadi Rp1.000.000.
6. Uji kasus khusus: batalkan catatan pengeluaran atau pembayaran salah catat → verifikasi entri koreksi muncul, saldo kembali akurat, dan kuitansi batal berubah cap menjadi **DIBATALKAN**.
7. Uji panel `/dev`: majukan tanggal hingga masa paket habis → verifikasi akun masuk mode baca-saja → perpanjang paket lewat simulasi → akses tulis kembali normal.
8. Masuk sebagai **Admin BantuKos** (`081100009999`, PIN `123456`) → reset PIN akun pemilik → verifikasi pemilik bisa masuk dengan PIN baru.
9. Tekan **Reset Demo** di `/dev` → seluruh data kembali bersih ke 12 kamar dan 0 transaksi.
