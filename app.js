(() => {
  'use strict';

  const CONFIG = window.KAS_CONFIG || {};

  // Urutan bulan standar bahasa Inggris untuk pengurutan kronologis
  const MONTH_ORDER = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  // Alias bulan jika ada variasi penulisan / singkatan
  const MONTH_ALIASES = {
    jan: 'January', january: 'January', januari: 'January',
    feb: 'February', february: 'February', februari: 'February',
    mar: 'March', march: 'March', maret: 'March',
    apr: 'April', april: 'April',
    may: 'May', mei: 'May',
    jun: 'June', june: 'June', juni: 'June',
    jul: 'July', july: 'July', juli: 'July',
    aug: 'August', august: 'August', agustus: 'August', agt: 'August',
    sep: 'September', sept: 'September', september: 'September',
    oct: 'October', october: 'October', oktober: 'October', okt: 'October',
    nov: 'November', november: 'November',
    dec: 'December', december: 'December', desember: 'December', des: 'December'
  };

  const state = {
    records: [],
    selectedYear: String(CONFIG.DEFAULT_YEAR || CONFIG.defaultTahun || '2027'),
    selectedMonth: 'Semua',
    searchName: '',
    sortBy: 'timestamp',
    sortDir: 'desc',
    chartMode: 'month', // 'month' | 'member'
    chartInstance: null,
    isLoading: false
  };

  const el = {
    headerTitle: document.getElementById('headerTitle'),
    headerSubtitle: document.getElementById('headerSubtitle'),
    statusBadge: document.getElementById('statusBadge'),
    errorBanner: document.getElementById('errorBanner'),
    errorMessage: document.getElementById('errorMessage'),
    btnRetry: document.getElementById('btnRetry'),
    btnRefresh: document.getElementById('btnRefresh'),
    refreshIcon: document.getElementById('refreshIcon'),
    btnPrint: document.getElementById('btnPrint'),
    btnPrintSecondary: document.getElementById('btnPrintSecondary'),

    printTitle: document.getElementById('printTitle'),
    printSubtitle: document.getElementById('printSubtitle'),
    printTimestamp: document.getElementById('printTimestamp'),
    printFilterSummary: document.getElementById('printFilterSummary'),
    printTreasurer: document.getElementById('printTreasurer'),

    yearFilter: document.getElementById('yearFilter'),
    monthFilter: document.getElementById('monthFilter'),
    btnResetPeriod: document.getElementById('btnResetPeriod'),

    cardTotalPemasukan: document.getElementById('cardTotalPemasukan'),
    cardTotalPemasukanSub: document.getElementById('cardTotalPemasukanSub'),
    cardTotalPengeluaran: document.getElementById('cardTotalPengeluaran'),
    cardTotalPengeluaranSub: document.getElementById('cardTotalPengeluaranSub'),
    cardSaldoBersih: document.getElementById('cardSaldoBersih'),
    cardSaldoBersihSub: document.getElementById('cardSaldoBersihSub'),

    chartSubtitle: document.getElementById('chartSubtitle'),
    chartLoading: document.getElementById('chartLoading'),
    chartWrapper: document.getElementById('chartWrapper'),
    chartEmpty: document.getElementById('chartEmpty'),
    kasBarChart: document.getElementById('kasBarChart'),
    chartModeBtns: document.querySelectorAll('.chart-mode-btn'),

    matrixSubtitle: document.getElementById('matrixSubtitle'),
    matrixLoading: document.getElementById('matrixLoading'),
    matrixTableContainer: document.getElementById('matrixTableContainer'),
    matrixTableHead: document.getElementById('matrixTableHead'),
    matrixTableBody: document.getElementById('matrixTableBody'),
    matrixTableFoot: document.getElementById('matrixTableFoot'),
    matrixEmpty: document.getElementById('matrixEmpty'),

    expenseResultInfo: document.getElementById('expenseResultInfo'),
    expenseLoading: document.getElementById('expenseLoading'),
    expenseTableContainer: document.getElementById('expenseTableContainer'),
    expenseTableBody: document.getElementById('expenseTableBody'),
    expenseTableFoot: document.getElementById('expenseTableFoot'),
    expenseFootCount: document.getElementById('expenseFootCount'),
    expenseFootTotal: document.getElementById('expenseFootTotal'),
    expenseEmpty: document.getElementById('expenseEmpty'),

    searchNameInput: document.getElementById('searchNameInput'),
    historyResultInfo: document.getElementById('historyResultInfo'),
    historyLoading: document.getElementById('historyLoading'),
    historyTableContainer: document.getElementById('historyTableContainer'),
    historyTableBody: document.getElementById('historyTableBody'),
    historyTableFoot: document.getElementById('historyTableFoot'),
    historyFootCount: document.getElementById('historyFootCount'),
    historyFootTotal: document.getElementById('historyFootTotal'),
    historyEmpty: document.getElementById('historyEmpty'),

    sortBtns: document.querySelectorAll('.sort-btn'),
    sortIndicators: document.querySelectorAll('.sort-indicator'),
    lastUpdatedText: document.getElementById('lastUpdatedText')
  };

  const rupiahFormatter = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  });

  function formatRupiah(amount) {
    return rupiahFormatter.format(Number(amount) || 0);
  }

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /**
   * Mengambil nilai properti dari objek secara case-insensitive.
   */
  function getPropCI(obj, keys) {
    if (!obj || typeof obj !== 'object') return undefined;
    const map = {};
    for (const k of Object.keys(obj)) {
      map[k.trim().toLowerCase()] = obj[k];
    }
    for (const key of keys) {
      const lower = key.toLowerCase();
      if (lower in map) return map[lower];
    }
    return undefined;
  }

  function normalizeMonth(rawMonth) {
    const str = String(rawMonth || '').trim();
    if (!str) return '';
    const mapped = MONTH_ALIASES[str.toLowerCase()];
    if (mapped) return mapped;
    // Kapitalisasi huruf awal jika format custom
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  function getMonthIndex(monthName) {
    const idx = MONTH_ORDER.indexOf(monthName);
    return idx === -1 ? 99 : idx;
  }

  function parseNominal(raw) {
    if (typeof raw === 'number' && Number.isFinite(raw)) {
      return Math.round(raw);
    }
    let str = String(raw || '').trim();
    if (!str) return 0;

    const isNegative = str.startsWith('-') || /^rp\s*-/i.test(str);
    str = str.replace(/rp/gi, '').replace(/\s+/g, '').replace(/^-+/, '');

    if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(str)) {
      str = str.replace(/\./g, '').replace(',', '.');
    } else if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(str)) {
      str = str.replace(/,/g, '');
    } else {
      str = str.replace(/[^\d.,]/g, '').replace(/,/g, '.');
    }

    const num = parseFloat(str);
    if (!Number.isFinite(num)) return 0;
    const rounded = Math.round(num);
    return isNegative && rounded > 0 ? -rounded : rounded;
  }

  function isExpenseRecord(rec) {
    return rec.nominal < 0 || rec.namaKey === 'pengeluaran';
  }

  function getExpenseAmount(rec) {
    return Math.abs(rec.nominal);
  }

  function parseTimestamp(raw) {
    if (!raw) {
      return { epoch: 0, label: '-' };
    }
    const date = raw instanceof Date ? raw : new Date(raw);
    if (Number.isNaN(date.getTime())) {
      return { epoch: 0, label: String(raw) };
    }
    const label = date.toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
    return { epoch: date.getTime(), label };
  }

  /**
   * Mengekstrak array data dari berbagai bentuk payload JSON API.
   */
  function extractArrayFromPayload(payload) {
    if (Array.isArray(payload)) return payload;
    if (payload && typeof payload === 'object') {
      if (Array.isArray(payload.data)) return payload.data;
      if (Array.isArray(payload.records)) return payload.records;
      if (Array.isArray(payload.items)) return payload.items;
      if (Array.isArray(payload.result)) return payload.result;
    }
    return [];
  }

  /**
   * Menormalisasi baris JSON menjadi format seragam.
   */
  function normalizeRecords(rawArray) {
    const list = [];
    for (const row of rawArray) {
      if (!row || typeof row !== 'object') continue;

      const rawTimestamp = getPropCI(row, ['timestamp', 'tanggal', 'created_at', 'waktu']);
      const rawNama = getPropCI(row, ['nama', 'name', 'anggota']);
      const rawTahun = getPropCI(row, ['tahun', 'year']);
      const rawBulan = getPropCI(row, ['bulan', 'month']);
      const rawNominal = getPropCI(row, ['nominal', 'jumlah', 'amount', 'nilai']);
      const rawAlasan = getPropCI(row, ['alasan', 'keperluan', 'keterangan', 'catatan', 'note']);

      const tahun = String(rawTahun ?? '').trim();
      const bulan = normalizeMonth(rawBulan);
      const nominal = parseNominal(rawNominal);
      const alasan = String(rawAlasan ?? '').trim();
      let nama = String(rawNama || '').trim();
      if (!nama && nominal < 0 && alasan) {
        nama = 'Pengeluaran';
      }
      const tsInfo = parseTimestamp(rawTimestamp);

      if (!nama) continue;

      list.push({
        timestampRaw: rawTimestamp ?? '',
        timestampEpoch: tsInfo.epoch,
        timestampLabel: tsInfo.label,
        nama,
        namaKey: nama.toLowerCase(),
        tahun,
        bulan,
        nominal,
        alasan
      });
    }
    return list;
  }

  function setStatusBadge(type, text) {
    const styles = {
      loading: 'border-slate-200 bg-slate-100 text-slate-600',
      live: 'border-emerald-200 bg-emerald-50 text-emerald-700',
      error: 'border-rose-200 bg-rose-50 text-rose-700'
    };
    const dots = {
      loading: 'bg-slate-400 animate-pulse',
      live: 'bg-emerald-500',
      error: 'bg-rose-500'
    };
    el.statusBadge.className = `inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${styles[type] || styles.loading}`;
    el.statusBadge.innerHTML = `<span class="h-1.5 w-1.5 rounded-full ${dots[type] || dots.loading}"></span>${escapeHtml(text)}`;
  }

  function setLoadingState(loading) {
    state.isLoading = loading;
    if (el.refreshIcon) {
      el.refreshIcon.classList.toggle('animate-spin', loading);
    }

    el.chartLoading.classList.toggle('hidden', !loading);
    el.matrixLoading.classList.toggle('hidden', !loading);
    el.expenseLoading.classList.toggle('hidden', !loading);
    el.historyLoading.classList.toggle('hidden', !loading);

    if (loading) {
      el.chartWrapper.classList.add('hidden');
      el.chartEmpty.classList.add('hidden');
      el.matrixTableContainer.classList.add('hidden');
      el.matrixEmpty.classList.add('hidden');
      el.expenseTableContainer.classList.add('hidden');
      el.expenseEmpty.classList.add('hidden');
      el.historyTableContainer.classList.add('hidden');
      el.historyEmpty.classList.add('hidden');
    }
  }

  async function fetchLiveData() {
    const apiUrl = (CONFIG.API_URL || CONFIG.apiUrl || '').trim();
    el.errorBanner.classList.add('hidden');

    if (!apiUrl) {
      setStatusBadge('error', 'URL API Kosong');
      el.errorMessage.textContent = 'Properti API_URL di file config.js belum diisi.';
      el.errorBanner.classList.remove('hidden');
      setLoadingState(false);
      populateYearFilter();
      populateMonthFilter();
      renderDashboard();
      return;
    }

    setStatusBadge('loading', 'Mengambil data...');
    setLoadingState(true);

    try {
      const response = await fetch(apiUrl);

      if (!response.ok) {
        throw new Error(`Server merespons dengan status HTTP ${response.status}`);
      }

      const rawText = await response.text();
      const trimmed = rawText.trim();

      if (trimmed.startsWith('<')) {
        const doc = new DOMParser().parseFromString(trimmed, 'text/html');
        const bodyText = (doc.body?.textContent || '').replace(/\s+/g, ' ').trim();
        throw new Error(
          bodyText
            ? `Google Apps Script mengembalikan error HTML: ${bodyText}`
            : 'Google Apps Script mengembalikan halaman HTML, bukan JSON (periksa script & izin akses "Anyone").'
        );
      }

      const json = JSON.parse(trimmed);
      if (json && !Array.isArray(json) && json.status === 'error') {
        throw new Error(json.message || 'API Google Sheet mengembalikan status error');
      }

      const rawArray = extractArrayFromPayload(json);
      state.records = normalizeRecords(rawArray);

      setStatusBadge('live', `Live Google Sheet (${state.records.length} data)`);
      setLoadingState(false);
      populateYearFilter();
      populateMonthFilter();
      updateLastUpdated();
      renderDashboard();
    } catch (err) {
      console.error('Fetch Google Sheet gagal:', err);
      state.records = [];
      setStatusBadge('error', 'Koneksi Gagal');
      el.errorMessage.textContent = `${err.message}. Periksa koneksi internet atau izin publikasi Google Apps Script.`;
      el.errorBanner.classList.remove('hidden');
      setLoadingState(false);
      populateYearFilter();
      populateMonthFilter();
      renderDashboard();
    }
  }

  function updateLastUpdated() {
    const now = new Date();
    const formatted = now.toLocaleString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
    el.lastUpdatedText.textContent = `Terakhir diperbarui: ${formatted} WIB`;
  }

  function getDefaultYear() {
    return String(CONFIG.DEFAULT_YEAR || CONFIG.defaultTahun || '2027');
  }

  function populateYearFilter() {
    const defaultYear = getDefaultYear();
    const yearSet = new Set([defaultYear]);

    for (const rec of state.records) {
      if (rec.tahun) yearSet.add(rec.tahun);
    }

    const sortedYears = Array.from(yearSet).sort((a, b) => Number(b) - Number(a));
    const currentSelection = state.selectedYear;

    el.yearFilter.innerHTML = '';
    for (const y of sortedYears) {
      const opt = document.createElement('option');
      opt.value = y;
      opt.textContent = y;
      el.yearFilter.appendChild(opt);
    }

    const allOpt = document.createElement('option');
    allOpt.value = 'Semua';
    allOpt.textContent = 'Semua Tahun';
    el.yearFilter.appendChild(allOpt);

    if (currentSelection === 'Semua' || yearSet.has(currentSelection)) {
      el.yearFilter.value = currentSelection;
    } else {
      state.selectedYear = defaultYear;
      el.yearFilter.value = defaultYear;
    }
  }

  function populateMonthFilter() {
    const yearFiltered = getYearFilteredRecords();
    const monthSet = new Set();

    for (const rec of yearFiltered) {
      if (rec.bulan) monthSet.add(rec.bulan);
    }

    const sortedMonths = Array.from(monthSet).sort(
      (a, b) => getMonthIndex(a) - getMonthIndex(b) || a.localeCompare(b)
    );

    const previousMonth = state.selectedMonth;
    el.monthFilter.innerHTML = '<option value="Semua">Semua Bulan</option>';

    for (const m of sortedMonths) {
      const opt = document.createElement('option');
      opt.value = m;
      opt.textContent = m;
      el.monthFilter.appendChild(opt);
    }

    if (previousMonth !== 'Semua' && monthSet.has(previousMonth)) {
      el.monthFilter.value = previousMonth;
    } else {
      state.selectedMonth = 'Semua';
      el.monthFilter.value = 'Semua';
    }
  }

  function getYearFilteredRecords() {
    if (state.selectedYear === 'Semua') return state.records;
    return state.records.filter((r) => r.tahun === state.selectedYear);
  }

  function getPeriodFilteredRecords() {
    return getYearFilteredRecords().filter((r) => {
      if (state.selectedMonth !== 'Semua' && r.bulan !== state.selectedMonth) {
        return false;
      }
      return true;
    });
  }

  function renderDashboard() {
    const defaultYear = getDefaultYear();
    const isModified =
      state.selectedYear !== defaultYear || state.selectedMonth !== 'Semua';
    el.btnResetPeriod.classList.toggle('hidden', !isModified);

    renderSummaryCards();
    renderBarChart();
    renderMatrixTable();
    renderExpenseTable();
    renderHistoryTable();
    updateSortIndicators();
  }

  function renderBarChart() {
    if (state.isLoading || typeof window.Chart === 'undefined' || !el.kasBarChart) return;

    const yearText =
      state.selectedYear === 'Semua' ? 'Semua Tahun' : `Tahun ${state.selectedYear}`;

    let labels = [];
    let datasets = [];

    if (state.chartMode === 'member') {
      const periodIncomeRecords = getPeriodFilteredRecords().filter(
        (rec) => !isExpenseRecord(rec)
      );
      const memberMap = new Map();

      for (const rec of periodIncomeRecords) {
        const entry = memberMap.get(rec.namaKey) || { name: rec.nama, total: 0, count: 0 };
        entry.total += rec.nominal;
        entry.count += 1;
        memberMap.set(rec.namaKey, entry);
      }

      const sorted = Array.from(memberMap.values()).sort((a, b) => b.total - a.total);
      labels = sorted.map((m) => m.name);
      datasets = [
        {
          label: 'Total Setoran Anggota',
          data: sorted.map((m) => m.total),
          backgroundColor: sorted.map(() => 'rgba(13, 148, 136, 0.88)'),
          borderRadius: 8,
          maxBarThickness: 48,
          txCounts: sorted.map((m) => m.count)
        }
      ];

      const monthText =
        state.selectedMonth === 'Semua' ? 'Semua Bulan' : `Bulan ${state.selectedMonth}`;
      el.chartSubtitle.textContent = `Perbandingan setoran per anggota • ${yearText} (${monthText})`;
    } else {
      const yearRecords = getYearFilteredRecords();
      const monthMap = new Map();

      for (const rec of yearRecords) {
        if (!rec.bulan) continue;
        const entry = monthMap.get(rec.bulan) || {
          income: 0,
          incomeCount: 0,
          expense: 0,
          expenseCount: 0
        };
        if (isExpenseRecord(rec)) {
          entry.expense += getExpenseAmount(rec);
          entry.expenseCount += 1;
        } else {
          entry.income += rec.nominal;
          entry.incomeCount += 1;
        }
        monthMap.set(rec.bulan, entry);
      }

      const sortedMonths = Array.from(monthMap.keys()).sort(
        (a, b) => getMonthIndex(a) - getMonthIndex(b) || a.localeCompare(b)
      );

      labels = sortedMonths;
      datasets = [
        {
          label: 'Pemasukan',
          data: sortedMonths.map((m) => monthMap.get(m).income),
          backgroundColor: sortedMonths.map((m) =>
            state.selectedMonth === 'Semua' || state.selectedMonth === m
              ? 'rgba(16, 185, 129, 0.88)'
              : 'rgba(16, 185, 129, 0.28)'
          ),
          borderRadius: 6,
          maxBarThickness: 38,
          txCounts: sortedMonths.map((m) => monthMap.get(m).incomeCount)
        },
        {
          label: 'Pengeluaran',
          data: sortedMonths.map((m) => monthMap.get(m).expense),
          backgroundColor: sortedMonths.map((m) =>
            state.selectedMonth === 'Semua' || state.selectedMonth === m
              ? 'rgba(244, 63, 94, 0.85)'
              : 'rgba(244, 63, 94, 0.25)'
          ),
          borderRadius: 6,
          maxBarThickness: 38,
          txCounts: sortedMonths.map((m) => monthMap.get(m).expenseCount)
        }
      ];
      el.chartSubtitle.textContent = `Perbandingan pemasukan vs pengeluaran per bulan • ${yearText}`;
    }

    if (labels.length === 0) {
      el.chartWrapper.classList.add('hidden');
      el.chartEmpty.classList.remove('hidden');
      if (state.chartInstance) {
        state.chartInstance.destroy();
        state.chartInstance = null;
      }
      return;
    }

    el.chartEmpty.classList.add('hidden');
    el.chartWrapper.classList.remove('hidden');

    if (state.chartInstance) {
      state.chartInstance.data.labels = labels;
      state.chartInstance.data.datasets = datasets;
      state.chartInstance.options.plugins.legend.display = state.chartMode === 'month';
      state.chartInstance.update();
      return;
    }

    const ctx = el.kasBarChart.getContext('2d');
    state.chartInstance = new window.Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
          mode: 'index',
          intersect: false
        },
        plugins: {
          legend: {
            display: state.chartMode === 'month',
            position: 'top',
            align: 'end',
            labels: {
              usePointStyle: true,
              boxWidth: 8,
              font: { family: 'Plus Jakarta Sans', size: 11, weight: '600' },
              color: '#475569'
            }
          },
          tooltip: {
            backgroundColor: '#0f172a',
            titleFont: { family: 'Plus Jakarta Sans', size: 12, weight: 'bold' },
            bodyFont: { family: 'Plus Jakarta Sans', size: 12 },
            padding: 10,
            cornerRadius: 8,
            callbacks: {
              label(context) {
                const txCount = context.dataset.txCounts?.[context.dataIndex] ?? 0;
                return ` ${context.dataset.label}: ${formatRupiah(context.parsed.y)} (${txCount} transaksi)`;
              }
            }
          }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: {
              color: '#475569',
              font: { family: 'Plus Jakarta Sans', size: 11, weight: '600' }
            }
          },
          y: {
            beginAtZero: true,
            border: { display: false },
            grid: { color: '#f1f5f9' },
            ticks: {
              color: '#64748b',
              font: { family: 'Plus Jakarta Sans', size: 11 },
              callback(value) {
                if (value >= 1000000) return `Rp ${(value / 1000000).toFixed(1).replace('.0', '')} Jt`;
                if (value >= 1000) return `Rp ${Math.round(value / 1000)} Rb`;
                return `Rp ${value}`;
              }
            }
          }
        }
      }
    });
  }

  function renderSummaryCards() {
    const periodRecords = getPeriodFilteredRecords();

    let totalPemasukan = 0;
    let incomeCount = 0;
    let totalPengeluaran = 0;
    let expenseCount = 0;
    const uniqueMembers = new Set();

    for (const rec of periodRecords) {
      if (isExpenseRecord(rec)) {
        totalPengeluaran += getExpenseAmount(rec);
        expenseCount += 1;
      } else {
        totalPemasukan += rec.nominal;
        incomeCount += 1;
        uniqueMembers.add(rec.namaKey);
      }
    }

    const saldoBersih = totalPemasukan - totalPengeluaran;
    const periodLabel =
      state.selectedYear === 'Semua' ? 'Semua Tahun' : `Tahun ${state.selectedYear}`;
    const monthLabel =
      state.selectedMonth === 'Semua' ? 'Semua Bulan' : `Bulan ${state.selectedMonth}`;

    el.cardTotalPemasukan.textContent = formatRupiah(totalPemasukan);
    el.cardTotalPemasukanSub.textContent = `${incomeCount} setoran • ${uniqueMembers.size} anggota bayar`;

    el.cardTotalPengeluaran.textContent = formatRupiah(totalPengeluaran);
    el.cardTotalPengeluaranSub.textContent = `${expenseCount} transaksi pengeluaran (${monthLabel})`;

    el.cardSaldoBersih.textContent =
      saldoBersih < 0 ? `-${formatRupiah(Math.abs(saldoBersih))}` : formatRupiah(saldoBersih);
    el.cardSaldoBersih.className = `tabular-nums mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl ${
      saldoBersih < 0 ? 'text-rose-600' : 'text-slate-900'
    }`;
    el.cardSaldoBersihSub.textContent = `Pemasukan − Pengeluaran (${periodLabel} • ${monthLabel})`;
  }

  function renderMatrixTable() {
    if (state.isLoading) return;

    // Kecualikan baris pengeluaran dari Matriks Monitoring Iuran Anggota
    const yearIncomeRecords = getYearFilteredRecords().filter(
      (rec) => !isExpenseRecord(rec)
    );

    const memberDisplayMap = new Map();
    const availableMonthsSet = new Set();

    for (const rec of yearIncomeRecords) {
      if (!memberDisplayMap.has(rec.namaKey)) {
        memberDisplayMap.set(rec.namaKey, rec.nama);
      }
      if (rec.bulan) {
        availableMonthsSet.add(rec.bulan);
      }
    }

    const sortedMembers = Array.from(memberDisplayMap.entries()).sort((a, b) =>
      a[1].localeCompare(b[1], 'id')
    );

    const columnsMonths =
      state.selectedMonth !== 'Semua'
        ? [state.selectedMonth]
        : Array.from(availableMonthsSet).sort(
            (a, b) => getMonthIndex(a) - getMonthIndex(b) || a.localeCompare(b)
          );

    const yearText =
      state.selectedYear === 'Semua' ? 'Semua Tahun' : `Tahun ${state.selectedYear}`;
    el.matrixSubtitle.textContent =
      state.selectedMonth === 'Semua'
        ? `Rekap status iuran ${sortedMembers.length} anggota pada ${yearText}`
        : `Status iuran ${sortedMembers.length} anggota untuk bulan ${state.selectedMonth} (${yearText})`;

    if (sortedMembers.length === 0 || columnsMonths.length === 0) {
      el.matrixTableContainer.classList.add('hidden');
      el.matrixEmpty.classList.remove('hidden');
      return;
    }

    el.matrixEmpty.classList.add('hidden');
    el.matrixTableContainer.classList.remove('hidden');

    // Agregasi pembayaran: key = `${namaKey}__${bulan}` -> { amount, count }
    const cellMap = new Map();
    for (const rec of yearIncomeRecords) {
      const key = `${rec.namaKey}__${rec.bulan}`;
      const existing = cellMap.get(key) || { amount: 0, count: 0 };
      existing.amount += rec.nominal;
      existing.count += 1;
      cellMap.set(key, existing);
    }

    // Header Tabel Matriks
    el.matrixTableHead.innerHTML = `
      <tr>
        <th scope="col" class="w-12 px-4 py-3.5 text-center">No</th>
        <th scope="col" class="min-w-[180px] px-4 py-3.5">Nama Anggota</th>
        ${columnsMonths
          .map(
            (m) =>
              `<th scope="col" class="min-w-[130px] px-4 py-3.5 text-center">${escapeHtml(m)}</th>`
          )
          .join('')}
        <th scope="col" class="min-w-[135px] px-4 py-3.5 text-right">Total</th>
      </tr>
    `;

    // Total per kolom bulan untuk footer
    const monthTotals = {};
    const monthPaidCount = {};
    columnsMonths.forEach((m) => {
      monthTotals[m] = 0;
      monthPaidCount[m] = 0;
    });
    let grandTotal = 0;

    // Isi Baris Anggota
    const bodyHtml = sortedMembers
      .map(([namaKey, displayName], idx) => {
        let memberTotal = 0;

        const monthCells = columnsMonths
          .map((m) => {
            const entry = cellMap.get(`${namaKey}__${m}`);
            if (entry && entry.amount > 0) {
              memberTotal += entry.amount;
              monthTotals[m] += entry.amount;
              monthPaidCount[m] += 1;

              const multiNote =
                entry.count > 1
                  ? `<span class="block text-[10px] font-medium text-emerald-600/90">${entry.count}x bayar</span>`
                  : '';

              return `
                <td class="px-3 py-3 text-center">
                  <div class="inline-flex flex-col items-center rounded-lg border border-emerald-200/80 bg-emerald-50/80 px-2.5 py-1">
                    <span class="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 tabular-nums">
                      <svg class="h-3.5 w-3.5 shrink-0 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                      ${escapeHtml(formatRupiah(entry.amount))}
                    </span>
                    ${multiNote}
                  </div>
                </td>
              `;
            }

            return `
              <td class="px-3 py-3 text-center">
                <span class="inline-flex items-center gap-1 rounded-full border border-rose-200/80 bg-rose-50/70 px-2.5 py-0.5 text-[11px] font-semibold text-rose-600">
                  Belum
                </span>
              </td>
            `;
          })
          .join('');

        grandTotal += memberTotal;

        return `
          <tr class="transition-colors hover:bg-slate-50/90">
            <td class="px-4 py-3 text-center text-xs font-medium text-slate-400 tabular-nums">${idx + 1}</td>
            <td class="px-4 py-3 font-semibold text-slate-900">${escapeHtml(displayName)}</td>
            ${monthCells}
            <td class="px-4 py-3 text-right font-bold text-slate-900 tabular-nums">${escapeHtml(formatRupiah(memberTotal))}</td>
          </tr>
        `;
      })
      .join('');

    el.matrixTableBody.innerHTML = bodyHtml;

    // Footer Matriks
    el.matrixTableFoot.innerHTML = `
      <tr>
        <td colspan="2" class="px-4 py-3 text-right uppercase tracking-wide text-slate-500">
          Total per Bulan
        </td>
        ${columnsMonths
          .map(
            (m) => `
              <td class="px-3 py-3 text-center tabular-nums">
                <span class="block text-emerald-700">${escapeHtml(formatRupiah(monthTotals[m]))}</span>
                <span class="block text-[10px] font-medium text-slate-500">${monthPaidCount[m]}/${sortedMembers.length} lunas</span>
              </td>
            `
          )
          .join('')}
        <td class="px-4 py-3 text-right text-sm font-extrabold text-emerald-700 tabular-nums">
          ${escapeHtml(formatRupiah(grandTotal))}
        </td>
      </tr>
    `;
  }

  function renderExpenseTable() {
    if (state.isLoading) return;

    const expenses = getPeriodFilteredRecords()
      .filter(isExpenseRecord)
      .sort((a, b) => b.timestampEpoch - a.timestampEpoch);

    el.expenseResultInfo.textContent = `Menampilkan ${expenses.length} catatan pengeluaran`;

    if (expenses.length === 0) {
      el.expenseTableContainer.classList.add('hidden');
      el.expenseTableFoot.classList.add('hidden');
      el.expenseEmpty.classList.remove('hidden');
      return;
    }

    el.expenseEmpty.classList.add('hidden');
    el.expenseTableContainer.classList.remove('hidden');
    el.expenseTableFoot.classList.remove('hidden');

    let totalExpense = 0;
    const rowsHtml = expenses
      .map((rec, idx) => {
        const amount = getExpenseAmount(rec);
        totalExpense += amount;
        const reasonText = rec.alasan || (rec.namaKey !== 'pengeluaran' ? rec.nama : '-');

        return `
          <tr class="transition-colors hover:bg-rose-50/40">
            <td class="px-4 py-3 text-center text-xs font-medium text-slate-400 tabular-nums">${idx + 1}</td>
            <td class="whitespace-nowrap px-4 py-3 text-xs font-medium text-slate-600 tabular-nums">${escapeHtml(rec.timestampLabel)}</td>
            <td class="whitespace-nowrap px-4 py-3">
              <span class="inline-flex items-center rounded-md bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                ${escapeHtml(rec.bulan || '-')}
              </span>
            </td>
            <td class="whitespace-nowrap px-4 py-3 text-center text-xs font-medium text-slate-600 tabular-nums">${escapeHtml(rec.tahun || '-')}</td>
            <td class="px-4 py-3 font-medium text-slate-800">${escapeHtml(reasonText)}</td>
            <td class="whitespace-nowrap px-4 py-3 text-right font-bold text-rose-600 tabular-nums">
              - ${escapeHtml(formatRupiah(amount))}
            </td>
          </tr>
        `;
      })
      .join('');

    el.expenseTableBody.innerHTML = rowsHtml;
    el.expenseFootCount.textContent = String(expenses.length);
    el.expenseFootTotal.textContent = `- ${formatRupiah(totalExpense)}`;
  }

  function renderHistoryTable() {
    if (state.isLoading) return;

    const periodRecords = getPeriodFilteredRecords();
    const query = state.searchName.trim().toLowerCase();

    const filtered = periodRecords.filter((rec) => {
      if (!query) return true;
      return rec.namaKey.includes(query) || rec.alasan.toLowerCase().includes(query);
    });

    filtered.sort((a, b) => {
      let cmp = 0;
      if (state.sortBy === 'nama') {
        cmp = a.nama.localeCompare(b.nama, 'id');
      } else if (state.sortBy === 'nominal') {
        cmp = a.nominal - b.nominal;
      } else {
        cmp = a.timestampEpoch - b.timestampEpoch;
      }
      return state.sortDir === 'asc' ? cmp : -cmp;
    });

    el.historyResultInfo.textContent =
      filtered.length === periodRecords.length
        ? `Menampilkan ${filtered.length} transaksi`
        : `Menampilkan ${filtered.length} dari ${periodRecords.length} transaksi (pencarian: "${state.searchName.trim()}")`;

    if (filtered.length === 0) {
      el.historyTableContainer.classList.add('hidden');
      el.historyTableFoot.classList.add('hidden');
      el.historyEmpty.classList.remove('hidden');
      return;
    }

    el.historyEmpty.classList.add('hidden');
    el.historyTableContainer.classList.remove('hidden');
    el.historyTableFoot.classList.remove('hidden');

    let netAmount = 0;
    const rowsHtml = filtered
      .map((rec, idx) => {
        const isExpense = isExpenseRecord(rec);
        const absAmount = Math.abs(rec.nominal);
        netAmount += isExpense ? -absAmount : absAmount;

        const amountClass = isExpense ? 'text-rose-600' : 'text-emerald-700';
        const amountText = isExpense
          ? `- ${formatRupiah(absAmount)}`
          : formatRupiah(absAmount);
        const reasonNote =
          isExpense && rec.alasan
            ? `<span class="block text-xs font-normal text-slate-500">${escapeHtml(rec.alasan)}</span>`
            : '';

        return `
          <tr class="transition-colors hover:bg-slate-50/90">
            <td class="px-4 py-3 text-center text-xs font-medium text-slate-400 tabular-nums">${idx + 1}</td>
            <td class="whitespace-nowrap px-4 py-3 text-xs font-medium text-slate-600 tabular-nums">${escapeHtml(rec.timestampLabel)}</td>
            <td class="px-4 py-3 font-semibold text-slate-900">
              ${escapeHtml(rec.nama)}
              ${reasonNote}
            </td>
            <td class="whitespace-nowrap px-4 py-3 text-center text-xs font-medium text-slate-600 tabular-nums">${escapeHtml(rec.tahun || '-')}</td>
            <td class="whitespace-nowrap px-4 py-3">
              <span class="inline-flex items-center rounded-md bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                ${escapeHtml(rec.bulan || '-')}
              </span>
            </td>
            <td class="whitespace-nowrap px-4 py-3 text-right font-bold tabular-nums ${amountClass}">
              ${escapeHtml(amountText)}
            </td>
          </tr>
        `;
      })
      .join('');

    el.historyTableBody.innerHTML = rowsHtml;
    el.historyFootCount.textContent = String(filtered.length);
    el.historyFootTotal.textContent =
      netAmount < 0 ? `- ${formatRupiah(Math.abs(netAmount))}` : formatRupiah(netAmount);
    el.historyFootTotal.className = `tabular-nums px-4 py-3 text-right text-sm font-extrabold ${
      netAmount < 0 ? 'text-rose-600' : 'text-emerald-700'
    }`;
  }

  function updateSortIndicators() {
    el.sortIndicators.forEach((indicator) => {
      const col = indicator.dataset.for;
      if (col === state.sortBy) {
        indicator.textContent = state.sortDir === 'asc' ? '↑' : '↓';
        indicator.className = 'sort-indicator font-bold text-emerald-600';
      } else {
        indicator.textContent = '↕';
        indicator.className = 'sort-indicator text-slate-300';
      }
    });
  }

  function handlePrint() {
    const now = new Date();
    el.printTimestamp.textContent = now.toLocaleString('id-ID', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    const parts = [
      `Tahun: ${state.selectedYear === 'Semua' ? 'Semua Tahun' : state.selectedYear}`,
      `Bulan: ${state.selectedMonth === 'Semua' ? 'Semua Bulan' : state.selectedMonth}`
    ];
    if (state.searchName.trim()) {
      parts.push(`Cari Nama: "${state.searchName.trim()}"`);
    }
    el.printFilterSummary.textContent = parts.join(' • ');

    if (state.chartInstance) {
      state.chartInstance.resize();
    }
    window.print();
  }

  function applyConfigIdentity() {
    const title = CONFIG.namaKas || 'Laporan Uang Kas Planner';
    const subtitle = CONFIG.subJudul || 'Monitoring Pembayaran Iuran Bulanan • Real-Time Google Sheet';
    const treasurer = CONFIG.bendahara || 'Bendahara Kas';

    document.title = title;
    el.headerTitle.textContent = title;
    el.headerSubtitle.textContent = subtitle;
    el.printTitle.textContent = title;
    el.printSubtitle.textContent = subtitle;
    el.printTreasurer.textContent = treasurer;
  }

  function bindEvents() {
    el.yearFilter.addEventListener('change', (e) => {
      state.selectedYear = e.target.value;
      populateMonthFilter();
      renderDashboard();
    });

    el.monthFilter.addEventListener('change', (e) => {
      state.selectedMonth = e.target.value;
      renderDashboard();
    });

    el.btnResetPeriod.addEventListener('click', () => {
      state.selectedYear = getDefaultYear();
      state.selectedMonth = 'Semua';
      populateYearFilter();
      populateMonthFilter();
      renderDashboard();
    });

    el.searchNameInput.addEventListener('input', (e) => {
      state.searchName = e.target.value;
      renderHistoryTable();
    });

    el.sortBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const col = btn.dataset.sort;
        if (state.sortBy === col) {
          state.sortDir = state.sortDir === 'asc' ? 'desc' : 'asc';
        } else {
          state.sortBy = col;
          state.sortDir = col === 'nama' ? 'asc' : 'desc';
        }
        renderHistoryTable();
        updateSortIndicators();
      });
    });

    el.btnRefresh.addEventListener('click', fetchLiveData);
    el.btnRetry.addEventListener('click', fetchLiveData);
    el.btnPrint.addEventListener('click', handlePrint);
    el.btnPrintSecondary.addEventListener('click', handlePrint);

    el.chartModeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.chartMode = btn.dataset.chartMode === 'member' ? 'member' : 'month';
        el.chartModeBtns.forEach((b) => {
          const active = b.dataset.chartMode === state.chartMode;
          b.className = active
            ? 'chart-mode-btn rounded-md bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 shadow-sm transition'
            : 'chart-mode-btn rounded-md px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:text-slate-900';
        });
        renderBarChart();
      });
    });
  }

  function init() {
    applyConfigIdentity();
    bindEvents();
    fetchLiveData();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
