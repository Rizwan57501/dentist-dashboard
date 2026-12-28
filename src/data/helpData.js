export const HELP_CATEGORIES = [
  {
    id: 'getting-started',
    title: 'Getting Started',
    description: 'Set up your clinic profile, preferences, and daily workflow.',
    targetId: 'section-getting-started',
  },
  {
    id: 'patients-doctors',
    title: 'Patients & Doctors',
    description: 'Register patients, manage medical notes, and schedule doctors.',
    targetId: 'section-user-guide',
  },
  {
    id: 'appointments-treatments',
    title: 'Appointments & Treatments',
    description: 'Use the Day/Week/Month calendar and manage dental services.',
    targetId: 'section-user-guide',
  },
  {
    id: 'billing-inventory',
    title: 'Billing, Reports & Stock',
    description: 'Create invoices, record payments, track stock, and export CSVs.',
    targetId: 'section-user-guide',
  },
];

export const GETTING_STARTED_STEPS = [
  {
    step: 1,
    title: 'Configure Clinic & User Profile',
    detail: 'Open Settings from the sidebar to enter your clinic name, address, working hours, and administrator profile.',
    route: '/settings',
    actionLabel: 'Open Settings',
  },
  {
    step: 2,
    title: 'Review Doctors & Active Treatments',
    detail: 'Confirm your clinic doctors’ availability on the Doctors page and verify active dental treatments and pricing.',
    route: '/doctors',
    actionLabel: 'View Doctors',
  },
  {
    step: 3,
    title: 'Register Patients & Book Appointments',
    detail: 'Add patients on the Patients page, then schedule visits in Appointments using the Day, Week, or Month calendar.',
    route: '/appointments',
    actionLabel: 'Open Appointments',
  },
  {
    step: 4,
    title: 'Create Invoices, Record Payments & Back Up Data',
    detail: 'Bill treatments in Invoices, log collections in Payments, monitor stock in Inventory, and export JSON backups in Settings.',
    route: '/invoices',
    actionLabel: 'Go to Invoices',
  },
];

export const FAQ_ITEMS = [
  {
    id: 'faq-dashboard',
    category: 'Dashboard',
    question: 'How are Dashboard overview statistics and charts calculated?',
    answer:
      'The Dashboard Overview displays four KPI cards (Total Patients, Today’s Appointments, Total Revenue, and Pending Payments). Revenue and pending balances reconcile automatically with your recorded invoices and payments in LocalStorage, while Today’s Appointments and Inventory Alerts reflect current local clinic records.',
  },
  {
    id: 'faq-patients',
    category: 'Patients',
    question: 'How do I add, edit, or view a patient’s medical and visit history?',
    answer:
      'Navigate to Patients and click Add Patient to register a new record with required contact and status fields. Use the search bar or status/gender filters to locate any patient, then click the eye icon to inspect personal details, medical notes, appointment history, and treatment history.',
  },
  {
    id: 'faq-doctors',
    category: 'Doctors',
    question: 'How do I manage clinic doctors and their availability status?',
    answer:
      'Open the Doctors page to add or edit doctors, set their specialization, working days, and working hours, and update their status (Available, In Session, or On Leave). You can filter the roster by specialization or availability.',
  },
  {
    id: 'faq-appointments',
    category: 'Appointments',
    question: 'How does appointment scheduling prevent double-booking?',
    answer:
      'When creating or rescheduling an appointment, DentaCare validates that the end time is after the start time, prevents past-date scheduling, and checks whether the selected doctor already has a non-cancelled overlapping appointment on that date.',
  },
  {
    id: 'faq-treatments',
    category: 'Treatments',
    question: 'What happens if I deactivate or delete a treatment?',
    answer:
      'Inactive or deleted treatments cannot be selected when scheduling new appointments. However, existing appointments and historical invoices keep their original treatment names and prices so historical records never break.',
  },
  {
    id: 'faq-invoices',
    category: 'Invoices',
    question: 'How do invoice line items, discounts, and taxes work?',
    answer:
      'In Invoices, click Create Invoice, select a patient, and add one or more treatment line items (unit prices auto-fill from active treatments). Subtotal, discount clamping, tax percentage, total amount, paid amount, and remaining balance are calculated automatically.',
  },
  {
    id: 'faq-payments',
    category: 'Payments',
    question: 'Can I record partial payments and print receipts?',
    answer:
      'Yes. On the Payments page, click Record Payment and choose an invoice with an outstanding balance. Partial and full payments are supported, overpayments above the remaining balance are blocked, and linked invoice statuses update automatically to Paid or Partially Paid. Click the print icon to print a receipt.',
  },
  {
    id: 'faq-messages-notifications',
    category: 'Communication',
    question: 'How do Messages and the Header Notification dropdown stay in sync?',
    answer:
      'Internal messages sent or marked read/unread on the Messages page immediately update the unread message badge in the top Header. Notifications from appointments, payments, patients, and inventory appear in the Header bell dropdown and on the full Notifications page.',
  },
  {
    id: 'faq-inventory',
    category: 'Inventory',
    question: 'How do Stock In, Stock Out, Adjustments, and Purchases affect inventory?',
    answer:
      'Use Stock Operation on the Inventory page to record Stock In, Stock Out (cannot exceed available stock), or Stock Adjustment (physical count). Every change is logged in Stock Movements. Confirming a Purchase Order increases stock once and records movements without duplicating on re-open.',
  },
  {
    id: 'faq-reports',
    category: 'Reports',
    question: 'How do I filter Reports & Analytics and export to CSV?',
    answer:
      'Open Reports and select Today, This Week, This Month, This Year, or a Custom Date Range. All KPIs, financial charts, appointment trends, and treatment summaries update automatically. Click Export CSV to download a properly escaped CSV file, or Print Report for a printable summary.',
  },
  {
    id: 'faq-settings',
    category: 'Settings',
    question: 'How do I back up, restore, or reset local clinic data?',
    answer:
      'Go to Settings → Data Management. Click Export JSON to download a complete backup of all 17 DentaCare LocalStorage datasets. Use Import JSON to validate and restore a backup (your current data is saved to a pre-import snapshot first). Reset Demo Data restores defaults after confirmation.',
  },
];

export const USER_GUIDES = [
  {
    id: 'guide-dashboard',
    module: 'Dashboard Overview',
    route: '/dashboard',
    steps: [
      'Review the four summary KPIs at the top for patients, today’s appointments, collected revenue, and pending balances.',
      'Switch the Patient Arrivals period (Weekly, Monthly, Yearly) or Revenue Comparison window (1m, 3m, 6m).',
      'Check Today’s Appointments and Inventory Alerts at the bottom for immediate clinic priorities.',
    ],
  },
  {
    id: 'guide-patients-doctors',
    module: 'Patients & Doctors',
    route: '/patients',
    steps: [
      'Click Add Patient or Add Doctor to create a new record with validated email and phone details.',
      'Use the search bar and status/specialization dropdowns to filter records.',
      'Click the eye icon to view full details, edit icon to update, or trash icon to delete with confirmation.',
    ],
  },
  {
    id: 'guide-appointments',
    module: 'Appointments Calendar',
    route: '/appointments',
    steps: [
      'Switch between Day, Week, and Month views and use Prev / Today / Next to navigate dates.',
      'Click Add Appointment, choose a patient, doctor, active treatment, date, and time window.',
      'Use inline status selectors, Reschedule, or Cancel actions directly from the appointment table.',
    ],
  },
  {
    id: 'guide-billing',
    module: 'Treatments, Invoices & Payments',
    route: '/invoices',
    steps: [
      'Maintain service pricing and active status on the Treatments page.',
      'Create multi-item invoices on the Invoices page and print formatted patient bills.',
      'Record full or partial payments on the Payments page to automatically update invoice balances and print receipts.',
    ],
  },
  {
    id: 'guide-inventory',
    module: 'Inventory, Suppliers & Purchases',
    route: '/inventory',
    steps: [
      'Track stock levels, low-stock alerts, and expiry tags (Expired / Expiring Soon) in Inventory Items.',
      'Run Stock In, Stock Out, or Stock Adjustment operations and audit every change in Stock Movements.',
      'Manage suppliers and confirm Purchase Orders to automatically restock inventory.',
    ],
  },
  {
    id: 'guide-reports-settings',
    module: 'Reports, Messages & Settings',
    route: '/reports',
    steps: [
      'Analyze clinic performance by date range on Reports and export CSV or printable summaries.',
      'Communicate internally via Messages and review alerts from the Header bell or Notifications page.',
      'Customize clinic info, preferences, notification toggles, and JSON backups in Settings.',
    ],
  },
];

export const HELP_ARTICLES = [
  ...FAQ_ITEMS.map((f) => ({
    id: f.id,
    title: f.question,
    category: f.category,
    summary: f.answer,
    targetId: 'section-faq',
  })),
  ...USER_GUIDES.map((g) => ({
    id: g.id,
    title: `${g.module} — Step-by-Step Guide`,
    category: 'User Guide',
    summary: g.steps.join(' '),
    targetId: 'section-user-guide',
  })),
];

export const SUPPORT_CATEGORIES = [
  'General Question',
  'Appointments & Calendar',
  'Patients & Doctors',
  'Invoices & Payments',
  'Inventory & Suppliers',
  'Reports & Exports',
  'Settings & Data Backup',
];
