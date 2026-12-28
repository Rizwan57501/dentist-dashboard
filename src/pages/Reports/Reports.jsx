import { useState, useEffect, useMemo } from 'react';
import {
  FiDownload,
  FiPrinter,
  FiDollarSign,
  FiCheckCircle,
  FiAlertCircle,
  FiUsers,
  FiCalendar,
  FiAward,
} from 'react-icons/fi';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { initialPatients } from '../../data/patientsData';
import { initialAppointments, getLocalTodayStr } from '../../data/appointmentsData';
import { initialInvoices, reconcileInvoicesWithPayments } from '../../data/invoicesData';
import { initialPayments } from '../../data/paymentsData';
import { initialInventory, initialStockMovements } from '../../data/inventoryData';
import {
  DATE_FILTER_OPTIONS,
  getDateRangeBounds,
  computeOverviewKPIs,
  computeFinancialReport,
  computePatientReport,
  computeAppointmentReport,
  computeTreatmentReport,
  computeInventoryReport,
  generateReportCsv,
} from '../../data/reportsData';
import { readStoredData, printHtmlDocument } from '../../utils/storage';
import '../../styles/management.css';
import './Reports.css';

const ChartTooltip = ({ active, payload, label, prefix = '' }) => {
  if (!active || !payload || !payload.length) return null;
  return (
    <div
      style={{
        background: '#0F2920',
        color: '#FFFFFF',
        borderRadius: 8,
        padding: '8px 12px',
        fontSize: 12,
        lineHeight: 1.6,
        boxShadow: '0 4px 16px rgba(15, 41, 32, 0.2)',
      }}
    >
      {label && <div style={{ color: '#A7C4B9', marginBottom: 2 }}>{label}</div>}
      {payload.map((p) => (
        <div key={p.name} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: 2,
              background: p.color || p.fill,
              display: 'inline-block',
            }}
          />
          <span style={{ color: '#D1E7DD' }}>{p.name}:</span>
          <span style={{ fontWeight: 700 }}>
            {prefix}
            {typeof p.value === 'number' ? p.value.toLocaleString() : p.value}
          </span>
        </div>
      ))}
    </div>
  );
};

export default function Reports() {
  const todayStr = getLocalTodayStr();
  const [preset, setPreset] = useState('month');
  const [customStart, setCustomStart] = useState(todayStr);
  const [customEnd, setCustomEnd] = useState(todayStr);
  const [storageTick, setStorageTick] = useState(0);

  // Sync automatically when LocalStorage data changes
  useEffect(() => {
    const onSync = () => setStorageTick((t) => t + 1);
    window.addEventListener('dentacare:storage', onSync);
    window.addEventListener('storage', onSync);
    return () => {
      window.removeEventListener('dentacare:storage', onSync);
      window.removeEventListener('storage', onSync);
    };
  }, []);

  const clinicData = useMemo(() => {
    const patients = readStoredData('dentacare_patients_v1', initialPatients);
    const appointments = readStoredData('dentacare_appointments_v1', initialAppointments);
    const rawInvoices = readStoredData('dentacare_invoices_v1', initialInvoices);
    const payments = readStoredData('dentacare_payments_v1', initialPayments);
    const invoices = reconcileInvoicesWithPayments(rawInvoices, payments);
    const inventory = readStoredData('dentacare_inventory_v1', initialInventory);
    const movements = readStoredData('dentacare_stock_movements_v1', initialStockMovements);
    return { patients, appointments, invoices, payments, inventory, movements };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageTick]);

  const { startDate, endDate, label: rangeLabel } = useMemo(
    () => getDateRangeBounds(preset, customStart, customEnd),
    [preset, customStart, customEnd]
  );

  const kpis = useMemo(
    () =>
      computeOverviewKPIs({
        ...clinicData,
        startDate,
        endDate,
      }),
    [clinicData, startDate, endDate]
  );

  const financialReport = useMemo(
    () =>
      computeFinancialReport({
        invoicesInPeriod: kpis.invoicesInPeriod,
        paymentsInPeriod: kpis.paymentsInPeriod,
        preset,
      }),
    [kpis.invoicesInPeriod, kpis.paymentsInPeriod, preset]
  );

  const patientReport = useMemo(
    () =>
      computePatientReport({
        patients: clinicData.patients,
        startDate,
        endDate,
        preset,
      }),
    [clinicData.patients, startDate, endDate, preset]
  );

  const appointmentReport = useMemo(
    () =>
      computeAppointmentReport({
        apptsInPeriod: kpis.apptsInPeriod,
        preset,
      }),
    [kpis.apptsInPeriod, preset]
  );

  const treatmentReport = useMemo(
    () =>
      computeTreatmentReport({
        apptsInPeriod: kpis.apptsInPeriod,
        invoicesInPeriod: kpis.invoicesInPeriod,
      }),
    [kpis.apptsInPeriod, kpis.invoicesInPeriod]
  );

  const inventoryReport = useMemo(
    () =>
      computeInventoryReport({
        inventory: clinicData.inventory,
        movements: clinicData.movements,
        startDate,
        endDate,
      }),
    [clinicData.inventory, clinicData.movements, startDate, endDate]
  );

  const handleExportCsv = () => {
    const csv = generateReportCsv({
      rangeLabel,
      startDate,
      endDate,
      kpis,
      appointmentReport,
      treatmentReport,
    });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `dentacare-report-${startDate}-to-${endDate}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handlePrintReport = () => {
    const treatmentRows = treatmentReport.length
      ? treatmentReport
          .map(
            (t) => `
          <tr>
            <td>${t.name}</td>
            <td>${t.count}</td>
            <td>$${t.grossRevenue.toFixed(2)}</td>
          </tr>`
          )
          .join('')
      : `<tr><td colspan="3" class="muted">No treatment data in selected period.</td></tr>`;

    const html = `
      <div class="sheet-header">
        <div>
          <div class="clinic">DentaCare Dental Clinic</div>
          <div class="muted">Reports & Analytics Summary</div>
        </div>
        <div style="text-align:right">
          <div><strong>Period: ${rangeLabel}</strong></div>
          <div class="muted">${startDate} to ${endDate}</div>
          <div class="muted">Generated: ${new Date().toLocaleString()}</div>
        </div>
      </div>
      <div class="grid">
        <div>
          <div><strong>Total Revenue (Invoiced):</strong> $${kpis.totalRevenue.toFixed(2)}</div>
          <div><strong>Payments Received:</strong> $${kpis.totalPaymentsReceived.toFixed(2)}</div>
          <div><strong>Outstanding Balance:</strong> $${kpis.outstandingBalance.toFixed(2)}</div>
        </div>
        <div>
          <div><strong>Total Patients (Clinic):</strong> ${kpis.totalPatients}</div>
          <div><strong>Appointments (Period):</strong> ${appointmentReport.total}</div>
          <div><strong>Completed / Pending / Cancelled:</strong> ${appointmentReport.completed} / ${appointmentReport.pending} / ${appointmentReport.cancelled}</div>
        </div>
      </div>
      <h3>Treatment Performance</h3>
      <table>
        <thead>
          <tr><th>Treatment</th><th>Appointments</th><th>Gross Line-Item Revenue</th></tr>
        </thead>
        <tbody>${treatmentRows}</tbody>
      </table>
    `;
    printHtmlDocument(`DentaCare Report (${startDate} to ${endDate})`, html);
  };

  return (
    <div className="mgmt-page">
      {/* Header */}
      <div className="mgmt-header">
        <div>
          <h1 className="mgmt-title">Reports & Analytics</h1>
          <p className="mgmt-subtitle">
            Understand your clinic performance and make better business decisions.
          </p>
        </div>

        <div className="rep-controls">
          <select
            className="mgmt-filter-select"
            value={preset}
            onChange={(e) => setPreset(e.target.value)}
            aria-label="Select report date range"
          >
            {DATE_FILTER_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          {preset === 'custom' && (
            <>
              <input
                type="date"
                className="mgmt-filter-select"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                aria-label="Custom start date"
              />
              <input
                type="date"
                className="mgmt-filter-select"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                aria-label="Custom end date"
              />
            </>
          )}

          <button type="button" className="btn btn-ghost" onClick={handleExportCsv}>
            <FiDownload size={15} /> Export CSV
          </button>
          <button type="button" className="btn btn-primary" onClick={handlePrintReport}>
            <FiPrinter size={15} /> Print Report
          </button>
        </div>
      </div>

      {/* 6 Overview KPI Cards */}
      <div className="rep-kpi-grid">
        <div className="card mgmt-stat-card">
          <div className="mgmt-stat-icon" style={{ background: 'rgba(27, 107, 80, 0.10)', color: '#1B6B50' }}>
            <FiDollarSign />
          </div>
          <div>
            <div className="mgmt-stat-label">Total Revenue (Invoiced)</div>
            <div className="mgmt-stat-value">${kpis.totalRevenue.toLocaleString()}</div>
          </div>
        </div>

        <div className="card mgmt-stat-card">
          <div className="mgmt-stat-icon" style={{ background: 'rgba(22, 163, 74, 0.10)', color: '#16A34A' }}>
            <FiCheckCircle />
          </div>
          <div>
            <div className="mgmt-stat-label">Total Payments Received</div>
            <div className="mgmt-stat-value">${kpis.totalPaymentsReceived.toLocaleString()}</div>
          </div>
        </div>

        <div className="card mgmt-stat-card">
          <div className="mgmt-stat-icon" style={{ background: 'rgba(217, 119, 6, 0.10)', color: '#D97706' }}>
            <FiAlertCircle />
          </div>
          <div>
            <div className="mgmt-stat-label">Outstanding Balance</div>
            <div className="mgmt-stat-value">${kpis.outstandingBalance.toLocaleString()}</div>
          </div>
        </div>

        <div className="card mgmt-stat-card">
          <div className="mgmt-stat-icon" style={{ background: 'rgba(13, 148, 136, 0.10)', color: '#0D9488' }}>
            <FiUsers />
          </div>
          <div>
            <div className="mgmt-stat-label">Total Patients</div>
            <div className="mgmt-stat-value">{kpis.totalPatients}</div>
          </div>
        </div>

        <div className="card mgmt-stat-card">
          <div className="mgmt-stat-icon" style={{ background: 'rgba(27, 107, 80, 0.10)', color: '#1B6B50' }}>
            <FiCalendar />
          </div>
          <div>
            <div className="mgmt-stat-label">Total Appointments</div>
            <div className="mgmt-stat-value">{kpis.totalAppointments}</div>
          </div>
        </div>

        <div className="card mgmt-stat-card">
          <div className="mgmt-stat-icon" style={{ background: 'rgba(22, 163, 74, 0.10)', color: '#16A34A' }}>
            <FiAward />
          </div>
          <div>
            <div className="mgmt-stat-label">Completed Appointments</div>
            <div className="mgmt-stat-value">{kpis.completedAppointments}</div>
          </div>
        </div>
      </div>

      {/* Financial Reports */}
      <div className="rep-grid-2">
        <div className="card rep-card">
          <div className="rep-card-header">
            <div>
              <div className="rep-card-title">Revenue, Payments & Outstanding Trend</div>
              <div className="rep-card-sub">
                {startDate} to {endDate}
              </div>
            </div>
          </div>

          <div className="rep-legend">
            <div className="rep-legend-item">
              <span className="rep-legend-dot" style={{ background: '#1B6B50' }} />
              Revenue Invoiced
            </div>
            <div className="rep-legend-item">
              <span className="rep-legend-dot" style={{ background: '#16A34A' }} />
              Payments Received
            </div>
            <div className="rep-legend-item">
              <span className="rep-legend-dot" style={{ background: '#D97706' }} />
              Outstanding
            </div>
          </div>

          {financialReport.timeline.length === 0 ? (
            <div className="rep-empty">No financial activity recorded in this date range.</div>
          ) : (
            <ResponsiveContainer width="100%" height={230}>
              <BarChart data={financialReport.timeline} margin={{ top: 6, right: 8, bottom: 0, left: -14 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFF3F1" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11.5, fill: '#7D8F88' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11.5, fill: '#7D8F88' }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v}`} />
                <Tooltip content={<ChartTooltip prefix="$" />} />
                <Bar dataKey="revenue" name="Revenue" fill="#1B6B50" radius={[4, 4, 0, 0]} />
                <Bar dataKey="received" name="Received" fill="#16A34A" radius={[4, 4, 0, 0]} />
                <Bar dataKey="outstanding" name="Outstanding" fill="#D97706" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="card rep-card">
          <div className="rep-card-header">
            <div>
              <div className="rep-card-title">Payment Methods Breakdown</div>
              <div className="rep-card-sub">Collected payments by method</div>
            </div>
          </div>

          {financialReport.paymentMethods.length === 0 ? (
            <div className="rep-empty">No payments recorded in this date range.</div>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={190}>
                <PieChart>
                  <Pie
                    data={financialReport.paymentMethods}
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={78}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {financialReport.paymentMethods.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<ChartTooltip prefix="$" />} />
                </PieChart>
              </ResponsiveContainer>

              <div className="rep-legend">
                {financialReport.paymentMethods.map((m) => (
                  <div key={m.name} className="rep-legend-item">
                    <span className="rep-legend-dot" style={{ background: m.color }} />
                    <span>
                      {m.name}: <strong>${m.value.toLocaleString()}</strong>
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Appointment Reports */}
      <div className="rep-grid-2">
        <div className="card rep-card">
          <div className="rep-card-header">
            <div>
              <div className="rep-card-title">Appointment Trend</div>
              <div className="rep-card-sub">Scheduled vs. completed appointments</div>
            </div>
          </div>

          <div className="rep-mini-stats">
            <div className="rep-mini-stat">
              <div className="rep-mini-label">Completed</div>
              <div className="rep-mini-value">{appointmentReport.completed}</div>
            </div>
            <div className="rep-mini-stat">
              <div className="rep-mini-label">Pending (Conf/Wait)</div>
              <div className="rep-mini-value">{appointmentReport.pending}</div>
            </div>
            <div className="rep-mini-stat">
              <div className="rep-mini-label">Cancelled</div>
              <div className="rep-mini-value">{appointmentReport.cancelled}</div>
            </div>
          </div>

          {appointmentReport.trend.length === 0 ? (
            <div className="rep-empty">No appointments found in this date range.</div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={appointmentReport.trend} margin={{ top: 6, right: 8, bottom: 0, left: -16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFF3F1" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11.5, fill: '#7D8F88' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11.5, fill: '#7D8F88' }} axisLine={false} tickLine={false} />
                <Tooltip content={<ChartTooltip />} />
                <Area type="monotone" dataKey="total" name="Total" stroke="#1B6B50" fill="rgba(27, 107, 80, 0.14)" strokeWidth={2} />
                <Area type="monotone" dataKey="completed" name="Completed" stroke="#16A34A" fill="rgba(22, 163, 74, 0.10)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="card rep-card">
          <div className="rep-card-header">
            <div>
              <div className="rep-card-title">Appointment Status Distribution</div>
              <div className="rep-card-sub">Based on current appointment statuses</div>
            </div>
          </div>

          {appointmentReport.statusDistribution.length === 0 ? (
            <div className="rep-empty">No appointments in selected period.</div>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={190}>
                <PieChart>
                  <Pie
                    data={appointmentReport.statusDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={76}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {appointmentReport.statusDistribution.map((s) => (
                      <Cell key={s.name} fill={s.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<ChartTooltip />} />
                </PieChart>
              </ResponsiveContainer>

              <div className="rep-legend">
                {appointmentReport.statusDistribution.map((s) => (
                  <div key={s.name} className="rep-legend-item">
                    <span className="rep-legend-dot" style={{ background: s.color }} />
                    <span>
                      {s.name}: <strong>{s.value}</strong>
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Patient & Treatment Reports */}
      <div className="rep-grid-equal">
        <div className="card rep-card">
          <div className="rep-card-header">
            <div>
              <div className="rep-card-title">Patient Reports</div>
              <div className="rep-card-sub">Based on recorded patient visit dates</div>
            </div>
          </div>

          <div className="rep-mini-stats">
            <div className="rep-mini-stat">
              <div className="rep-mini-label">Total Patients</div>
              <div className="rep-mini-value">{patientReport.totalPatients}</div>
            </div>
            <div className="rep-mini-stat">
              <div className="rep-mini-label">New (In Period)</div>
              <div className="rep-mini-value">{patientReport.newInPeriod}</div>
            </div>
            <div className="rep-mini-stat">
              <div className="rep-mini-label">Returning</div>
              <div className="rep-mini-value">{patientReport.returningTotal}</div>
            </div>
          </div>

          {patientReport.growthTrend.length === 0 ? (
            <div className="rep-empty">No patient visit dates fall within this date range.</div>
          ) : (
            <ResponsiveContainer width="100%" height={190}>
              <BarChart data={patientReport.growthTrend} margin={{ top: 6, right: 8, bottom: 0, left: -16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFF3F1" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11.5, fill: '#7D8F88' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11.5, fill: '#7D8F88' }} axisLine={false} tickLine={false} />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="patients" name="Patients" fill="#0D9488" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="card rep-card">
          <div className="rep-card-header">
            <div>
              <div className="rep-card-title">Treatment Reports</div>
              <div className="rep-card-sub">
                Counts from non-cancelled appointments; gross line-item revenue from invoices
              </div>
            </div>
          </div>

          {treatmentReport.length === 0 ? (
            <div className="rep-empty">No treatments recorded in this date range.</div>
          ) : (
            <div className="mgmt-table-wrap">
              <table className="mgmt-table" style={{ minWidth: 380 }}>
                <thead>
                  <tr>
                    <th>Treatment</th>
                    <th>Count</th>
                    <th>Gross Line-Item Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {treatmentReport.map((t) => (
                    <tr key={t.name}>
                      <td>
                        <strong>{t.name}</strong>
                      </td>
                      <td>{t.count}</td>
                      <td>
                        <strong>${t.grossRevenue.toFixed(2)}</strong>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Inventory & Stock Movement Summary */}
      <div className="card rep-card">
        <div className="rep-card-header">
          <div>
            <div className="rep-card-title">Inventory & Stock Movement Summary</div>
            <div className="rep-card-sub">
              Stock valuation based on quantity × purchase price; movements for {startDate} to {endDate}
            </div>
          </div>
        </div>
        <div className="rep-mini-stats" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))' }}>
          <div className="rep-mini-stat">
            <div className="rep-mini-label">Total Inventory Items</div>
            <div className="rep-mini-value">{inventoryReport.totalItems}</div>
          </div>
          <div className="rep-mini-stat">
            <div className="rep-mini-label">Total Stock Value</div>
            <div className="rep-mini-value">${inventoryReport.totalStockValue.toLocaleString()}</div>
          </div>
          <div className="rep-mini-stat">
            <div className="rep-mini-label">Low / Out of Stock</div>
            <div className="rep-mini-value">
              {inventoryReport.lowStockCount} / {inventoryReport.outOfStockCount}
            </div>
          </div>
          <div className="rep-mini-stat">
            <div className="rep-mini-label">Movements (In / Out / Adj)</div>
            <div className="rep-mini-value">
              {inventoryReport.stockInCount} / {inventoryReport.stockOutCount} / {inventoryReport.adjustmentCount}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
