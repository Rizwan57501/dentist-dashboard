import { useState, useMemo } from 'react';
import {
  FiPlus,
  FiSearch,
  FiFileText,
  FiCheckCircle,
  FiClock,
  FiAlertCircle,
  FiEye,
  FiEdit2,
  FiPrinter,
  FiTrash2,
} from 'react-icons/fi';
import Modal from '../../components/Modal/Modal';
import {
  initialInvoices,
  computeInvoiceTotals,
  deriveInvoiceStatus,
  reconcileInvoicesWithPayments,
} from '../../data/invoicesData';
import { initialPayments } from '../../data/paymentsData';
import { initialPatients } from '../../data/patientsData';
import { initialAppointments, getLocalTodayStr } from '../../data/appointmentsData';
import { initialTreatments } from '../../data/treatmentsData';
import {
  useLocalStorageState,
  readStoredData,
  printHtmlDocument,
  getNextPrefixedId,
} from '../../utils/storage';
import '../../styles/management.css';
import '../../styles/billing.css';

const STATUS_BADGE = {
  Paid:             'green',
  'Partially Paid': 'teal',
  Pending:          'amber',
  Overdue:          'red',
};

function buildPrintableInvoiceHtml(inv) {
  const rows = inv.items
    .map(
      (it) => `
      <tr>
        <td>${it.treatmentName}</td>
        <td>${it.quantity}</td>
        <td>$${Number(it.unitPrice).toFixed(2)}</td>
        <td>$${(Number(it.quantity) * Number(it.unitPrice)).toFixed(2)}</td>
      </tr>`
    )
    .join('');

  return `
    <div class="sheet-header">
      <div>
        <div class="clinic">DentaCare Dental Clinic</div>
        <div class="muted">1200 Health Plaza, Seattle, WA · (555) 100-2000</div>
      </div>
      <div style="text-align:right">
        <div style="font-size:18px;font-weight:700;">INVOICE ${inv.id}</div>
        <div class="muted">Issued: ${inv.issueDate} · Due: ${inv.dueDate}</div>
        <div style="margin-top:4px;"><span class="badge">${inv.status}</span></div>
      </div>
    </div>
    <div class="grid">
      <div>
        <div class="muted">BILLED TO</div>
        <div><strong>${inv.patientName}</strong> (${inv.patientId})</div>
        <div class="muted">${inv.patientPhone || ''} ${inv.patientEmail ? '· ' + inv.patientEmail : ''}</div>
      </div>
      <div>
        <div class="muted">APPOINTMENT REF</div>
        <div>${inv.appointmentId || 'N/A'}</div>
      </div>
    </div>
    <table>
      <thead>
        <tr><th>Treatment / Service</th><th>Qty</th><th>Unit Price</th><th>Line Total</th></tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
    <div class="totals">
      <div class="total-row"><span>Subtotal</span><span>$${inv.subtotal.toFixed(2)}</span></div>
      <div class="total-row"><span>Discount</span><span>-$${inv.discount.toFixed(2)}</span></div>
      <div class="total-row"><span>Tax (${inv.taxRate}%)</span><span>$${inv.taxAmount.toFixed(2)}</span></div>
      <div class="total-row total-final"><span>Total Amount</span><span>$${inv.totalAmount.toFixed(2)}</span></div>
      <div class="total-row"><span>Paid Amount</span><span>$${inv.paidAmount.toFixed(2)}</span></div>
      <div class="total-row total-final"><span>Remaining Balance</span><span>$${inv.balance.toFixed(2)}</span></div>
    </div>
    ${inv.notes ? `<p class="muted" style="margin-top:20px;">Notes: ${inv.notes}</p>` : ''}
  `;
}

export default function Invoices() {
  const [rawInvoices, setRawInvoices] = useLocalStorageState(
    'dentacare_invoices_v1',
    initialInvoices
  );
  const payments = useMemo(
    () => readStoredData('dentacare_payments_v1', initialPayments),
    []
  );
  const patients = useMemo(
    () => readStoredData('dentacare_patients_v1', initialPatients),
    []
  );
  const appointments = useMemo(
    () => readStoredData('dentacare_appointments_v1', initialAppointments),
    []
  );
  const treatments = useMemo(
    () => readStoredData('dentacare_treatments_v1', initialTreatments),
    []
  );

  // Reconcile paidAmount/balance/status with recorded payments
  const invoices = useMemo(
    () => reconcileInvoicesWithPayments(rawInvoices, payments),
    [rawInvoices, payments]
  );

  // Search & Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  // Modals
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    id: '',
    patientId: '',
    appointmentId: '',
    issueDate: getLocalTodayStr(),
    dueDate: getLocalTodayStr(),
    items: [{ id: 1, treatmentName: '', quantity: 1, unitPrice: 0 }],
    discount: '0',
    taxRate: '0',
    notes: '',
  });
  const [errors, setErrors] = useState({});
  const [detailInvoice, setDetailInvoice] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  // KPIs
  const stats = useMemo(() => ({
    total: invoices.length,
    paid: invoices.filter((i) => i.status === 'Paid').length,
    pending: invoices.filter((i) => i.status === 'Pending' || i.status === 'Partially Paid').length,
    overdue: invoices.filter((i) => i.status === 'Overdue').length,
  }), [invoices]);

  // Filtered Invoices
  const filteredInvoices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return invoices.filter((inv) => {
      const matchesSearch =
        !q ||
        inv.id.toLowerCase().includes(q) ||
        inv.patientName.toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'All' || inv.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [invoices, search, statusFilter]);

  const hasActiveFilters = search !== '' || statusFilter !== 'All';

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('All');
  };

  // Live totals for form
  const formTotals = useMemo(
    () => computeInvoiceTotals(form.items, form.discount, form.taxRate),
    [form.items, form.discount, form.taxRate]
  );

  const existingPaidForEdit = useMemo(() => {
    if (!editingId) return 0;
    const found = invoices.find((i) => i.id === editingId);
    return found ? found.paidAmount : 0;
  }, [editingId, invoices]);

  const activeTreatments = useMemo(
    () => treatments.filter((t) => t.status === 'Active'),
    [treatments]
  );

  // Open Create / Edit
  const openCreateModal = () => {
    const defaultTrt = activeTreatments[0] || treatments[0];
    setEditingId(null);
    setForm({
      id: getNextPrefixedId(rawInvoices, 'INV', 501),
      patientId: patients[0]?.id || '',
      appointmentId: '',
      issueDate: getLocalTodayStr(),
      dueDate: getLocalTodayStr(),
      items: [
        {
          id: Date.now(),
          treatmentName: defaultTrt?.name || '',
          quantity: 1,
          unitPrice: defaultTrt?.price ?? 0,
        },
      ],
      discount: '0',
      taxRate: '0',
      notes: '',
    });
    setErrors({});
    setFormOpen(true);
  };

  const openEditModal = (inv) => {
    setEditingId(inv.id);
    setForm({
      id: inv.id,
      patientId: inv.patientId,
      appointmentId: inv.appointmentId || '',
      issueDate: inv.issueDate,
      dueDate: inv.dueDate,
      items: inv.items.map((it) => ({ ...it })),
      discount: String(inv.discount ?? 0),
      taxRate: String(inv.taxRate ?? 0),
      notes: inv.notes || '',
    });
    setErrors({});
    setFormOpen(true);
  };

  // Line Item Helpers
  const addLineItem = () => {
    const defaultTrt = activeTreatments[0] || treatments[0];
    setForm((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          id: Date.now(),
          treatmentName: defaultTrt?.name || '',
          quantity: 1,
          unitPrice: defaultTrt?.price ?? 0,
        },
      ],
    }));
  };

  const removeLineItem = (itemId) => {
    setForm((prev) => ({
      ...prev,
      items: prev.items.filter((it) => it.id !== itemId),
    }));
  };

  const updateLineItem = (itemId, field, value) => {
    setForm((prev) => ({
      ...prev,
      items: prev.items.map((it) => {
        if (it.id !== itemId) return it;
        if (field === 'treatmentName') {
          const matched = treatments.find((t) => t.name === value);
          return {
            ...it,
            treatmentName: value,
            unitPrice: matched ? matched.price : it.unitPrice,
          };
        }
        return { ...it, [field]: value };
      }),
    }));
  };

  // Validation
  const validateForm = () => {
    const next = {};
    if (!form.id.trim()) {
      next.id = 'Invoice ID is required.';
    } else if (
      !editingId &&
      rawInvoices.some((i) => i.id.toLowerCase() === form.id.trim().toLowerCase())
    ) {
      next.id = 'Invoice ID already exists.';
    }

    if (!form.patientId) next.patientId = 'Please select a patient.';
    if (!form.issueDate) next.issueDate = 'Issue date is required.';
    if (!form.dueDate) {
      next.dueDate = 'Due date is required.';
    } else if (form.issueDate && form.dueDate < form.issueDate) {
      next.dueDate = 'Due date cannot be earlier than issue date.';
    }

    if (form.items.length === 0) {
      next.items = 'Add at least one treatment or service line item.';
    } else {
      const invalidItem = form.items.some(
        (it) =>
          !it.treatmentName.trim() ||
          Number(it.quantity) <= 0 ||
          Number.isNaN(Number(it.quantity)) ||
          Number(it.unitPrice) < 0 ||
          Number.isNaN(Number(it.unitPrice))
      );
      if (invalidItem) {
        next.items = 'Each line item requires a service, positive quantity, and non-negative price.';
      }
    }

    const discNum = Number(form.discount);
    if (Number.isNaN(discNum) || discNum < 0) {
      next.discount = 'Discount cannot be negative.';
    } else if (discNum > formTotals.subtotal) {
      next.discount = 'Discount cannot exceed subtotal.';
    }

    const taxNum = Number(form.taxRate);
    if (Number.isNaN(taxNum) || taxNum < 0) {
      next.taxRate = 'Tax rate cannot be negative.';
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    const patient = patients.find((p) => p.id === form.patientId);
    const existing = editingId ? invoices.find((i) => i.id === editingId) : null;
    const paidAmount = existing ? existing.paidAmount : 0;
    const balance = Math.max(0, Number((formTotals.totalAmount - paidAmount).toFixed(2)));
    const status = deriveInvoiceStatus(formTotals.totalAmount, paidAmount, form.dueDate);

    const record = {
      id: form.id.trim(),
      patientId: patient?.id || existing?.patientId || form.patientId,
      patientName: patient?.fullName || existing?.patientName || 'Unknown Patient',
      patientPhone: patient?.phone || existing?.patientPhone || '',
      patientEmail: patient?.email || existing?.patientEmail || '',
      appointmentId: form.appointmentId,
      issueDate: form.issueDate,
      dueDate: form.dueDate,
      items: form.items.map((it) => ({
        id: it.id,
        treatmentName: it.treatmentName.trim(),
        quantity: Number(it.quantity),
        unitPrice: Number(it.unitPrice),
      })),
      subtotal: formTotals.subtotal,
      discount: formTotals.discount,
      taxRate: formTotals.taxRate,
      taxAmount: formTotals.taxAmount,
      totalAmount: formTotals.totalAmount,
      paidAmount,
      balance,
      status,
      notes: form.notes.trim(),
    };

    if (editingId) {
      setRawInvoices((prev) => prev.map((i) => (i.id === editingId ? record : i)));
    } else {
      setRawInvoices((prev) => [record, ...prev]);
    }
    setFormOpen(false);
  };

  const handleDeleteConfirm = () => {
    if (!deleteTarget) return;
    setRawInvoices((prev) => prev.filter((i) => i.id !== deleteTarget.id));
    setDeleteTarget(null);
  };

  const handlePrint = (inv) => {
    printHtmlDocument(`Invoice ${inv.id}`, buildPrintableInvoiceHtml(inv));
  };

  return (
    <div className="mgmt-page">
      {/* Header */}
      <div className="mgmt-header">
        <div>
          <h1 className="mgmt-title">Invoices</h1>
          <p className="mgmt-subtitle">Manage patient invoices and billing records.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreateModal}>
          <FiPlus size={16} /> Create Invoice
        </button>
      </div>

      {/* 4 KPI Cards */}
      <div className="mgmt-stats-grid">
        <div className="card mgmt-stat-card">
          <div className="mgmt-stat-icon" style={{ background: 'rgba(27, 107, 80, 0.10)', color: '#1B6B50' }}>
            <FiFileText />
          </div>
          <div>
            <div className="mgmt-stat-label">Total Invoices</div>
            <div className="mgmt-stat-value">{stats.total}</div>
          </div>
        </div>

        <div className="card mgmt-stat-card">
          <div className="mgmt-stat-icon" style={{ background: 'rgba(22, 163, 74, 0.10)', color: '#16A34A' }}>
            <FiCheckCircle />
          </div>
          <div>
            <div className="mgmt-stat-label">Paid Invoices</div>
            <div className="mgmt-stat-value">{stats.paid}</div>
          </div>
        </div>

        <div className="card mgmt-stat-card">
          <div className="mgmt-stat-icon" style={{ background: 'rgba(217, 119, 6, 0.10)', color: '#D97706' }}>
            <FiClock />
          </div>
          <div>
            <div className="mgmt-stat-label">Pending Invoices</div>
            <div className="mgmt-stat-value">{stats.pending}</div>
          </div>
        </div>

        <div className="card mgmt-stat-card">
          <div className="mgmt-stat-icon" style={{ background: 'rgba(220, 38, 38, 0.10)', color: '#DC2626' }}>
            <FiAlertCircle />
          </div>
          <div>
            <div className="mgmt-stat-label">Overdue Invoices</div>
            <div className="mgmt-stat-value">{stats.overdue}</div>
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
            placeholder="Search by invoice ID or patient name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search invoices"
          />
        </div>

        <select
          className="mgmt-filter-select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by invoice status"
        >
          <option value="All">All Statuses</option>
          <option value="Paid">Paid</option>
          <option value="Partially Paid">Partially Paid</option>
          <option value="Pending">Pending</option>
          <option value="Overdue">Overdue</option>
        </select>

        {hasActiveFilters && (
          <button type="button" className="btn btn-ghost" onClick={clearFilters}>
            Clear Filters
          </button>
        )}
      </div>

      {/* Invoices Table */}
      <div className="card mgmt-table-card">
        {filteredInvoices.length === 0 ? (
          <div className="mgmt-empty">No invoices match your search or filter criteria.</div>
        ) : (
          <div className="mgmt-table-wrap">
            <table className="mgmt-table">
              <thead>
                <tr>
                  <th>Invoice ID</th>
                  <th>Patient</th>
                  <th>Issue Date</th>
                  <th>Due Date</th>
                  <th>Total Amount</th>
                  <th>Paid Amount</th>
                  <th>Balance</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredInvoices.map((inv) => (
                  <tr key={inv.id}>
                    <td>
                      <span className="mgmt-id-badge">{inv.id}</span>
                    </td>
                    <td>
                      <div className="mgmt-person-name">{inv.patientName}</div>
                      <div className="mgmt-person-sub">{inv.patientId}</div>
                    </td>
                    <td>{inv.issueDate}</td>
                    <td>{inv.dueDate}</td>
                    <td><strong>${inv.totalAmount.toFixed(2)}</strong></td>
                    <td>${inv.paidAmount.toFixed(2)}</td>
                    <td><strong>${inv.balance.toFixed(2)}</strong></td>
                    <td>
                      <span className={`mgmt-status ${STATUS_BADGE[inv.status] || 'muted'}`}>
                        {inv.status}
                      </span>
                    </td>
                    <td>
                      <div className="mgmt-actions">
                        <button
                          type="button"
                          className="mgmt-action-btn"
                          title="View Invoice"
                          aria-label={`View invoice ${inv.id}`}
                          onClick={() => setDetailInvoice(inv)}
                        >
                          <FiEye size={14} />
                        </button>
                        <button
                          type="button"
                          className="mgmt-action-btn"
                          title="Edit Invoice"
                          aria-label={`Edit invoice ${inv.id}`}
                          onClick={() => openEditModal(inv)}
                        >
                          <FiEdit2 size={14} />
                        </button>
                        <button
                          type="button"
                          className="mgmt-action-btn"
                          title="Print Invoice"
                          aria-label={`Print invoice ${inv.id}`}
                          onClick={() => handlePrint(inv)}
                        >
                          <FiPrinter size={14} />
                        </button>
                        <button
                          type="button"
                          className="mgmt-action-btn danger"
                          title="Delete Invoice"
                          aria-label={`Delete invoice ${inv.id}`}
                          onClick={() => setDeleteTarget(inv)}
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

      {/* Create / Edit Invoice Modal */}
      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingId ? `Edit Invoice ${editingId}` : 'Create Invoice'}
        subtitle="Add treatments, calculate totals, and save billing record"
        size="lg"
      >
        <form onSubmit={handleSave} noValidate>
          <div className="mgmt-form-grid">
            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="inv-id">Invoice ID *</label>
              <input
                id="inv-id"
                type="text"
                className={`mgmt-form-input${errors.id ? ' error' : ''}`}
                value={form.id}
                onChange={(e) => setForm({ ...form, id: e.target.value })}
                disabled={Boolean(editingId)}
              />
              {errors.id && <span className="mgmt-form-error">{errors.id}</span>}
            </div>

            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="inv-patient">Patient *</label>
              <select
                id="inv-patient"
                className={`mgmt-form-select${errors.patientId ? ' error' : ''}`}
                value={form.patientId}
                onChange={(e) => setForm({ ...form, patientId: e.target.value })}
              >
                <option value="">Select patient...</option>
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.fullName} ({p.id})
                  </option>
                ))}
              </select>
              {errors.patientId && <span className="mgmt-form-error">{errors.patientId}</span>}
            </div>

            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="inv-appt">Appointment (Optional)</label>
              <select
                id="inv-appt"
                className="mgmt-form-select"
                value={form.appointmentId}
                onChange={(e) => setForm({ ...form, appointmentId: e.target.value })}
              >
                <option value="">None</option>
                {appointments.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.id} — {a.patientName} ({a.treatment})
                  </option>
                ))}
              </select>
            </div>

            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="inv-issue">Invoice Date *</label>
              <input
                id="inv-issue"
                type="date"
                className={`mgmt-form-input${errors.issueDate ? ' error' : ''}`}
                value={form.issueDate}
                onChange={(e) => setForm({ ...form, issueDate: e.target.value })}
              />
              {errors.issueDate && <span className="mgmt-form-error">{errors.issueDate}</span>}
            </div>

            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="inv-due">Due Date *</label>
              <input
                id="inv-due"
                type="date"
                className={`mgmt-form-input${errors.dueDate ? ' error' : ''}`}
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
              />
              {errors.dueDate && <span className="mgmt-form-error">{errors.dueDate}</span>}
            </div>

            <div className="mgmt-form-field full">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="mgmt-form-label">Line Items *</span>
                <button type="button" className="btn btn-ghost" onClick={addLineItem}>
                  <FiPlus size={14} /> Add Line Item
                </button>
              </div>

              <div className="line-items-box">
                {form.items.map((item) => (
                  <div key={item.id} className="line-item-row">
                    <select
                      className="mgmt-form-select"
                      value={item.treatmentName}
                      onChange={(e) => updateLineItem(item.id, 'treatmentName', e.target.value)}
                      aria-label="Treatment or service"
                    >
                      {!treatments.some((t) => t.name === item.treatmentName) && item.treatmentName && (
                        <option value={item.treatmentName}>{item.treatmentName}</option>
                      )}
                      {activeTreatments.map((t) => (
                        <option key={t.id} value={t.name}>
                          {t.name} (${t.price})
                        </option>
                      ))}
                    </select>

                    <input
                      type="number"
                      min="1"
                      className="mgmt-form-input"
                      value={item.quantity}
                      onChange={(e) => updateLineItem(item.id, 'quantity', e.target.value)}
                      aria-label="Quantity"
                      placeholder="Qty"
                    />

                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      className="mgmt-form-input"
                      value={item.unitPrice}
                      onChange={(e) => updateLineItem(item.id, 'unitPrice', e.target.value)}
                      aria-label="Unit Price"
                      placeholder="Price"
                    />

                    <button
                      type="button"
                      className="line-item-remove"
                      onClick={() => removeLineItem(item.id)}
                      disabled={form.items.length <= 1}
                      aria-label="Remove line item"
                    >
                      <FiTrash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
              {errors.items && <span className="mgmt-form-error">{errors.items}</span>}
            </div>

            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="inv-discount">Discount ($)</label>
              <input
                id="inv-discount"
                type="number"
                min="0"
                step="0.01"
                className={`mgmt-form-input${errors.discount ? ' error' : ''}`}
                value={form.discount}
                onChange={(e) => setForm({ ...form, discount: e.target.value })}
              />
              {errors.discount && <span className="mgmt-form-error">{errors.discount}</span>}
            </div>

            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="inv-tax">Tax (%)</label>
              <input
                id="inv-tax"
                type="number"
                min="0"
                step="0.1"
                className={`mgmt-form-input${errors.taxRate ? ' error' : ''}`}
                value={form.taxRate}
                onChange={(e) => setForm({ ...form, taxRate: e.target.value })}
              />
              {errors.taxRate && <span className="mgmt-form-error">{errors.taxRate}</span>}
            </div>

            <div className="mgmt-form-field full">
              <label className="mgmt-form-label" htmlFor="inv-notes">Notes</label>
              <textarea
                id="inv-notes"
                rows={2}
                className="mgmt-form-textarea"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Billing terms or insurance notes..."
              />
            </div>
          </div>

          <div className="invoice-calc-summary">
            <div className="invoice-calc-row">
              <span>Subtotal</span>
              <span>${formTotals.subtotal.toFixed(2)}</span>
            </div>
            <div className="invoice-calc-row">
              <span>Discount</span>
              <span>-${formTotals.discount.toFixed(2)}</span>
            </div>
            <div className="invoice-calc-row">
              <span>Tax ({formTotals.taxRate}%)</span>
              <span>${formTotals.taxAmount.toFixed(2)}</span>
            </div>
            <div className="invoice-calc-row total">
              <span>Total Amount</span>
              <span>${formTotals.totalAmount.toFixed(2)}</span>
            </div>
            {editingId && (
              <div className="invoice-calc-row">
                <span>Paid Amount / Remaining Balance</span>
                <span>
                  ${existingPaidForEdit.toFixed(2)} / $
                  {Math.max(0, formTotals.totalAmount - existingPaidForEdit).toFixed(2)}
                </span>
              </div>
            )}
          </div>

          <div className="mgmt-modal-footer">
            <button type="button" className="btn btn-ghost" onClick={() => setFormOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Save Invoice
            </button>
          </div>
        </form>
      </Modal>

      {/* View / Printable Invoice Modal */}
      <Modal
        isOpen={Boolean(detailInvoice)}
        onClose={() => setDetailInvoice(null)}
        title={detailInvoice ? `Invoice ${detailInvoice.id}` : 'Invoice'}
        subtitle={detailInvoice ? `Issued ${detailInvoice.issueDate} · Due ${detailInvoice.dueDate}` : ''}
        size="lg"
      >
        {detailInvoice && (
          <div>
            <div className="print-sheet">
              <div className="print-sheet-header">
                <div>
                  <div className="print-clinic-name">DentaCare Dental Clinic</div>
                  <div className="print-clinic-sub">1200 Health Plaza, Seattle, WA</div>
                </div>
                <div className="print-meta-right">
                  <div><strong>Invoice {detailInvoice.id}</strong></div>
                  <div>
                    <span className={`mgmt-status ${STATUS_BADGE[detailInvoice.status] || 'muted'}`}>
                      {detailInvoice.status}
                    </span>
                  </div>
                </div>
              </div>

              <div className="detail-grid" style={{ marginBottom: 12 }}>
                <div>
                  <div className="detail-item-label">Billed To</div>
                  <div className="detail-item-value">
                    {detailInvoice.patientName} ({detailInvoice.patientId})
                  </div>
                </div>
                <div>
                  <div className="detail-item-label">Issue / Due Date</div>
                  <div className="detail-item-value">
                    {detailInvoice.issueDate} → {detailInvoice.dueDate}
                  </div>
                </div>
              </div>

              <table className="print-items-table">
                <thead>
                  <tr>
                    <th>Treatment / Service</th>
                    <th>Qty</th>
                    <th>Unit Price</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {detailInvoice.items.map((it) => (
                    <tr key={it.id}>
                      <td>{it.treatmentName}</td>
                      <td>{it.quantity}</td>
                      <td>${Number(it.unitPrice).toFixed(2)}</td>
                      <td>${(Number(it.quantity) * Number(it.unitPrice)).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="invoice-calc-summary">
                <div className="invoice-calc-row">
                  <span>Subtotal</span>
                  <span>${detailInvoice.subtotal.toFixed(2)}</span>
                </div>
                <div className="invoice-calc-row">
                  <span>Discount</span>
                  <span>-${detailInvoice.discount.toFixed(2)}</span>
                </div>
                <div className="invoice-calc-row">
                  <span>Tax ({detailInvoice.taxRate}%)</span>
                  <span>${detailInvoice.taxAmount.toFixed(2)}</span>
                </div>
                <div className="invoice-calc-row total">
                  <span>Total Amount</span>
                  <span>${detailInvoice.totalAmount.toFixed(2)}</span>
                </div>
                <div className="invoice-calc-row">
                  <span>Paid Amount</span>
                  <span>${detailInvoice.paidAmount.toFixed(2)}</span>
                </div>
                <div className="invoice-calc-row total">
                  <span>Remaining Balance</span>
                  <span>${detailInvoice.balance.toFixed(2)}</span>
                </div>
              </div>
            </div>

            <div className="mgmt-modal-footer">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setDetailInvoice(null)}
              >
                Close
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => handlePrint(detailInvoice)}
              >
                <FiPrinter size={15} /> Print Invoice
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Invoice"
        subtitle="Existing payment history will be preserved."
        size="sm"
      >
        <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
          Are you sure you want to delete invoice <strong>{deleteTarget?.id}</strong> for{' '}
          <strong>{deleteTarget?.patientName}</strong>?
        </p>
        <div className="mgmt-modal-footer">
          <button type="button" className="btn btn-ghost" onClick={() => setDeleteTarget(null)}>
            Cancel
          </button>
          <button type="button" className="btn btn-danger" onClick={handleDeleteConfirm}>
            Delete Invoice
          </button>
        </div>
      </Modal>
    </div>
  );
}
