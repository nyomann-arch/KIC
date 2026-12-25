---
name: "KIC Atelier Ledger"
description: "A calm, asymmetric archival-editorial design system for KIC, designed for branch audit work and crisp A4 Landscape output."
---

# KIC Atelier Ledger — Design System

## 1. Arah Visual

KIC adalah ruang kerja pribadi seorang auditor cabang. **Atelier Ledger** mengganti estetika dashboard SaaS yang ramai dengan suasana kertas arsip yang hangat, struktur editorial, dan data yang mudah dipindai selama sesi audit panjang.

- **Karakter:** tenang, tepercaya, teliti, dan praktis.
- **Komposisi:** hierarki asimetris (65/35 atau 70/30), rata kiri, jeda ruang kosong lebar, lalu kelompok data yang padat dan teratur. Hindari kisi kartu KPI simetris.
- **Permukaan:** lapisan tonal dan garis rambut; tanpa bayangan berat, glassmorphism, atau gradien ungu-biru.
- **Prinsip audit:** status selalu menyertakan teks dan ikon; angka, tanggal, kode, dan NIK menggunakan angka tabular.
- **Batas:** penyegaran visual tidak mengubah keamanan single-user, validasi bisnis, skema data, ataupun format dokumen resmi.

## 2. Identitas Merek

Gunakan mark KIC yang dilampirkan pengguna sebagai acuan: bidang persegi bersudut bundar berwarna plum tua, dengan simbol dokumen dan tanda centang berwarna alabaster. Mark menyatakan kertas kerja dan pemeriksaan; jangan menambahkan logo bank atau membuat simbol yang mengesankan afiliasi bank tertentu.

Pakai aset asli berwarna pada ukuran kecil di identitas aplikasi/login. Jangan meregangkan, mengubah proporsi, atau menaruh mark di atas warna yang menghilangkan kontras. Jika aset belum tersedia di dalam aplikasi, siapkan salinan aset yang disetujui sebelum implementasi; jangan menggambar ulang secara perkiraan. Dalam cetakan resmi, logo bersifat opsional dan tidak boleh menggantikan header atau identitas cabang resmi.

## 3. Warna

Mode terang adalah dasar untuk kenyamanan kerja dan keselarasan pratinjau cetak. Warna status dan ER berikut dipakai berpasangan; kontras teks normal harus memenuhi WCAG AA (minimal 4.5:1).

```yaml
colors:
  light:
    primary: "#4E035F"
    on-primary: "#FFFFFF"
    primary-container: "#6D287C"
    on-primary-container: "#FED6FF"
    secondary: "#904D00"
    on-secondary: "#FFFFFF"
    secondary-container: "#FFEDE3"
    on-secondary-container: "#4D2600"
    tertiary: "#482700"
    on-tertiary: "#FFFFFF"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#F9F9F6"
    on-background: "#1A1C1B"
    surface: "#F9F9F6"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F4F4F1"
    surface-container: "#EEEEEB"
    surface-container-high: "#E8E8E5"
    surface-container-highest: "#E2E3E0"
    on-surface: "#1A1C1B"
    on-surface-variant: "#40484B"
    outline: "#70787C"
    outline-variant: "#C0C8CB"
    inverse-surface: "#2F312F"
    inverse-on-surface: "#F1F1EE"
  dark:
    primary: "#F5ADFF"
    on-primary: "#530B64"
    primary-container: "#4E035F"
    on-primary-container: "#FED6FF"
    secondary: "#FFB77D"
    on-secondary: "#4D2600"
    secondary-container: "#6E3900"
    on-secondary-container: "#FFEDE3"
    tertiary: "#F3BC87"
    on-tertiary: "#492901"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#121412"
    on-background: "#E2E3E0"
    surface: "#121412"
    surface-container-lowest: "#0D0F0D"
    surface-container-low: "#1A1C1B"
    surface-container: "#1E201F"
    surface-container-high: "#282A29"
    surface-container-highest: "#333533"
    on-surface: "#E2E3E0"
    on-surface-variant: "#C0C8CB"
    outline: "#8A9295"
    outline-variant: "#40484B"
    inverse-surface: "#E2E3E0"
    inverse-on-surface: "#2F312F"
  status-nihil-bg: "#E8F3EE"
  status-nihil-text: "#0B4F3A"
  status-na-bg: "#EEEEEB"
  status-na-text: "#40484B"
  status-open-bg: "#FFDAD6"
  status-open-text: "#93000A"
  status-closed-bg: "#DCF5FF"
  status-closed-text: "#003441"
  alert-er-bg: "#FFEDE3"
  alert-er-text: "#6E3900"
```

Dark mode adalah opsi terkalibrasi, bukan syarat MVP. Jika tersedia, pertahankan hierarki, status, kontras, dan keterbacaan yang sama; jangan membiarkan dark mode mengubah warna hasil cetak.

## 4. Tipografi

Gunakan tiga keluarga font dengan peran yang jelas: **Bricolage Grotesque** untuk judul editorial, **DM Sans** untuk antarmuka dan isi, serta **DM Mono** untuk angka dan pengenal. Sediakan fallback sistem yang serupa bila font khusus gagal dimuat.

| Token | Font | Ukuran / line-height | Bobot | Kegunaan |
| --- | --- | --- | --- | --- |
| `display-lg` | Bricolage Grotesque | 40 / 48 px | 600 | Judul halaman desktop |
| `display-lg-mobile` | Bricolage Grotesque | 28 / 36 px | 600 | Judul halaman mobile |
| `headline-lg` | Bricolage Grotesque | 28 / 36 px | 600 | Judul bagian utama |
| `headline-md` | Bricolage Grotesque | 22 / 28 px | 600 | Judul panel |
| `title-md` | DM Sans | 16 / 24 px | 600 | Judul baris/kartu |
| `body-lg` | DM Sans | 15 / 24 px | 400 | Isi panjang |
| `body-md` | DM Sans | 14 / 21 px | 400 | Isi dan tabel |
| `label-lg` | DM Sans | 13 / 18 px | 600 | Label aksi/navigasi |
| `label-sm` | DM Sans | 12 / 16 px | 600 | Label ringkas |
| `mono-md` | DM Mono | 13 / 18 px | 500 | Kode, NIK, tanggal, angka |
| `mono-sm` | DM Mono | 12 / 16 px | 500 | Metadata dan angka sekunder |

Aktifkan `font-feature-settings: "tnum"` atau padanan `tabular-nums` untuk semua angka, tanggal, durasi, NIK, kode kontrol, dan jumlah sampel. Gunakan sentence case pada judul dan label; uppercase hanya untuk singkatan/kode ringkas.

## 5. Tata Letak dan Navigasi

- Gunakan area konten desktop hingga `max-w-7xl`, margin halaman sekitar `32–48px`, dan kisi editorial asimetris. Judul, konteks periode, dan aksi utama rata kiri.
- Jadikan **masthead atas** rumah bagi mark/nama KIC, identitas cabang aktif, pemilih periode `YYYY-MM`, navigasi ke empat halaman, dan aksi keluar. Navigasi boleh berupa menu laci pada layar sempit.
- Prototipe layar Stitch menampilkan rail/sidebar kiri. Spesifikasi Atelier ini menetapkan masthead tanpa sidebar permanen sebagai arah implementasi; pertahankan label dan hierarki menu prototipe, bukan struktur rail tersebut.
- Di bawah `768px`, susun konten menjadi satu kolom, pindahkan navigasi ke laci yang dapat diakses, dan sajikan tabel sebagai baris/kartu terstruktur tanpa menghilangkan informasi penting.
- Pembagian halaman boleh memakai rasio 65/35 atau 70/30. Sisipkan ruang kosong sebelum kelompok tabel agar layar padat tetap nyaman dipindai.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 56px
  page-margin: 32px
breakpoint-mobile: 768px
```

## 6. Pola Halaman dan Komponen

### Login

Satu kartu login sederhana pada latar alabaster: mark/nama KIC, keterangan *Kertas Kerja Internal Control* dan akses auditor tunggal, email, kata sandi dengan kontrol tampil/sembunyi, pesan error generik, dan tombol masuk. Tidak ada pendaftaran, banner, atau tautan lupa kata sandi.

### Kertas Kerja (`/kkp`)

Urutkan konten untuk alur kerja cepat: judul dan aksi **Buat Draf Bulan Ini** / **Tambah Baris**; ringkasan status periode dan sinyal Sampel ER; filter status dan pencarian; seleksi massal **Tandai Nihil**; lalu tabel checklist. Prioritaskan kolom yang membantu pemindaian: kode, sub-proses/risk name, Maker (NIK), sampel/temuan, status, dan aksi inspeksi. Klik/aksi inspeksi membuka laci kanan untuk input detail—satu sumber data untuk dua output.

Tampilkan badge `ER Alert` bila ada referensi ER. Field `NOMOR KARTU` hanya muncul untuk kontrol bertipe Kartu. Pertahankan pengingat masking data nasabah dan sampaikan validasi tanggal serta minimum 8 karakter dengan jelas.

### Dashboard (`/dashboard`)

Dahulukan tindak lanjut dan aging: pembuka editorial dengan fokus Open aktif di kiri dan ringkasan metrik ringkas di kanan. Setelahnya tampilkan rasio status periode, temuan per Maker/Unit, dan tabel tindak lanjut Open lintas bulan dengan filter aging. Grafik membantu membaca data, tetapi angka dan label status tetap tersedia sebagai teks.

### Konfirmasi & Export (`/print/konfirmasi`)

Tampilkan aksi **Cetak Konfirmasi PDF** dan **Unduh KKP .xlsx (35 Kolom)**, diikuti modul impor Sampel ER yang menjelaskan filter cabang. Pratinjau dokumen memuat nama file, metadata cabang/periode, tabel konfirmasi, dan blok tanda tangan. Toolbar pratinjau boleh memiliki filter temuan/NIHIL dan tanggal tanda tangan; seluruh kontrol UI disembunyikan saat cetak.

### Profil & Kamus (`/settings`)

Letakkan **Unduh Backup JSON** dan form profil default cabang pada bagian pembuka. Kelompokkan pegawai lokal, kamus kontrol, dan kamus lookup dalam tab yang jelas. Tabel menonjolkan kode/NIK dengan DM Mono dan nama/deskripsi dengan DM Sans.

### Status, tombol, tabel, dan laci inspektor

- Status `Nihil`, `N/A`, `Open`, dan `Closed` selalu memiliki teks dan ikon yang konsisten selain warna. `ER Alert` juga memiliki label tekstual.
- Tombol utama memakai plum, teks kontras, dan label kerja yang spesifik. Aksi berbahaya atau perubahan status tidak hanya ditandai dengan warna.
- Tabel memakai header ringkas, pemisah garis halus, baris rata atas untuk teks panjang, dan angka tabular. Hindari kepadatan dekoratif; pertahankan seluruh informasi yang dibutuhkan untuk tindakan.
- Laci inspektor memakai permukaan putih, batas yang jelas, fokus awal yang terkelola, dapat ditutup dengan Escape, dan mengembalikan fokus ke pemicu. Di mobile, gunakan panel penuh/nyaris penuh.

## 7. Elevasi, Bentuk, dan Gerakan

Gunakan permukaan tonal (`surface` → `surface-container-low` → `surface-container-lowest`) dan garis `1px` untuk menunjukkan kelompok. Hindari bayangan dekoratif; elevasi ringan hanya untuk panel overlay yang membutuhkan pemisahan.

```yaml
rounded:
  xs: 2px
  sm: 4px
  DEFAULT: 6px
  md: 8px
  lg: 12px
motion:
  state-change: 100ms ease-out
  drawer-enter: 220ms cubic-bezier(0.2, 0, 0, 1)
  drawer-exit: 160ms cubic-bezier(0.3, 0, 1, 1)
```

Gerakan bersifat singkat dan fungsional, tanpa animasi berulang. Hormati `prefers-reduced-motion`; perubahan status tetap harus jelas ketika animasi dimatikan.

## 8. Suara, Aksesibilitas, dan Privasi

- Gunakan Bahasa Indonesia yang tenang, lugas, dan profesional. Aksi memakai kata kerja spesifik: **Buat Draf Bulan Ini**, **Tandai Nihil**, **Simpan Temuan**, **Cetak Konfirmasi PDF**, dan **Unduh KKP .xlsx**.
- Sediakan label terlihat untuk field, fokus keyboard yang jelas, target interaksi yang memadai, nama aksesibel pada tombol ikon, serta struktur heading yang berurutan.
- Jangan menyampaikan status, error, atau pilihan hanya dengan warna. Gunakan kontras WCAG AA dan pertahankan makna pada grayscale/cetakan.
- Sertakan pengingat masking data nasabah pada form temuan. Jangan memasukkan contoh identitas atau data audit ke dalam log maupun telemetri.

## 9. Gaya Cetak Resmi

Dokumen cetak tetap berupa konfirmasi A4 Landscape resmi, bukan halaman dashboard yang dicetak. Gunakan kertas putih, tinta gelap, margin `10mm`, tabel berulang header-nya, serta jaga baris dan blok tanda tangan agar tidak terpotong.

```css
@media print {
  @page {
    size: A4 landscape;
    margin: 10mm;
  }

  body {
    color: #1A1C1B;
    background: #FFFFFF;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
    font-size: 9pt;
  }

  thead {
    display: table-header-group;
  }

  tr,
  .signature-block {
    break-inside: avoid;
  }
}
```

Lebar tabel 9 kolom (`table-fixed w-full`) harus tetap persis:

| Kol | Header | Lebar |
| :---: | :--- | :---: |
| A | Kondisi / Pokok Temuan | 18.0% |
| B | Kriteria | 16.5% |
| C | Penyebab (Deskripsi) | 9.2% |
| D | NIK PIC | 5.4% |
| E | Nama PIC | 6.6% |
| F | Tanggapan & Agreed Action | 16.1% |
| G | Improvement Plan | 15.7% |
| H | Batas Waktu | 6.4% |
| I | Status Temuan | 6.1% |

Cetak metadata cabang/periode, tanggal pemeriksaan `MIN`–`MAX`, dan empat blok tanda tangan BIC, RICM, BOSM/OS/OO, serta BM. Jika tidak ada temuan `Open`/`Closed`, tampilkan satu baris merge **NIHIL**. Jangan mengubah urutan, label, atau lebar kolom resmi tanpa instruksi yang disetujui.
