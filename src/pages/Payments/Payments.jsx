import { useState, useMemo } from 'react';
import {
  FiPlus,
  FiSearch,
  FiDollarSign,
  FiClock,
  FiCalendar,
  FiCreditCard,
  FiEye,
  FiPrinter,
  FiTrash2,
} from 'react-icons/fi';
import Modal from '../../components/Modal/Modal';
import { initialPayments, PAYMENT_METHODS } from '../../data/paymentsData';
import { initialInvoices, reconcileInvoicesWithPayments } from '../../data/invoicesData';
import { getLocalTodayStr } from '../../data/appointmentsData';
import { useLocalStorageState, printHtmlDocument, getNextPrefixedId } from '../../utils/storage';
import '../../styles/management.css';
import '../../styles/billing.css';

function buildPrintableReceiptHtml(pay) {
  return `
    <div class="sheet-header">
      <div>
        <div class="clinic">DentaCare Dental Clinic</div>
        <div class="muted">1200 Health Plaza, Seattle, WA · (555) 100-2000</div>
      </div>
      <div style="text-align:right">
        <div style="font-size:18px;font-weight:700;">PAYMENT RECEIPT</div>
        <div class="muted">Receipt #${pay.id} · Date: ${pay.paymentDate}</div>
        <div style="margin-top:4px;"><span class="badge">${pay.status}</span></div>
      </div>
    </div>
    <div class="grid">
      <div>
        <div class="muted">RECEIVED FROM</div>
        <div><strong>${pay.patientName}</strong> (${pay.patientId})</div>
      </div>
      <div>
        <div class="muted">INVOICE REFERENCE</div>
        <div><strong>${pay.invoiceId}</strong></div>
      </div>
    </div>
    <table>
      <thead>
        <tr><th>Payment Date</th><th>Payment Method</th><th>Status</th><th>Amount Paid</th></tr>
      </thead>
      <tbody>
        <tr>
          <td>${pay.paymentDate}</td>
          <td>${pay.method}</td>
          <td>${pay.status}</td>
          <td><strong>$${Number(pay.amount).toFixed(2)}</strong></td>
        </tr>
      </tbody>
    </table>
    ${pay.notes ? `<p class="muted" style="margin-top:16px;">Notes: ${pay.notes}</p>` : ''}
  `;
}

export default function Payments() {
  const [payments, setPayments] = useLocalStorageState(
    'dentacare_payments_v1',
    initialPayments
  );
  const [rawInvoices, setRawInvoices] = useLocalStorageState(
    'dentacare_invoices_v1',
    initialInvoices
  );

  const invoices = useMemo(
    () => reconcileInvoicesWithPayments(rawInvoices, payments),
    [rawInvoices, payments]
  );

  const openInvoices = useMemo(
    () => invoices.filter((inv) => inv.balance > 0),
    [invoices]
  );

  // Search & Filters
  const [search, setSearch] = useState('');
  const [methodFilter, setMethodFilter] = useState('All');

  // Modals
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState({
    id: '',
    invoiceId: '',
    paymentDate: getLocalTodayStr(),
    amount: '',
    method: PAYMENT_METHODS[0],
    notes: '',
  });
  const [errors, setErrors] = useState({});
  const [detailPayment, setDetailPayment] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const todayStr = getLocalTodayStr();

  // 4 Dynamic KPI Cards
  const stats = useMemo(() => {
    const totalCollected = payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
    const pendingAmount = invoices.reduce((sum, inv) => sum + Number(inv.balance || 0), 0);
    const todayCollected = payments
      .filter((p) => p.paymentDate === todayStr)
      .reduce((sum, p) => sum + Number(p.amount || 0), 0);
    return {
      totalCollected,
      pendingAmount,
      todayCollected,
      transactions: payments.length,
    };
  }, [payments, invoices, todayStr]);

  // Filtered Payment History
  const filteredPayments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...payments]
      .filter((p) => {
        const matchesSearch =
          !q ||
          p.id.toLowerCase().includes(q) ||
          p.invoiceId.toLowerCase().includes(q) ||
          p.patientName.toLowerCase().includes(q);
        const matchesMethod = methodFilter === 'All' || p.method === methodFilter;
        return matchesSearch && matchesMethod;
      })
      .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate));
  }, [payments, search, methodFilter]);

  const hasActiveFilters = search !== '' || methodFilter !== 'All';

  const clearFilters = () => {
    setSearch('');
    setMethodFilter('All');
  };

  const selectedInvoice = useMemo(
    () => invoices.find((inv) => inv.id === form.invoiceId) || null,
    [invoices, form.invoiceId]
  );

  // Open Record Payment Modal
  const openRecordModal = () => {
    const firstOpen = openInvoices[0];
    setForm({
      id: getNextPrefixedId(payments, 'PAY', 701),
      invoiceId: firstOpen?.id || '',
      paymentDate: todayStr,
      amount: firstOpen ? String(firstOpen.balance) : '',
      method: PAYMENT_METHODS[0],
      notes: '',
    });
    setErrors({});
    setFormOpen(true);
  };

  const handleInvoiceSelect = (invId) => {
    const inv = invoices.find((i) => i.id === invId);
    setForm((prev) => ({
      ...prev,
      invoiceId: invId,
      amount: inv ? String(inv.balance) : '',
    }));
  };

  const validateForm = () => {
    const next = {};
    if (!form.id.trim()) {
      next.id = 'Payment ID is required.';
    } else if (payments.some((p) => p.id.toLowerCase() === form.id.trim().toLowerCase())) {
      next.id = 'Payment ID already exists.';
    }

    if (!selectedInvoice) {
      next.invoiceId = 'Please select an invoice with an outstanding balance.';
    }

    if (!form.paymentDate) next.paymentDate = 'Payment date is required.';

    const amt = Number(form.amount);
    if (form.amount === '' || Number.isNaN(amt) || amt <= 0) {
      next.amount = 'Payment amount must be greater than $0.';
    } else if (selectedInvoice && amt > selectedInvoice.balance) {
      next.amount = `Amount cannot exceed outstanding balance ($${selectedInvoice.balance.toFixed(2)}).`;
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSavePayment = (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    const newPayment = {
      id: form.id.trim(),
      invoiceId: selectedInvoice.id,
      patientId: selectedInvoice.patientId,
      patientName: selectedInvoice.patientName,
      paymentDate: form.paymentDate,
      amount: Number(Number(form.amount).toFixed(2)),
      method: form.method,
      status: 'Completed',
      notes: form.notes.trim(),
    };

    const nextPayments = [newPayment, ...payments];
    setPayments(nextPayments);
    setRawInvoices((prev) => reconcileInvoicesWithPayments(prev, nextPayments));
    setFormOpen(false);
  };

  const handleDeleteConfirm = () => {
    if (!deleteTarget) return;
    const nextPayments = payments.filter((p) => p.id !== deleteTarget.id);
    setPayments(nextPayments);
    setRawInvoices((prev) => reconcileInvoicesWithPayments(prev, nextPayments));
    setDeleteTarget(null);
  };

  const handlePrintReceipt = (pay) => {
    printHtmlDocument(`Receipt ${pay.id}`, buildPrintableReceiptHtml(pay));
  };

  return (
    <div className="mgmt-page">
      {/* Header */}
      <div className="mgmt-header">
        <div>
          <h1 className="mgmt-title">Payments</h1>
          <p className="mgmt-subtitle">Track and manage patient payments.</p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={openRecordModal}
          disabled={openInvoices.length === 0}
        >
          <FiPlus size={16} /> Record Payment
        </button>
      </div>

      {/* 4 Dynamic KPI Cards */}
      <div className="mgmt-stats-grid">
        <div className="card mgmt-stat-card">
          <div className="mgmt-stat-icon" style={{ background: 'rgba(22, 163, 74, 0.10)', color: '#16A34A' }}>
            <FiDollarSign />
          </div>
          <div>
            <div className="mgmt-stat-label">Total Collected</div>
            <div className="mgmt-stat-value">${stats.totalCollected.toLocaleString()}</div>
          </div>
        </div>

        <div className="card mgmt-stat-card">
          <div className="mgmt-stat-icon" style={{ background: 'rgba(217, 119, 6, 0.10)', color: '#D97706' }}>
            <FiClock />
          </div>
          <div>
            <div className="mgmt-stat-label">Pending Amount</div>
            <div className="mgmt-stat-value">${stats.pendingAmount.toLocaleString()}</div>
          </div>
        </div>

        <div className="card mgmt-stat-card">
          <div className="mgmt-stat-icon" style={{ background: 'rgba(27, 107, 80, 0.10)', color: '#1B6B50' }}>
            <FiCalendar />
          </div>
          <div>
            <div className="mgmt-stat-label">Today's Collections</div>
            <div className="mgmt-stat-value">${stats.todayCollected.toLocaleString()}</div>
          </div>
        </div>

        <div className="card mgmt-stat-card">
          <div className="mgmt-stat-icon" style={{ background: 'rgba(13, 148, 136, 0.10)', color: '#0D9488' }}>
            <FiCreditCard />
          </div>
          <div>
            <div className="mgmt-stat-label">Total Transactions</div>
            <div className="mgmt-stat-value">{stats.transactions}</div>
          </div>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="card mgmt-toolbar">
        <div className="mgmt-search">
          <FiSearch className="mgmt-search-icon" size={15} />
          <input
            type="text"
            className="mgmt-search-input"
            placeholder="Search by payment ID, invoice ID, or patient..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search payments"
          />
        </div>

        <select
          className="mgmt-filter-select"
          value={methodFilter}
          onChange={(e) => setMethodFilter(e.target.value)}
          aria-label="Filter by payment method"
        >
          <option value="All">All Methods</option>
          {PAYMENT_METHODS.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>

        {hasActiveFilters && (
          <button type="button" className="btn btn-ghost" onClick={clearFilters}>
            Clear Filters
          </button>
        )}
      </div>

      {/* Payment History Table */}
      <div className="card mgmt-table-card">
        {filteredPayments.length === 0 ? (
          <div className="mgmt-empty">No payments match your search or filter criteria.</div>
        ) : (
          <div className="mgmt-table-wrap">
            <table className="mgmt-table">
              <thead>
                <tr>
                  <th>Payment ID</th>
                  <th>Invoice ID</th>
                  <th>Patient</th>
                  <th>Payment Date</th>
                  <th>Amount</th>
                  <th>Payment Method</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredPayments.map((pay) => (
                  <tr key={pay.id}>
                    <td>
                      <span className="mgmt-id-badge">{pay.id}</span>
                    </td>
                    <td>
                      <span className="mgmt-id-badge">{pay.invoiceId}</span>
                    </td>
                    <td>
                      <div className="mgmt-person-name">{pay.patientName}</div>
                      <div className="mgmt-person-sub">{pay.patientId}</div>
                    </td>
                    <td>{pay.paymentDate}</td>
                    <td><strong>${Number(pay.amount).toFixed(2)}</strong></td>
                    <td>{pay.method}</td>
                    <td>
                      <span className="mgmt-status green">{pay.status}</span>
                    </td>
                    <td>
                      <div className="mgmt-actions">
                        <button
                          type="button"
                          className="mgmt-action-btn"
                          title="View Payment Details"
                          aria-label={`View payment ${pay.id}`}
                          onClick={() => setDetailPayment(pay)}
                        >
                          <FiEye size={14} />
                        </button>
                        <button
                          type="button"
                          className="mgmt-action-btn"
                          title="Print Receipt"
                          aria-label={`Print receipt ${pay.id}`}
                          onClick={() => handlePrintReceipt(pay)}
                        >
                          <FiPrinter size={14} />
                        </button>
                        <button
                          type="button"
                          className="mgmt-action-btn danger"
                          title="Delete Payment"
                          aria-label={`Delete payment ${pay.id}`}
                          onClick={() => setDeleteTarget(pay)}
                        >
                          <FiTrash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Record Payment Modal */}
      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title="Record Payment"
        subtitle="Apply a full or partial payment to an outstanding invoice"
        size="md"
      >
        <form onSubmit={handleSavePayment} noValidate>
          <div className="mgmt-form-grid">
            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="pay-id">Payment ID *</label>
              <input
                id="pay-id"
                type="text"
                className={`mgmt-form-input${errors.id ? ' error' : ''}`}
                value={form.id}
                onChange={(e) => setForm({ ...form, id: e.target.value })}
              />
              {errors.id && <span className="mgmt-form-error">{errors.id}</span>}
            </div>

            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="pay-date">Payment Date *</label>
              <input
                id="pay-date"
                type="date"
                className={`mgmt-form-input${errors.paymentDate ? ' error' : ''}`}
                value={form.paymentDate}
                onChange={(e) => setForm({ ...form, paymentDate: e.target.value })}
              />
              {errors.paymentDate && <span className="mgmt-form-error">{errors.paymentDate}</span>}
            </div>

            <div className="mgmt-form-field full">
              <label className="mgmt-form-label" htmlFor="pay-inv">Invoice *</label>
              <select
                id="pay-inv"
                className={`mgmt-form-select${errors.invoiceId ? ' error' : ''}`}
                value={form.invoiceId}
                onChange={(e) => handleInvoiceSelect(e.target.value)}
              >
                <option value="">Select outstanding invoice...</option>
                {openInvoices.map((inv) => (
                  <option key={inv.id} value={inv.id}>
                    {inv.id} — {inv.patientName} (Balance: ${inv.balance.toFixed(2)})
                  </option>
                ))}
              </select>
              {errors.invoiceId && <span className="mgmt-form-error">{errors.invoiceId}</span>}
            </div>

            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="pay-patient">Patient</label>
              <input
                id="pay-patient"
                type="text"
                className="mgmt-form-input"
                value={selectedInvoice ? `${selectedInvoice.patientName} (${selectedInvoice.patientId})` : ''}
                disabled
              />
            </div>

            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="pay-method">Payment Method</label>
              <select
                id="pay-method"
                className="mgmt-form-select"
                value={form.method}
                onChange={(e) => setForm({ ...form, method: e.target.value })}
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div className="mgmt-form-field full">
              <label className="mgmt-form-label" htmlFor="pay-amount">
                Amount ($) * {selectedInvoice ? `(Max $${selectedInvoice.balance.toFixed(2)})` : ''}
              </label>
              <input
                id="pay-amount"
                type="number"
                min="0.01"
                step="0.01"
                className={`mgmt-form-input${errors.amount ? ' error' : ''}`}
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
              />
              {errors.amount && <span className="mgmt-form-error">{errors.amount}</span>}
            </div>

            <div className="mgmt-form-field full">
              <label className="mgmt-form-label" htmlFor="pay-notes">Notes</label>
              <textarea
                id="pay-notes"
                rows={2}
                className="mgmt-form-textarea"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Transaction reference or receipt notes..."
              />
            </div>
          </div>

          <div className="mgmt-modal-footer">
            <button type="button" className="btn btn-ghost" onClick={() => setFormOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Save Payment
            </button>
          </div>
        </form>
      </Modal>

      {/* View Payment Details / Printable Receipt Modal */}
      <Modal
        isOpen={Boolean(detailPayment)}
        onClose={() => setDetailPayment(null)}
        title={detailPayment ? `Payment ${detailPayment.id}` : 'Payment Details'}
        subtitle={detailPayment ? `Invoice ${detailPayment.invoiceId} · ${detailPayment.paymentDate}` : ''}
        size="md"
      >
        {detailPayment && (
          <div>
            <div className="print-sheet">
              <div className="print-sheet-header">
                <div>
                  <div className="print-clinic-name">DentaCare Dental Clinic</div>
                  <div className="print-clinic-sub">Payment Receipt</div>
                </div>
                <div className="print-meta-right">
                  <div><strong>{detailPayment.id}</strong></div>
                  <span className="mgmt-status green">{detailPayment.status}</span>
                </div>
              </div>

              <div className="detail-grid">
                <div>
                  <div className="detail-item-label">Patient</div>
                  <div className="detail-item-value">
                    {detailPayment.patientName} ({detailPayment.patientId})
                  </div>
                </div>
                <div>
                  <div className="detail-item-label">Invoice ID</div>
                  <div className="detail-item-value">{detailPayment.invoiceId}</div>
                </div>
                <div>
                  <div className="detail-item-label">Amount Paid</div>
                  <div className="detail-item-value">${Number(detailPayment.amount).toFixed(2)}</div>
                </div>
                <div>
                  <div className="detail-item-label">Payment Method</div>
                  <div className="detail-item-value">{detailPayment.method}</div>
                </div>
              </div>

              {detailPayment.notes && (
                <div className="detail-notes" style={{ marginTop: 12 }}>
                  {detailPayment.notes}
                </div>
              )}
            </div>

            <div className="mgmt-modal-footer">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setDetailPayment(null)}
              >
                Close
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => handlePrintReceipt(detailPayment)}
              >
                <FiPrinter size={15} /> Print Receipt
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Payment Confirmation Modal */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Payment"
        subtitle="The linked invoice balance and status will be recalculated."
        size="sm"
      >
        <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
          Are you sure you want to remove payment <strong>{deleteTarget?.id}</strong> ($
          {Number(deleteTarget?.amount || 0).toFixed(2)})?
        </p>
        <div className="mgmt-modal-footer">
          <button type="button" className="btn btn-ghost" onClick={() => setDeleteTarget(null)}>
            Cancel
          </button>
          <button type="button" className="btn btn-danger" onClick={handleDeleteConfirm}>
            Delete Payment
          </button>
        </div>
      </Modal>
    </div>
  );
}
