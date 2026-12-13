/**
 * KONFIGURASI DASHBOARD LAPORAN UANG KAS
 * ============================================================================
 * Perbarui `API_URL` di bawah ini jika URL Web App Google Apps Script berubah.
 */

window.KAS_CONFIG = {
  // Identitas laporan (ditampilkan pada header halaman & cetakan PDF)
  namaKas: "Laporan Uang Kas Planner",
  subJudul: "Monitoring Pemasukan, Pengeluaran & Iuran Bulanan • Real-Time Google Sheet",
  bendahara: "Bendahara Kas",

  // URL API Google Apps Script (fetch JSON real-time)
  API_URL: "https://script.google.com/macros/s/AKfycbw7ulmVaO1sgj1KjNqN4N5bwuDmkCp4lavFvQARaAKrAohEuOKIg4U-HdSlE7FXRtmk/exec",

  // Tahun default yang otomatis dipilih saat dashboard dibuka
  DEFAULT_YEAR: "2027"
};
