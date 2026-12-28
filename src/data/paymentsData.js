import { toLocalDateStr } from './appointmentsData';

function offsetDateStr(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return toLocalDateStr(d);
}

export const PAYMENT_METHODS = ['Cash', 'Card', 'Bank Transfer', 'Other'];

export const initialPayments = [
  {
    id: 'PAY-701',
    invoiceId: 'INV-501',
    patientId: 'PT-1001',
    patientName: 'Emily Carter',
    paymentDate: offsetDateStr(-4),
    amount: 120,
    method: 'Card',
    status: 'Completed',
    notes: 'Visa ending in 4242.',
  },
  {
    id: 'PAY-702',
    invoiceId: 'INV-502',
    patientId: 'PT-1002',
    patientName: 'Marcus Johnson',
    paymentDate: offsetDateStr(-2),
    amount: 500,
    method: 'Bank Transfer',
    status: 'Completed',
    notes: 'Partial payment for root canal therapy.',
  },
  {
    id: 'PAY-703',
    invoiceId: 'INV-505',
    patientId: 'PT-1005',
    patientName: 'Aisha Patel',
    paymentDate: offsetDateStr(0),
    amount: 185,
    method: 'Cash',
    status: 'Completed',
    notes: 'Paid in full at reception.',
  },
];
