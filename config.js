/**
 * KONFIGURASI DASHBOARD LAPORAN UANG KAS
 * ============================================================================
 * Perbarui `apiUrl` di bawah ini jika URL Web App Google Apps Script berubah.
 */

window.KAS_CONFIG = {
  // Identitas laporan (ditampilkan pada header halaman & cetakan PDF)
  namaKas: "Laporan Uang Kas Anggota",
  subJudul: "Monitoring Pembayaran Iuran Bulanan • Real-Time Google Sheet",
  bendahara: "Bendahara Kas",

  // URL API Google Apps Script (fetch JSON real-time)
  apiUrl: "https://script.google.com/macros/s/AKfycbw7ulmVaO1sgj1KjNqN4N5bwuDmkCp4lavFvQARaAKrAohEuOKIg4U-HdSlE7FXRtmk/exec",

  // Tahun default yang otomatis dipilih saat dashboard dibuka
  defaultTahun: "2026"
};
