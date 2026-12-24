# PenaAI 76 — Studio Penulisan Buku Nonfiksi Berbasis AI

**PenaAI 76** adalah aplikasi web *client-side* (tanpa server) yang dirancang sebagai studio penulisan buku nonfiksi berstandar penerbit mayor. Aplikasi ini menggabungkan alur kerja redaksional terstruktur—mulai dari validasi konsep, penyusunan kerangka, penulisan bab 12 elemen, audit kualitas (QA), hingga ekspor naskah siap cetak—dalam satu antarmuka yang ringan dan dapat dijalankan langsung dari peramban (*browser*).

---

## Fitur Utama

### 1. Alur Kerja Redaksional Terstruktur
* **Validasi Konsep & Analisis Editor:** Mengevaluasi kekuatan topik, *Unique Selling Proposition* (USP), target pembaca, serta proporsi jumlah bab dan halaman.
* **Penyusunan Kerangka Otomatis & Fleksibel:** Menghasilkan struktur *Front Matter*, bab inti, dan *Back Matter* yang dapat disunting langsung.
* **Standar 12 Elemen Bab Nonfiksi:** Memandu penulisan bab lengkap (Tujuan Pembelajaran, Pengantar, Pembahasan Utama, Tabel, Studi Kasus, Analogi, Tips Praktis, Kesalahan Umum, Ringkasan, Refleksi, Latihan/Checklist, dan Transisi).
* **Asisten Diskusi Editor (Chat):** Mendukung integrasi **Google Gemini API** untuk revisi terarah, penyuntingan EYD V, dan *brainstorming* judul/blurb.

### 2. Mode Demo Offline (Tanpa API Key)
* Seluruh alur aplikasi—termasuk pembuatan analisis, kerangka, draf bab, bagian pelengkap, hingga ekspor file—dapat diuji coba secara penuh tanpa memerlukan kunci API maupun koneksi internet.

### 3. Editorial QA Analyzer & Anti-Halusinasi
* **Skor Kesiapan Redaksional (0–100):** Menghitung kelengkapan elemen bab, panjang rata-rata kalimat, kepadatan paragraf, dan pengulangan kata (*stopwords-aware* Bahasa Indonesia).
* **Pelacak Verifikasi Fakta:** Menyoroti otomatis penanda `[VERIFIKASI DIBUTUHKAN]` agar penulis tidak melewatkan klaim data, angka, atau sitasi sebelum naik cetak.
* **Checklist Kesiapan Penerbit Mayor:** Daftar periksa 10 poin standar industri penerbitan.

### 4. Manajemen Proyek & Penyimpanan Lokal Aman
* **Multi-Proyek & Auto-Save:** Menyimpan hingga 15 proyek secara otomatis di `localStorage` peramban lengkap dengan **Riwayat Versi** (hingga 35 versi per proyek).
* **Backup & Restore (`.json`):** Ekspor dan impor proyek secara utuh untuk pencadangan atau pemindahan antarperangkat.

### 5. Ekspor Multi-Format Tersinkronisasi
* **Microsoft Word (`.doc`):** Tata letak siap sunting dengan dukungan ukuran kertas **A5**, **UNESCO**, dan **A4**, lengkap dengan Halaman Judul, Halaman Hak Cipta, Daftar Isi, *running header*, dan penomoran halaman.
* **Pratinjau Cetak / PDF:** Menggunakan tipografi, spasi baris absolut (`pt`), serta susunan halaman depan yang disinkronkan dengan hasil ekspor MS Word.
* **Proposal Penerbit (`.doc`):** Paket pengajuan naskah siap kirim untuk editor akuisisi penerbit mayor (Identitas Naskah, USP, Blurb, Analisis Kompetitor, Profil Penulis, Kerangka, dan Bab Sampel).
* **Markdown (`.md`) & Teks Polos (`.txt`):** Format bersih untuk kebutuhan migrasi ke alat tata letak lanjutan.

---

## Struktur File

Pastikan seluruh file utama berada di dalam **satu folder yang sama** dengan penamaan persis (huruf kecil):

```text
penaai-76/
├── index.html          # Antarmuka utama & pengendali alur kerja aplikasi
├── penaai_styles.css   # Lembar gaya visual (Mode Terang/Gelap & responsif)
├── penaai_shared.js    # Pustaka inti (Konstanta, QA Analyzer, Storage, Demo, Exporter)
└── README.md           # Dokumentasi proyek
```

---

## Cara Menjalankan Aplikasi

PenaAI 76 dirancang kompatibel penuh dengan protokol `file://` maupun *web hosting* statis tanpa proses *build* atau instalasi dependensi.

### Menjalankan Secara Lokal
1. Ekstrak seluruh file proyek ke dalam satu folder di komputer Anda.
2. Pastikan `index.html`, `penaai_styles.css`, dan `penaai_shared.js` berada di direktori yang sama.
3. Klik ganda file **`index.html`** untuk membukanya di peramban modern (Google Chrome, Microsoft Edge, Firefox, atau Safari).

### Menggunakan Mode AI (Gemini API) vs. Mode Demo
* **Mode Demo:** Aktifkan opsi **Mode Demo** untuk langsung mencoba seluruh fitur secara luring (*offline*).
* **Mode AI Penuh:** Klik ikon **Pengaturan (Roda Gigi)** di pojok kanan atas, masukkan **Gemini API Key** Anda, pilih model yang diinginkan (bawaan: `gemini-3-flash-preview`), lalu simpan. Kunci API hanya disimpan secara lokal di peramban Anda.

---

## Panduan Ekspor MS Word & PDF agar Halaman Sinkron

1. Atur preferensi ukuran kertas (**A5**, **UNESCO**, atau **A4**), jenis huruf, dan spasi baris di menu **Edit & Unduh**.
2. Untuk mengunduh naskah kerja redaksi, klik **Unduh MS Word (`.doc`)**.
3. Untuk menyimpan versi **PDF**, klik **Pratinjau Cetak / Simpan PDF**, lalu pada dialog cetak peramban pastikan pengaturan berikut:
   * **Tujuan (*Destination*):** Simpan sebagai PDF (*Save as PDF*)
   * **Margin:** *Default*
   * **Skala (*Scale*):** `100%`

---

## Pemecahan Masalah (*Troubleshooting*)

* **Muncul peringatan `"File penaai_shared.js tidak ditemukan!"`**
  * Pastikan arsip `.zip` sudah diekstrak seluruhnya (jangan membuka `index.html` langsung dari dalam jendela ZIP).
  * Periksa kembali nama file di folder Anda—pastikan tertulis persis `penaai_shared.js` (bukan `penaai_shared (1).js` atau `penaai_shared-v2.js`).
* **Perubahan versi terbaru belum terlihat di peramban**
  * Lakukan *hard reload* untuk membersihkan *cache* lokal: tekan **`Ctrl + Shift + R`** (Windows/Linux) atau **`Cmd + Shift + R`** (macOS).
* **Penyimpanan lokal penuh (*Quota Exceeded*)**
  * Gunakan fitur **Backup Proyek (`.json`)** pada proyek lama, lalu hapus proyek yang sudah tidak aktif dari daftar proyek.

---

## Catatan Privasi & Hak Cipta Naskah

* Seluruh naskah, draf, catatan riset, dan kunci API tersimpan secara lokal di peramban pengguna (`localStorage`). Tidak ada server perantara milik aplikasi yang menyimpan data naskah Anda.
* Saat menggunakan fitur AI aktif, teks *prompt* dikirim langsung dari peramban Anda ke layanan API Google Gemini sesuai kebijakan privasi penyedia API.
* Penulis bertanggung jawab penuh atas verifikasi akhir fakta, sitasi, dan izin kutipan sebelum naskah diterbitkan.