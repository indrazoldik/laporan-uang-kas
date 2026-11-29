# Dashboard Laporan Uang Kas

Aplikasi web *single-page dashboard* untuk memantau pembayaran uang kas anggota secara *real-time* dari Google Sheet (Google Apps Script API), dibangun menggunakan **HTML**, **Tailwind CSS (CDN)**, dan **Vanilla JavaScript**.

## Fitur Utama
- **Data Real-Time (`fetch` JSON)**: Mengambil data transaksi langsung dari endpoint Google Apps Script API.
- **Filter Tahun & Bulan**: Default tahun `2026`, serta filter `Semua Bulan` atau per bulan.
- **Kartu Ringkasan**: Menampilkan **Total Kas Terkumpul**, **Total Transaksi**, dan **Anggota Sudah Bayar**.
- **Matriks Monitoring Iuran Anggota**: Menampilkan daftar unik nama anggota per baris dan kolom bulan (`October`, `November`, `December`, dst.) lengkap dengan status centang hijau + nominal atau indikator `Belum`.
- **Riwayat Pembayaran**: Dilengkapi kotak pencarian nama, pengurutan kolom, dan tombol **Cetak / Export PDF** yang rapi (format A4).

## Struktur File
- `index.html` — Halaman utama dashboard & styling cetak PDF.
- `config.js` — Konfigurasi URL API Google Sheet (`apiUrl`), identitas laporan, dan tahun default.
- `app.js` — Logika pengambilan data API, filter, matriks monitoring, riwayat transaksi, dan fungsi cetak.
- `.nojekyll` — Memastikan GitHub Pages menyajikan berkas statis secara langsung.

## Cara Memperbarui URL API
Buka file `config.js`, lalu ubah nilai `apiUrl` sesuai URL Web App Google Apps Script (`/exec`) Anda.
