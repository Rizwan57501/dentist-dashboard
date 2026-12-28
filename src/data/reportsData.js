import { toLocalDateStr, getLocalTodayStr } from './appointmentsData';

export const DATE_FILTER_OPTIONS = [
  { value: 'today',  label: 'Today' },
  { value: 'week',   label: 'This Week' },
  { value: 'month',  label: 'This Month' },
  { value: 'year',   label: 'This Year' },
  { value: 'custom', label: 'Custom Date Range' },
];

export function getDateRangeBounds(preset, customStart, customEnd) {
  const now = new Date();
  const todayStr = getLocalTodayStr();

  if (preset === 'today') {
    return { startDate: todayStr, endDate: todayStr, label: 'Today' };
  }

  if (preset === 'week') {
    const day = now.getDay();
    const diffToMon = day === 0 ? -6 : 1 - day;
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMon);
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    return {
      startDate: toLocalDateStr(monday),
      endDate: toLocalDateStr(sunday),
      label: 'This Week',
    };
  }

  if (preset === 'month') {
    const first = new Date(now.getFullYear(), now.getMonth(), 1);
    const last = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    return {
      startDate: toLocalDateStr(first),
      endDate: toLocalDateStr(last),
      label: 'This Month',
    };
  }

  if (preset === 'year') {
    const first = new Date(now.getFullYear(), 0, 1);
    const last = new Date(now.getFullYear(), 11, 31);
    return {
      startDate: toLocalDateStr(first),
      endDate: toLocalDateStr(last),
      label: 'This Year',
    };
  }

  // Custom range
  const s = customStart || todayStr;
  const e = customEnd || s;
  if (s > e) {
    return { startDate: e, endDate: s, label: `${e} to ${s}` };
  }
  return { startDate: s, endDate: e, label: `${s} to ${e}` };
}

export function isDateInRange(dateStr, startDate, endDate) {
  if (!dateStr || typeof dateStr !== 'string') return false;
  return dateStr >= startDate && dateStr <= endDate;
}

function safeNum(val) {
  const n = Number(val);
  return Number.isFinite(n) ? n : 0;
}

function getBucketKey(dateStr, preset) {
  if (!dateStr) return 'Unknown';
  if (preset === 'year') {
    const [y, m] = dateStr.split('-');
    const d = new Date(Number(y), Number(m) - 1, 1);
    return d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
  }
  return dateStr.slice(5); // MM-DD
}

export function computeOverviewKPIs({
  invoices = [],
  payments = [],
  patients = [],
  appointments = [],
  startDate,
  endDate,
}) {
  const invoicesInPeriod = invoices.filter((inv) =>
    isDateInRange(inv.issueDate, startDate, endDate)
  );
  const paymentsInPeriod = payments.filter(
    (p) => p.status !== 'Voided' && isDateInRange(p.paymentDate, startDate, endDate)
  );
  const apptsInPeriod = appointments.filter((a) =>
    isDateInRange(a.date, startDate, endDate)
  );

  const totalRevenue = Number(
    invoicesInPeriod.reduce((sum, inv) => sum + safeNum(inv.totalAmount), 0).toFixed(2)
  );
  const totalPaymentsReceived = Number(
    paymentsInPeriod.reduce((sum, p) => sum + safeNum(p.amount), 0).toFixed(2)
  );
  const outstandingBalance = Number(
    invoicesInPeriod.reduce((sum, inv) => sum + safeNum(inv.balance), 0).toFixed(2)
  );

  return {
    totalRevenue,
    totalPaymentsReceived,
    outstandingBalance,
    totalPatients: patients.length,
    totalAppointments: apptsInPeriod.length,
    completedAppointments: apptsInPeriod.filter((a) => a.status === 'Completed').length,
    invoicesInPeriod,
    paymentsInPeriod,
    apptsInPeriod,
  };
}

export function computeFinancialReport({
  invoicesInPeriod = [],
  paymentsInPeriod = [],
  preset,
}) {
  const bucketMap = new Map();

  const ensureBucket = (sortKey, label) => {
    if (!bucketMap.has(sortKey)) {
      bucketMap.set(sortKey, { sortKey, label, revenue: 0, received: 0, outstanding: 0 });
    }
    return bucketMap.get(sortKey);
  };

  invoicesInPeriod.forEach((inv) => {
    if (!inv.issueDate) return;
    const sortKey = preset === 'year' ? inv.issueDate.slice(0, 7) : inv.issueDate;
    const bucket = ensureBucket(sortKey, getBucketKey(inv.issueDate, preset));
    bucket.revenue = Number((bucket.revenue + safeNum(inv.totalAmount)).toFixed(2));
    bucket.outstanding = Number((bucket.outstanding + safeNum(inv.balance)).toFixed(2));
  });

  paymentsInPeriod.forEach((p) => {
    if (!p.paymentDate) return;
    const sortKey = preset === 'year' ? p.paymentDate.slice(0, 7) : p.paymentDate;
    const bucket = ensureBucket(sortKey, getBucketKey(p.paymentDate, preset));
    bucket.received = Number((bucket.received + safeNum(p.amount)).toFixed(2));
  });

  const timeline = Array.from(bucketMap.values()).sort((a, b) =>
    a.sortKey.localeCompare(b.sortKey)
  );

  const methodTotals = {};
  paymentsInPeriod.forEach((p) => {
    const method = p.method || 'Other';
    methodTotals[method] = (methodTotals[method] || 0) + safeNum(p.amount);
  });

  const METHOD_COLORS = {
    Cash: '#16A34A',
    Card: '#1B6B50',
    'Bank Transfer': '#0D9488',
    Other: '#D97706',
  };

  const paymentMethods = Object.entries(methodTotals)
    .filter(([, amt]) => amt > 0)
    .map(([name, value]) => ({
      name,
      value: Number(value.toFixed(2)),
      color: METHOD_COLORS[name] || '#64748B',
    }));

  return { timeline, paymentMethods };
}

export function computePatientReport({ patients = [], startDate, endDate, preset }) {
  const newInPeriod = patients.filter(
    (p) => p.status === 'New' && isDateInRange(p.lastVisit, startDate, endDate)
  ).length;
  const returningTotal = patients.filter((p) => p.status === 'Returning').length;
  const activeVisitsInPeriod = patients.filter((p) =>
    isDateInRange(p.lastVisit, startDate, endDate)
  );

  const trendMap = new Map();
  activeVisitsInPeriod.forEach((p) => {
    if (!p.lastVisit) return;
    const sortKey = preset === 'year' ? p.lastVisit.slice(0, 7) : p.lastVisit;
    if (!trendMap.has(sortKey)) {
      trendMap.set(sortKey, {
        sortKey,
        label: getBucketKey(p.lastVisit, preset),
        patients: 0,
      });
    }
    trendMap.get(sortKey).patients += 1;
  });

  const growthTrend = Array.from(trendMap.values()).sort((a, b) =>
    a.sortKey.localeCompare(b.sortKey)
  );

  return {
    totalPatients: patients.length,
    newInPeriod,
    returningTotal,
    visitsInPeriod: activeVisitsInPeriod.length,
    growthTrend,
  };
}

export function computeAppointmentReport({ apptsInPeriod = [], preset }) {
  const total = apptsInPeriod.length;
  const completed = apptsInPeriod.filter((a) => a.status === 'Completed').length;
  const confirmed = apptsInPeriod.filter((a) => a.status === 'Confirmed').length;
  const waiting = apptsInPeriod.filter((a) => a.status === 'Waiting').length;
  const cancelled = apptsInPeriod.filter((a) => a.status === 'Cancelled').length;
  const pending = confirmed + waiting;

  const statusDistribution = [
    { name: 'Completed', value: completed, color: '#16A34A' },
    { name: 'Confirmed', value: confirmed, color: '#1B6B50' },
    { name: 'Waiting',   value: waiting,   color: '#D97706' },
    { name: 'Cancelled', value: cancelled, color: '#DC2626' },
  ].filter((item) => item.value > 0);

  const trendMap = new Map();
  apptsInPeriod.forEach((a) => {
    if (!a.date) return;
    const sortKey = preset === 'year' ? a.date.slice(0, 7) : a.date;
    if (!trendMap.has(sortKey)) {
      trendMap.set(sortKey, {
        sortKey,
        label: getBucketKey(a.date, preset),
        total: 0,
        completed: 0,
        cancelled: 0,
      });
    }
    const row = trendMap.get(sortKey);
    row.total += 1;
    if (a.status === 'Completed') row.completed += 1;
    if (a.status === 'Cancelled') row.cancelled += 1;
  });

  const trend = Array.from(trendMap.values()).sort((a, b) =>
    a.sortKey.localeCompare(b.sortKey)
  );

  return {
    total,
    completed,
    pending,
    cancelled,
    statusDistribution,
    trend,
  };
}

export function computeTreatmentReport({ apptsInPeriod = [], invoicesInPeriod = [] }) {
  const map = new Map();

  const ensureRow = (name) => {
    const key = name || 'Unspecified Treatment';
    if (!map.has(key)) {
      map.set(key, { name: key, count: 0, grossRevenue: 0 });
    }
    return map.get(key);
  };

  apptsInPeriod.forEach((a) => {
    if (a.status === 'Cancelled') return;
    ensureRow(a.treatment).count += 1;
  });

  invoicesInPeriod.forEach((inv) => {
    (inv.items || []).forEach((it) => {
      const lineTotal = safeNum(it.quantity) * safeNum(it.unitPrice);
      ensureRow(it.treatmentName).grossRevenue = Number(
        (ensureRow(it.treatmentName).grossRevenue + lineTotal).toFixed(2)
      );
    });
  });

  return Array.from(map.values()).sort(
    (a, b) => b.count - a.count || b.grossRevenue - a.grossRevenue
  );
}

export function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function generateReportCsv({
  rangeLabel,
  startDate,
  endDate,
  kpis,
  appointmentReport,
  treatmentReport,
}) {
  const rows = [
    ['DentaCare Dental Clinic — Reports & Analytics'],
    ['Date Range', `${rangeLabel} (${startDate} to ${endDate})`],
    ['Generated At', new Date().toLocaleString()],
    [],
    ['Overview KPIs', 'Value'],
    ['Total Revenue (Invoiced)', `$${kpis.totalRevenue.toFixed(2)}`],
    ['Total Payments Received', `$${kpis.totalPaymentsReceived.toFixed(2)}`],
    ['Outstanding Balance', `$${kpis.outstandingBalance.toFixed(2)}`],
    ['Total Patients (Clinic)', kpis.totalPatients],
    ['Total Appointments (Period)', appointmentReport.total],
    ['Completed Appointments (Period)', appointmentReport.completed],
    ['Pending Appointments (Period)', appointmentReport.pending],
    ['Cancelled Appointments (Period)', appointmentReport.cancelled],
    [],
    ['Treatment Performance', 'Appointments Count', 'Gross Line-Item Revenue'],
    ...treatmentReport.map((t) => [
      t.name,
      t.count,
      `$${t.grossRevenue.toFixed(2)}`,
    ]),
  ];

  return rows.map((r) => r.map(escapeCsvCell).join(',')).join('\r\n');
}

export function computeInventoryReport({
  inventory = [],
  movements = [],
  startDate,
  endDate,
}) {
  let totalStockValue = 0;
  let lowStockCount = 0;
  let outOfStockCount = 0;

  inventory.forEach((it) => {
    const qty = Math.max(0, safeNum(it.quantity));
    const price = Math.max(0, safeNum(it.purchasePrice));
    totalStockValue += qty * price;
    if (qty <= 0) outOfStockCount += 1;
    else if (qty <= safeNum(it.minimumStock)) lowStockCount += 1;
  });

  const movInPeriod = movements.filter((m) => isDateInRange(m.date, startDate, endDate));
  return {
    totalItems: inventory.length,
    totalStockValue: Number(totalStockValue.toFixed(2)),
    lowStockCount,
    outOfStockCount,
    totalMovements: movInPeriod.length,
    stockInCount: movInPeriod.filter((m) => m.type === 'Stock In').length,
    stockOutCount: movInPeriod.filter((m) => m.type === 'Stock Out').length,
    adjustmentCount: movInPeriod.filter((m) => m.type === 'Stock Adjustment').length,
  };
}
