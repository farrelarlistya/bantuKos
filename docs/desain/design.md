# Panduan Desain & Sistem Token — BantuKos PWA

Dokumen ini menjadi sumber kebenaran tunggal untuk warna, tipografi, ukuran sentuh, komponen dasar, tata letak layar inti, dan format Kuitansi PDF BantuKos. Dilarang menulis nilai warna hex atau angka ukuran lepas di halaman tanpa memakai token di bawah ini.

---

## 1. Referensi Visual & Keputusan Selisih

- **Sumber referensi utama:** Proyek `../LandingPage` pada berkas `src/app/globals.css`, `src/app/layout.tsx`, dan `src/components/VectorMockups.tsx`.
- **Nuansa visual:** Buku kas modern yang hangat, tenang, bersih, dan langsung terbaca sekilas di layar HP.
- **Keputusan penyeragaman:** Pada `../LandingPage`, halaman `/masuk` dan `/terima-kasih` sebelumnya memakai hijau `#15803d`, sementara halaman utama dan kartu contoh memakai hijau hutan `#1e4d3b` dan latar krem `#faf9f6`. Pada PWA BantuKos, seluruh halaman diseragamkan memakai hijau hutan `#1e4d3b` dan palet hangat `#faf9f6` agar identitas merek utuh dari awal sampai akhir.

---

## 2. Sistem Design Token (`@theme` Tailwind CSS v4)

Semua token berikut didefinisikan sekali pada berkas CSS tema utama `apps/web/src/styles/theme.css`:

```css
@theme {
  /* Latar & Permukaan */
  --color-bg-page: #faf9f6;
  --color-bg-surface: #f2efe9;
  --color-bg-card: #ffffff;
  --color-bg-dark: #141210;
  --color-bg-dark-elevated: #1e1b18;

  /* Teks */
  --color-ink-primary: #181614;
  --color-ink-secondary: #5a544c;
  --color-ink-on-dark: #faf9f6;

  /* Aksen & Status */
  --color-brand-forest: #1e4d3b;
  --color-brand-forest-hover: #173d2f;
  --color-brand-forest-soft: #eaf3ef;

  --color-status-warning: #7c5624;
  --color-status-warning-bg: #f7f1e6;
  --color-status-warning-border: #dfd2bc;

  --color-status-danger: #9a3d20;
  --color-status-danger-bg: #fdf1ed;
  --color-status-danger-border: #efc7ba;

  --color-accent-bronze: #9a7648;
  --color-accent-champagne: #dec08f;

  /* Garis & Batas */
  --color-border-ledger: #e3dfd6;
  --color-border-strong: #cfc8bc;

  /* Tipografi */
  --font-display: "Instrument Sans", -apple-system, BlinkMacSystemFont, sans-serif;
  --font-body: "DM Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  --font-mono: "IBM Plex Mono", ui-monospace, SFMono-Regular, monospace;

  /* Radius */
  --radius-sm: 0.5rem;
  --radius-md: 0.75rem;
  --radius-lg: 1rem;

  /* Bayangan */
  --shadow-card: 0 1px 2px rgba(20, 18, 16, 0.04), 0 8px 24px -12px rgba(20, 18, 16, 0.07);
  --shadow-modal: 0 8px 24px rgba(20, 18, 16, 0.14), 0 24px 48px -18px rgba(20, 18, 16, 0.22);
}
```

### Catatan Kontras & Keterbacaan (WCAG AA)
- `--color-ink-secondary` digelapkan tipis menjadi `#5a544c` agar kontras di atas latar `#faf9f6` dan `#ffffff` aman melampaui rasio `4,5:1`.
- `--color-status-warning` memakai `#7c5624` di atas `#f7f1e6` agar label Segera Jatuh Tempo terbaca tajam oleh mata usia 45+.
- Seluruh angka Rupiah dan nomor kuitansi wajib memakai `font-mono` dengan `tabular-nums` agar digit sejajar vertikal.

---

## 3. Skala Tipografi & Ukuran Sentuh

| Elemen | Ukuran Token | Aturan |
| :--- | :--- | :--- |
| Judul Halaman | `24px` (mobile), `28px` (desktop), `Instrument Sans` SemiBold | Berdiri sendiri tanpa eyebrow atau subjudul pengulang. |
| Judul Kartu / Bagian | `18px`, `Instrument Sans` SemiBold | Maksimal 1 baris singkat. |
| Teks Isi Utama & Input | `16px`, `DM Sans` Regular/Medium | Standar baca utama; mencegah zoom otomatis di iOS Safari. |
| Label Kolom & Badge Status | `14px`, `DM Sans` Medium/SemiBold | Hanya untuk label singkat dan tag status, tidak untuk paragraf. |
| Nominal Utama (Untung / Sewa) | `20px`–`24px`, `IBM Plex Mono` SemiBold | Wajib format `Rp1.200.000` (tanpa desimal). |
| Area Sentuh Tombol & Tab | Minimal `44px × 44px` (tombol utama `48px`) | Jarak antar tombol minimal `8px` agar tidak salah ketuk. |
| Fokus Keyboard | `outline: 2px solid var(--color-accent-bronze); outline-offset: 2px` | Wajib terlihat di semua tombol, tautan, dan input. |

---

## 4. Aturan UI Ringkas & 6 Komponen Dasar Wajib (M1)

### Prinsip Layar Ringkas (Anti Berisik)
1. Tidak ada teks eyebrow dekoratif di atas judul.
2. Tidak ada paragraf pengantar atau kartu promosi di dalam aplikasi.
3. Rincian sekunder seperti riwayat arsip penghuni lama atau daftar catatan batal mulai dalam kondisi tertutup atau ringkas.
4. Dilarang keras menggunakan `window.alert`, `window.confirm`, atau `window.prompt`.
5. Gerakan animasi minimal dan wajib diam saat `prefers-reduced-motion: reduce`.

### 6 Komponen Interaksi Dasar (Dibangun Sebelum Halaman Fitur di M1)
1. **`Modal`, `ConfirmDialog`, & `PromptDialog`:** Kotak dialog di dalam aplikasi dengan focus trap, tutup lewat tombol Escape, dan fokus kembali ke tombol pemicu. Dipakai untuk konfirmasi Catat Lunas, Penghuni Pindah, Batalkan Catatan (dengan kolom alasan), dan Reset Demo.
2. **`Toast`:** Notifikasi hasil aksi di bagian atas/bawah layar (`aria-live="polite"`) yang menutup otomatis setelah 4 detik dan bisa ditutup manual.
3. **`Skeleton`:** Kerangka muat berbentuk kartu dan baris yang menyamai struktur konten asli. Dilarang memakai teks polos `"Loading..."`.
4. **`EmptyState`:** Ikon rapi, kalimat singkat 1 baris, dan satu tombol aksi nyata (contoh: "Belum ada pengeluaran bulan ini" + tombol "Catat Pengeluaran").
5. **`Field`:** Pembungkus input formulir berisi label jelas, input minimal tinggi `44px`, petunjuk singkat bila perlu, dan pesan kesalahan tepat di bawah kolom terkait.
6. **`AppShell` (`AppHeader` + `BottomNav` / `Sidebar`):**
   - Mobile (`< 768px`): Header ringkas berisi nama kos + bilah navigasi bawah 4 tab: **Beranda**, **Kamar**, **Kas**, **Akun**.
   - Desktop (`>= 768px`): Sidebar kiri ramping dengan 4 menu utama yang sama, plus pintasan panel Admin (khusus peran `ADMIN`) atau panel `/dev` (khusus saat `DEMO_MODE=true`).

---

## 5. Struktur Layar Inti (Wireframe Teks)

### A. Beranda Pemilik (`/`)
1. **Header:** Nama kos (`Kos Melati Jaya`) dan bulan berjalan (`Desember 2026`).
2. **Spanduk Paket (kondisional):** Hanya muncul bila paket hampir habis (H-7) atau sudah berakhir, dengan tombol langsung **Perpanjang Paket**.
3. **Ringkasan 3 Angka (1 grid ringkas):**
   - **Perlu Ditagih** (jumlah kamar merah + kuning)
   - **Sudah Lunas** (jumlah kamar hijau / total terisi)
   - **Kas Bulan Ini** (angka untung bersih bulan berjalan)
4. **Daftar Prioritas "Perlu Tindakan Bulan Ini":**
   - Mengurutkan kamar **Jatuh Tempo (merah)** paling atas, diikuti **Segera Jatuh Tempo (kuning)**.
   - Tiap kartu kamar menampilkan: Kode & Nama Penghuni (`A-02 · Andi Pratama`), Tanggal Jatuh Tempo, Nominal Sewa (`Rp1.150.000`), badge warna status, dan dua tombol besar sejajar: **Kirim WA** dan **Catat Lunas**.
   - Jika semua kamar sudah lunas, tampilkan `EmptyState` ramah ("Semua kamar bulan ini sudah lunas").

### B. Daftar Kamar (`/kamar`)
1. Baris pencarian cepat (cari kode kamar atau nama penghuni) + tombol **Tambah Kamar**.
2. Filter chip 1 baris (scroll horizontal rapi): **Semua**, **Jatuh Tempo**, **Segera**, **Lunas**, **Kosong**.
3. Daftar kartu kamar berurutan berdasarkan kode kamar. Ketuk kartu untuk masuk ke detail kamar (`/kamar/:id`).

### C. Buku Kas Kos (`/kas`)
1. Pemilih bulan (`< Desember 2026 >`) + tombol **Catat Pengeluaran**.
2. Kartu ringkasan gelap/kontras elegan (meniru `ProofCashflowVector` di `LandingPage`):
   - **Sewa Masuk**
   - **Pengeluaran Kos**
   - **Untung Bersih Kos** (teks champagne `#dec08f` di atas `#141210`)
3. Daftar riwayat kas bulan tersebut (ikon arah masuk/keluar, kategori, keterangan singkat, tanggal, nominal, dan tombol **Batalkan** untuk entri yang belum dibatalkan).

### D. Akun & Profil Kos (`/akun`)
1. Ringkasan akun (Nama, Nomor WA) dan status paket (aktif sampai tanggal X + tombol **Perpanjang Paket**).
2. Formulir ringkas **Profil Kos** (Nama Kos, Alamat Singkat untuk Kuitansi, Model Listrik).
3. Tombol **Ubah PIN 6 Angka** (membuka `Modal`) dan tombol **Keluar** (`ConfirmDialog`).

### E. Halaman Kuitansi Publik (`/kuitansi/:kode`)
1. Tanpa BottomNav pemilik; cukup kartu kuitansi resmi di tengah layar (`max-w-md`) dengan cap hijau **LUNAS** atau cap merah **DIBATALKAN**.
2. Satu tombol utama **Unduh Kuitansi PDF** (`48px`).

---

## 6. Spesifikasi Tata Letak Kuitansi PDF (PDFKit)

- **Ukuran halaman:** A5 vertikal (`420 × 595 pt`) agar sangat nyaman dibaca langsung di layar HP saat dibuka dari WhatsApp tanpa perlu zoom.
- **Batas ukuran berkas:** Di bawah `100 KB` (tanpa gambar raster besar, murni tipografi bersih dan garis tipis).
- **Isi kuitansi (menyamai `ProofReceiptVector` di `LandingPage`):**
  1. **Kepala:** Nama Kos (tebal besar), alamat singkat kos, label `Tanda Terima Pembayaran Sewa`, dan cap kotak **LUNAS** (hijau hutan `#1e4d3b`) atau **DIBATALKAN** (merah bata `#9a3d20`).
  2. **Rincian:** Nomor Kuitansi (`BK-2026-001`), Nama Penghuni, Nomor Kamar, Periode Sewa (`Desember 2026`), Tanggal Catat.
  3. **Kotak Total:** `Total Diterima` dengan nominal `Rp1.150.000` (tebal, sejajar kanan).
  4. **Catatan batal (hanya jika `VOIDED`):** Alasan pembatalan dan tanggal dibatalkan.
  5. **Kaki halaman:** `Dicatat lewat BantuKos` + tautan verifikasi singkat.
