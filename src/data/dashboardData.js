// ─── Stats Cards (4 Summary KPIs) ─────────────────────────────────────────────
export const statsData = [
  {
    id: 1,
    title: 'Total Patients',
    value: '3,842',
    trend: 12.5,
    comparison: 'vs last month',
    color: '#1B6B50',
    icon: 'patients',
  },
  {
    id: 2,
    title: "Today's Appointments",
    value: '24',
    trend: 4.3,
    comparison: 'vs yesterday',
    color: '#0D9488',
    icon: 'calendar',
  },
  {
    id: 3,
    title: 'Total Revenue',
    value: '$48,250',
    trend: 15.7,
    comparison: 'vs last month',
    color: '#16A34A',
    icon: 'revenue',
  },
  {
    id: 4,
    title: 'Pending Payments',
    value: '$4,680',
    trend: -6.1,
    comparison: '14 invoices',
    color: '#D97706',
    icon: 'payments',
  },
];

// ─── Patient Arrivals (Weekly default + Monthly/Yearly) ───────────────────────
export const arrivalDataByPeriod = {
  weekly: [
    { label: 'Mon', patients: 38 },
    { label: 'Tue', patients: 46 },
    { label: 'Wed', patients: 42 },
    { label: 'Thu', patients: 54 },
    { label: 'Fri', patients: 49 },
    { label: 'Sat', patients: 31 },
    { label: 'Sun', patients: 16 },
  ],
  monthly: [
    { label: 'Week 1', patients: 215 },
    { label: 'Week 2', patients: 248 },
    { label: 'Week 3', patients: 232 },
    { label: 'Week 4', patients: 276 },
  ],
  yearly: [
    { label: 'Jan', patients: 210 },
    { label: 'Feb', patients: 280 },
    { label: 'Mar', patients: 245 },
    { label: 'Apr', patients: 320 },
    { label: 'May', patients: 295 },
    { label: 'Jun', patients: 410 },
    { label: 'Jul', patients: 375 },
    { label: 'Aug', patients: 430 },
    { label: 'Sep', patients: 390 },
    { label: 'Oct', patients: 460 },
    { label: 'Nov', patients: 420 },
    { label: 'Dec', patients: 490 },
  ],
};

export const arrivalMetaByPeriod = {
  weekly:  { subtitle: '276 visits this week',  growth: '+8.4%' },
  monthly: { subtitle: '971 visits this month', growth: '+11.2%' },
  yearly:  { subtitle: '4,320 visits this year', growth: '+18.4%' },
};

// ─── Expense Breakdown (Donut) ────────────────────────────────────────────────
export const expenseData = [
  { name: 'Salaries',  value: 41, color: '#1B6B50' },
  { name: 'Equipment', value: 34, color: '#0D9488' },
  { name: 'Supplies',  value: 15, color: '#4ADE80' },
  { name: 'Marketing', value: 10, color: '#F59E0B' },
];
export const totalExpense = '$28,400';

// ─── Revenue Comparison (Bar) ────────────────────────────────────────────────
export const revenueData = [
  { month: 'Jan', current: 4200, last: 3800 },
  { month: 'Feb', current: 5100, last: 4600 },
  { month: 'Mar', current: 4700, last: 5000 },
  { month: 'Apr', current: 6200, last: 5400 },
  { month: 'May', current: 5800, last: 5100 },
  { month: 'Jun', current: 7100, last: 6200 },
];

// ─── Patients Overview ────────────────────────────────────────────────────────
export const patientsBreakdown = {
  newPatients:       { count: 184, percent: 32 },
  returningPatients: { count: 391, percent: 68 },
  totalThisMonth:    575,
  growth:            '+14%',
};

// ─── Procedures This Week ─────────────────────────────────────────────────────
export const procedureData = [
  { name: 'Routine Cleaning', count: 48, percent: 36, color: '#1B6B50' },
  { name: 'Composite Filling', count: 31, percent: 23, color: '#0D9488' },
  { name: 'Tooth Extraction', count: 22, percent: 17, color: '#D97706' },
  { name: 'Root Canal',       count: 18, percent: 14, color: '#DC2626' },
  { name: 'Teeth Whitening',  count: 13, percent: 10, color: '#16A34A' },
];

// ─── Stock / Inventory Alerts ─────────────────────────────────────────────────
export const stockSummary = {
  assetValue:   '$12,840',
  productCount: 148,
  inStock:      72,
  lowStock:     18,
  outOfStock:   10,
};

export const lowStockItems = [
  { id: 1, name: 'Dental Gloves (M)',     qty: 12, minLevel: 25, unit: 'boxes',    status: 'low' },
  { id: 2, name: 'Composite Resin A2',    qty: 4,  minLevel: 15, unit: 'syringes', status: 'critical' },
  { id: 3, name: 'Anesthetic Carpules',   qty: 8,  minLevel: 20, unit: 'boxes',    status: 'low' },
  { id: 4, name: 'Sterilization Pouches', qty: 0,  minLevel: 10, unit: 'rolls',    status: 'out' },
];

// ─── Today's Appointments ─────────────────────────────────────────────────────
export const upcomingAppointments = [
  {
    id: 1,
    patient: 'Emily Carter',
    doctor: 'Dr. Kim',
    time: '09:00 AM',
    treatment: 'Routine Cleaning',
    status: 'Completed',
    avatar: 'EC',
    color: '#1B6B50',
  },
  {
    id: 2,
    patient: 'Marcus Johnson',
    doctor: 'Dr. Patel',
    time: '10:30 AM',
    treatment: 'Root Canal',
    status: 'Confirmed',
    avatar: 'MJ',
    color: '#0D9488',
  },
  {
    id: 3,
    patient: 'Sophia Lee',
    doctor: 'Dr. Kim',
    time: '11:15 AM',
    treatment: 'Teeth Whitening',
    status: 'Waiting',
    avatar: 'SL',
    color: '#D97706',
  },
  {
    id: 4,
    patient: 'Daniel Brown',
    doctor: 'Dr. Nguyen',
    time: '01:00 PM',
    treatment: 'Tooth Extraction',
    status: 'Confirmed',
    avatar: 'DB',
    color: '#16A34A',
  },
  {
    id: 5,
    patient: 'Aisha Patel',
    doctor: 'Dr. Patel',
    time: '02:30 PM',
    treatment: 'Composite Filling',
    status: 'Cancelled',
    avatar: 'AP',
    color: '#DC2626',
  },
];
