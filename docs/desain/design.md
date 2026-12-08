# Panduan Desain & Sistem Token — BantuKos PWA

Dokumen ini menjadi sumber kebenaran tunggal untuk warna, tipografi, geometri antarmuka, aset merek, ukuran sentuh, komponen dasar, tata letak layar inti, dan format Kuitansi PDF BantuKos. Dilarang menulis nilai warna hex atau angka ukuran lepas di halaman tanpa memakai token di bawah ini.

---

## 1. Arah Visual, Referensi One UI 8, & Aset Merek

- **Karakter visual:** Paduan **ergonomi Samsung One UI 8** (Viewing Area lega di bagian atas untuk jangkauan jempol, kontainer squircle super-rounded `24–28px`, daftar berkelompok dengan *inset divider*, tombol kapsul `pill`, serta **Floating Pill Bottom Navigation Bar**) dengan **palet hangat buku kas** milik BantuKos (`../LandingPage`).
- **Keputusan iterasi desain M1 (2026-12-08):**
  1. Latar halaman memakai batu hangat `#f2efe9` agar kontainer putih `#ffffff` mengambang lembut dengan bayangan halus tanpa kotak bergaris kaku.
  2. Trio font lama (`Instrument Sans`, `DM Sans`, `IBM Plex Mono`) resmi diganti ke pasangan **`Outfit`** (Display & Angka) + **`Plus Jakarta Sans`** (UI & Teks) untuk menghapus kesan *coding font* pada nominal sewa sekaligus menyatu dengan nuansa *One UI Sans*.
  3. Seluruh identitas merek menggunakan aset logo resmi pada `apps/web/public/brand/`:
     - **Wordmark teks (`bantuKos`):** `apps/web/public/brand/bantukos-wordmark.png` (ditampilkan langsung di sidebar Desktop dan baris utilitas Mobile tanpa logo bulat duplikat di sebelahnya).
     - **Ikon merek (`bK`):** `apps/web/public/brand/bantukos-mark.png` (dipakai khusus sebagai favicon browser dan sumber ikon PWA `icon-192.png` / `icon-512.png`).

---

## 2. Sistem Design Token (`@theme` Tailwind CSS v4)

Semua token berikut didefinisikan sekali pada berkas CSS tema utama `apps/web/src/styles/theme.css`:

```css
@theme {
  /* Latar & Permukaan (One UI 8 Warm Stone Canvas + Squircle Sheets) */
  --color-bg-page: #f2efe9;
  --color-bg-surface: #eae5dc;
  --color-bg-card: #ffffff;
  --color-bg-dark: #141210;
  --color-bg-dark-elevated: #231f1b;

  /* Teks */
  --color-ink-primary: #181614;
  --color-ink-secondary: #5a544c;
  --color-ink-on-dark: #faf9f6;

  /* Aksen & Status */
  --color-brand-forest: #1e4d3b;
  --color-brand-forest-hover: #173d2f;
  --color-brand-forest-soft: #eaf3ef;
  --color-brand-forest-border: #bbd7cc;

  --color-status-warning: #7c5624;
  --color-status-warning-bg: #f7f1e6;
  --color-status-warning-border: #dfd2bc;

  --color-status-danger: #9a3d20;
  --color-status-danger-bg: #fdf1ed;
  --color-status-danger-border: #efc7ba;

  --color-accent-bronze: #9a7648;
  --color-accent-champagne: #dec08f;

  /* Garis & Inset Divider */
  --color-border-ledger: #ede9e1;
  --color-border-strong: #d8d1c5;

  /* Tipografi v3 (One UI 8 — Outfit + Plus Jakarta Sans) */
  --font-display: "Outfit", -apple-system, BlinkMacSystemFont, sans-serif;
  --font-body: "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  --font-num: "Outfit", -apple-system, BlinkMacSystemFont, sans-serif;

  /* Radius One UI 8 */
  --radius-sm: 0.75rem;
  --radius-md: 1.25rem;
  --radius-tile: 1.5rem;
  --radius-card: 1.625rem;
  --radius-hero: 1.75rem;
  --radius-pill: 9999px;

  /* Bayangan Berlapis Lembut One UI 8 */
  --shadow-card: 0 2px 6px rgba(20, 18, 16, 0.03), 0 8px 20px -10px rgba(20, 18, 16, 0.08);
  --shadow-hero: 0 10px 28px -8px rgba(20, 18, 16, 0.24);
  --shadow-floating-nav: 0 10px 28px -4px rgba(20, 18, 16, 0.16), 0 2px 6px rgba(20, 18, 16, 0.06);
  --shadow-modal: 0 12px 32px rgba(20, 18, 16, 0.16), 0 28px 56px -18px rgba(20, 18, 16, 0.24);
}
```

### Catatan Kontras, Keterbacaan (WCAG AA), & Aksen Glassmorphism
- `--color-ink-secondary` (`#5a544c`) di atas `#f2efe9` dan `#ffffff` aman melampaui rasio `4,5:1`.
- `--color-status-warning` (`#7c5624`) dan `--color-status-danger` (`#9a3d20`) terbaca tajam pada latar lembutnya untuk mata usia 45+.
- Teks terang di atas kartu gelap (`#141210`) diberi kompensasi tracking `+0.01em`–`+0.015em` dan bobot minimal `Medium`/`SemiBold`.
- Seluruh angka Rupiah memakai `.font-num` (`Outfit` dengan `font-variant-numeric: tabular-nums`) agar kolom nominal sejajar vertikal tanpa huruf nol bergaris.
- **Aksen Glassmorphism One UI 8 (Frosted Warm Porcelain & Smoked Obsidian):** Latar kanvas `body` memakai gradasi atmosfer hangat halus (champagne, hijau hutan lembut, dan terakota tipis) sehingga permukaan kaca buram benar-benar membiaskan kedalaman warna tanpa mengurangi ketajaman baca. Token kaca terpusat di `theme.css`: `.glass-card` (kartu squircle utama & ubin ringkasan), `.glass-nav` (Floating Pill BottomNav), `.glass-sheet` (Modal/ConfirmDialog), `.glass-toast` (Toast gelap), `.glass-pill` (kapsul pencarian, filter, tanggal, kembali, tab aktif sidebar), serta `.glass-on-dark` / `.glass-on-dark-danger` (kapsul & tombol di atas `.bg-hero-ledger`). Kolom input formulir tetap memakai latar bersih solid agar isian teks terbaca tajam.

---

## 3. Skala Tipografi & Ukuran Sentuh

| Peran Tipografi | Font & Ukuran | Bobot & Tracking | Aturan |
| :--- | :--- | :--- | :--- |
| Viewing Title (`Kos Melati Jaya`) | `Outfit`, `34px` (mobile) / `32px` (desktop) | `Bold`, `-0.025em` | Berdiri sendiri tanpa eyebrow dekoratif; terpusat di Viewing Area mobile. |
| Hero Metric (`Rp0`) | `Outfit`, `42px` | `Bold`, `-0.025em` | Warna champagne `#dec08f` di atas kartu kas gelap bergradasi halus. |
| Angka Ubin Cepat (`3`) | `Outfit`, `30px` (mobile) / `34px` (desktop) | `Bold`, `-0.025em` | Dipasangkan dengan ikon lingkaran dan total nominal di bawahnya. |
| Nominal Sewa & Kode Kamar | `Outfit`, `16–17px` (sewa) / `13px` (stempel bulat) | `SemiBold` / `Bold`, `tabular-nums` | Format `Rp1.200.000` (tanpa desimal). |
| Nama Penghuni & Teks Utama | `Plus Jakarta Sans`, `16px` | `SemiBold` / `Regular`, `-0.01em` | Standar baca utama; mencegah zoom otomatis di iOS Safari. |
| Label Seksi Grup | `Plus Jakarta Sans`, `13px` | `Bold`, `+0.025em` | Mengambang langsung di atas latar `#f2efe9` sebelum grup kartu putih. |
| Metadata, Kapsul, & Tombol | `Plus Jakarta Sans`, `13–14px` | `Medium` / `SemiBold` | Tombol berbentuk kapsul penuh (`rounded-full`) minimal tinggi `44px`. |
| Area Sentuh Tombol & Tab | Minimal `44px × 44px` | Jarak antar tombol minimal `8px` | Seluruh kontrol utama berada di zona jangkauan jempol. |
| Fokus Keyboard | `outline: 2px solid var(--color-accent-bronze); outline-offset: 2px` | Wajib terlihat jelas | Berlaku di semua tombol, tautan, dan kolom input. |

---

## 4. Aturan UI Ringkas & 6 Komponen Dasar Wajib (M1)

### Prinsip Layar Ringkas (Anti Berisik)
1. Tidak ada teks eyebrow dekoratif di atas judul.
2. Tidak ada paragraf pengantar atau kartu promosi di dalam aplikasi.
3. Rincian sekunder seperti daftar kamar terjadwal/kosong, riwayat arsip penghuni lama, atau daftar catatan batal mulai dalam kondisi tertutup secara bawaan.
4. Dilarang keras menggunakan `window.alert`, `window.confirm`, atau `window.prompt`.
5. Gerakan animasi minimal dan wajib diam saat `prefers-reduced-motion: reduce`.

### 6 Komponen Interaksi Dasar (Dibangun Sebelum Halaman Fitur di M1)
1. **`Modal`, `ConfirmDialog`, & `PromptDialog`:** Dialog squircle (`rounded-[26px]`) dengan tombol kapsul (`rounded-full`), focus trap, tutup lewat Escape, dan fokus kembali ke pemicu.
2. **`Toast`:** Notifikasi kapsul gelap (`rounded-full`, `aria-live="polite"`) yang menutup otomatis setelah 4 detik dan bisa ditutup manual.
3. **`Skeleton`:** Kerangka muat berbentuk Viewing Area, Hero Widget, ubin squircle, dan grup daftar yang menyamai struktur konten asli. Dilarang memakai teks polos `"Loading..."`.
4. **`EmptyState`:** Kartu squircle bersih berisi ikon lingkaran, kalimat singkat 1 baris, dan satu tombol kapsul aksi nyata.
5. **`Field`:** Pembungkus input formulir berisi label jelas, input minimal tinggi `44px`, petunjuk singkat bila perlu, dan pesan kesalahan tepat di bawah kolom terkait.
6. **`AppShell` (`Header` + `Floating Pill BottomNav` / `Seamless Rail`):**
   - Mobile (`< 768px`): Baris utilitas atas minimal (wordmark `bantukos-wordmark.png` + kapsul tanggal) + **Floating Pill Bottom Navigation Bar** melayang berisi 4 tab: **Beranda**, **Kamar**, **Kas**, **Akun** (tab aktif berada di dalam pil hijau lembut).
   - Desktop (`>= 768px`): Sidebar kaca buram (`.glass-sidebar`) dengan garis pembatas halus ke konten utama, memakai wordmark `bantukos-wordmark.png` di atas nama kos, tombol navigasi kapsul penuh (aktif memakai `.glass-pill`), dan widget status demo ringkas.

---

## 5. Struktur Layar Inti

### A. Beranda Pemilik (`/`)
1. **Viewing Area (Mobile) / Header Adaptif (Desktop):** Nama kos (`Kos Melati Jaya`) berukuran besar diikuti 1 baris ringkasan (`6 kamar perlu ditagih`).
2. **Spanduk Paket (kondisional):** Hanya muncul bila paket hampir habis (H-7) atau berakhir, dengan tombol kapsul **Perpanjang Paket**.
3. **Baris Bento Ringkasan One UI 8:**
   - **Hero Widget Kas Bulan Ini:** Kartu gelap bergradasi (`#231f1b → #141210`, `rounded-[28px]`), nominal champagne `Rp0` (`42px`), kapsul progres 10 kamar terisi, serta status lunas & kosong.
   - **2 Ubin Squircle Status:** **Jatuh Tempo** (jumlah kamar + total Rupiah) dan **Segera (H-3)** (jumlah kamar + total Rupiah).
4. **Daftar Prioritas Berkelompok (2 Tingkat Hierarki):**
   - **Grup 1 — `Jatuh Tempo`:** Grup putih `rounded-[26px]` dengan *inset divider*, lencana kode kamar bulat `44px` (`A-01`, `A-02`, `B-01`), nominal sejajar vertikal di Desktop, serta tombol kapsul **Kirim WA** (hijau lembut) dan **Catat Lunas** (hijau solid `#1e4d3b`).
   - **Grup 2 — `Segera Jatuh Tempo (H-3)`:** Grup putih `rounded-[26px]` dengan tombol kapsul lebih tenang (**Kirim WA** netral + **Catat Lunas** *outlined* `#1e4d3b`) agar grup Jatuh Tempo langsung memimpin fokus.
   - Jika semua kamar sudah lunas, tampilkan `EmptyState` ramah ("Semua kamar bulan ini sudah lunas.").
5. **Kartu Sekunder Tertutup (`Kamar lainnya`):** Mulai tertutup secara bawaan (`4 terjadwal · 2 kosong`), dapat dibuka untuk mengintip kamar terjadwal dan kosong.

### B. Daftar Kamar (`/kamar`)
1. Baris pencarian cepat kapsul + tombol **Tambah Kamar**.
2. Filter chip kapsul 1 baris: **Semua**, **Jatuh Tempo**, **Segera**, **Lunas**, **Kosong**.
3. Grup daftar kamar berurutan berdasarkan kode kamar. Ketuk baris untuk masuk ke detail kamar (`/kamar/:id`).

### C. Buku Kas Kos (`/kas`)
1. Pemilih bulan kapsul (`< Desember 2026 >`) + tombol **Catat Pengeluaran**.
2. Kartu ringkasan gelap elegan (`Sewa Masuk`, `Pengeluaran Kos`, `Untung Bersih Kos` champagne `#dec08f` di atas `#141210`).
3. Grup daftar riwayat kas bulan tersebut dengan *inset divider* dan tombol **Batalkan** untuk entri aktif.

### D. Akun & Profil Kos (`/akun`)
1. Ringkasan akun (Nama, Nomor WA) dan status paket (+ tombol **Perpanjang Paket**).
2. Formulir ringkas **Profil Kos** (Nama Kos, Alamat Singkat untuk Kuitansi, Model Listrik).
3. Tombol **Ubah PIN 6 Angka** (`Modal`) dan tombol **Keluar** (`ConfirmDialog`).

### E. Halaman Kuitansi Publik (`/kuitansi/:kode`)
1. Tanpa BottomNav pemilik; kartu kuitansi resmi di tengah layar (`max-w-md`) dengan cap hijau **LUNAS** atau cap merah **DIBATALKAN**.
2. Satu tombol kapsul utama **Unduh Kuitansi PDF** (`48px`).

### F. Gerbang Masuk (`/masuk`) & Aktivasi Pasca-Bayar (`/aktivasi`)
1. Tanpa BottomNav; tata letak kartu squircle terpusat (`max-w-md`) dengan wordmark `bantukos-wordmark.png` di atasnya dan tanpa eyebrow dekoratif.
2. **`/masuk`:** Formulir Nomor WhatsApp + PIN 6 angka (`Field`), tombol kapsul **Masuk**, kontrol sekunder tertutup/ringkas untuk **Lupa PIN** (tautan email sekali klik atau bantuan WA Admin), serta tautan tenang menuju `LandingPage` bagi pengguna yang belum berlangganan (tidak ada tombol daftar mandiri di PWA).
3. **`/aktivasi`:** Halaman tujuan tombol dari email konfirmasi `LandingPage` (`/aktivasi?token=...`). Menampilkan Nomor WA terdaftar, langkah ringkas **Buat PIN 6 Angka** (hanya muncul bila PIN belum diatur), dan formulir singkat **Profil Kos Awal** (Nama Kos, Alamat Singkat, Model Listrik) sebelum langsung masuk ke Beranda. Bila token kedaluwarsa atau sudah dipakai, tampilkan `EmptyState` ramah dengan tombol minta tautan baru atau kembali ke `/masuk`.

---

## 6. Spesifikasi Tata Letak Kuitansi PDF (PDFKit)

- **Ukuran halaman:** A5 vertikal (`420 × 595 pt`) agar sangat nyaman dibaca langsung di layar HP saat dibuka dari WhatsApp tanpa perlu zoom.
- **Batas ukuran berkas:** Di bawah `100 KB` (tanpa gambar raster besar, murni tipografi bersih dan garis tipis).
- **Isi kuitansi:**
  1. **Kepala:** Nama Kos (tebal besar), alamat singkat kos, label `Tanda Terima Pembayaran Sewa`, dan cap kotak **LUNAS** (hijau hutan `#1e4d3b`) atau **DIBATALKAN** (merah bata `#9a3d20`).
  2. **Rincian:** Nomor Kuitansi (`BK-2026-001`), Nama Penghuni, Nomor Kamar, Periode Sewa (`Desember 2026`), Tanggal Catat.
  3. **Kotak Total:** `Total Diterima` dengan nominal `Rp1.150.000` (tebal, sejajar kanan).
  4. **Catatan batal (hanya jika `VOIDED`):** Alasan pembatalan dan tanggal dibatalkan.
  5. **Kaki halaman:** `Dicatat lewat BantuKos` + tautan verifikasi singkat.
