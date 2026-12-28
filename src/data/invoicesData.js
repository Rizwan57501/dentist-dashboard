import { getLocalTodayStr, toLocalDateStr } from './appointmentsData';

function offsetDateStr(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return toLocalDateStr(d);
}

export function computeInvoiceTotals(items = [], discount = 0, taxRate = 0) {
  const subtotal = items.reduce((sum, item) => {
    const qty = Math.max(0, Number(item.quantity) || 0);
    const price = Math.max(0, Number(item.unitPrice) || 0);
    return sum + qty * price;
  }, 0);

  const safeDiscount = Math.min(Math.max(0, Number(discount) || 0), subtotal);
  const taxable = Math.max(0, subtotal - safeDiscount);
  const safeTaxRate = Math.max(0, Number(taxRate) || 0);
  const taxAmount = Number(((taxable * safeTaxRate) / 100).toFixed(2));
  const totalAmount = Number((taxable + taxAmount).toFixed(2));

  return {
    subtotal: Number(subtotal.toFixed(2)),
    discount: Number(safeDiscount.toFixed(2)),
    taxRate: safeTaxRate,
    taxAmount,
    totalAmount,
  };
}

export function deriveInvoiceStatus(totalAmount, paidAmount, dueDate) {
  const balance = Math.max(0, Number((totalAmount - paidAmount).toFixed(2)));
  if (totalAmount > 0 && balance <= 0) return 'Paid';
  if (paidAmount > 0 && balance > 0) return 'Partially Paid';
  if (dueDate && dueDate < getLocalTodayStr()) return 'Overdue';
  return 'Pending';
}

export function reconcileInvoicesWithPayments(invoices, payments) {
  const paidByInvoice = {};
  payments.forEach((p) => {
    if (p.status !== 'Voided') {
      paidByInvoice[p.invoiceId] = (paidByInvoice[p.invoiceId] || 0) + Number(p.amount || 0);
    }
  });

  return invoices.map((inv) => {
    const paidAmount = Number((paidByInvoice[inv.id] || 0).toFixed(2));
    const balance = Math.max(0, Number((inv.totalAmount - paidAmount).toFixed(2)));
    const status = deriveInvoiceStatus(inv.totalAmount, paidAmount, inv.dueDate);
    return {
      ...inv,
      paidAmount,
      balance,
      status,
    };
  });
}

export const initialInvoices = [
  {
    id: 'INV-501',
    patientId: 'PT-1001',
    patientName: 'Emily Carter',
    patientPhone: '(555) 234-8910',
    patientEmail: 'emily.carter@example.com',
    appointmentId: 'APT-301',
    issueDate: offsetDateStr(-4),
    dueDate: offsetDateStr(10),
    items: [
      { id: 1, treatmentName: 'Routine Cleaning', quantity: 1, unitPrice: 120 },
    ],
    subtotal: 120,
    discount: 0,
    taxRate: 0,
    taxAmount: 0,
    totalAmount: 120,
    paidAmount: 120,
    balance: 0,
    status: 'Paid',
    notes: 'Paid in full after prophylaxis visit.',
  },
  {
    id: 'INV-502',
    patientId: 'PT-1002',
    patientName: 'Marcus Johnson',
    patientPhone: '(555) 398-4421',
    patientEmail: 'marcus.j@example.com',
    appointmentId: 'APT-302',
    issueDate: offsetDateStr(-2),
    dueDate: offsetDateStr(12),
    items: [
      { id: 1, treatmentName: 'Root Canal Therapy', quantity: 1, unitPrice: 850 },
      { id: 2, treatmentName: 'Dental Checkup & X-Ray', quantity: 1, unitPrice: 95 },
    ],
    subtotal: 945,
    discount: 0,
    taxRate: 0,
    taxAmount: 0,
    totalAmount: 945,
    paidAmount: 500,
    balance: 445,
    status: 'Partially Paid',
    notes: 'Initial deposit received; remaining balance due upon crown seating.',
  },
  {
    id: 'INV-503',
    patientId: 'PT-1003',
    patientName: 'Sophia Lee',
    patientPhone: '(555) 612-7734',
    patientEmail: 'sophia.lee@example.com',
    appointmentId: 'APT-303',
    issueDate: offsetDateStr(0),
    dueDate: offsetDateStr(14),
    items: [
      { id: 1, treatmentName: 'Teeth Whitening', quantity: 1, unitPrice: 390 },
    ],
    subtotal: 390,
    discount: 30,
    taxRate: 0,
    taxAmount: 0,
    totalAmount: 360,
    paidAmount: 0,
    balance: 360,
    status: 'Pending',
    notes: 'New patient cosmetic discount applied.',
  },
  {
    id: 'INV-504',
    patientId: 'PT-1004',
    patientName: 'Daniel Brown',
    patientPhone: '(555) 847-1903',
    patientEmail: 'd.brown@example.com',
    appointmentId: 'APT-304',
    issueDate: offsetDateStr(-20),
    dueDate: offsetDateStr(-5),
    items: [
      { id: 1, treatmentName: 'Tooth Extraction', quantity: 1, unitPrice: 260 },
    ],
    subtotal: 260,
    discount: 0,
    taxRate: 0,
    taxAmount: 0,
    totalAmount: 260,
    paidAmount: 0,
    balance: 260,
    status: 'Overdue',
    notes: 'Reminder sent for surgical extraction balance.',
  },
  {
    id: 'INV-505',
    patientId: 'PT-1005',
    patientName: 'Aisha Patel',
    patientPhone: '(555) 720-3358',
    patientEmail: 'aisha.patel@example.com',
    appointmentId: 'APT-305',
    issueDate: offsetDateStr(-1),
    dueDate: offsetDateStr(13),
    items: [
      { id: 1, treatmentName: 'Composite Filling', quantity: 1, unitPrice: 185 },
    ],
    subtotal: 185,
    discount: 0,
    taxRate: 0,
    taxAmount: 0,
    totalAmount: 185,
    paidAmount: 185,
    balance: 0,
    status: 'Paid',
    notes: 'Settled at front desk.',
  },
];
