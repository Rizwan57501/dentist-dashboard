import { useState } from 'react';
import { FiCalendar } from 'react-icons/fi';
import StatsCards from '../../components/StatsCard/StatsCard';
import ChartCard from '../../components/ChartCard/ChartCard';
import ExpenseCard from '../../components/ExpenseCard/ExpenseCard';
import RevenueChart from '../../components/RevenueChart/RevenueChart';
import PatientsCard from '../../components/PatientsCard/PatientsCard';
import StockCard from '../../components/StockCard/StockCard';
import ProcedureCard from '../../components/ProcedureCard/ProcedureCard';
import {
  initialAppointments,
  getLocalTodayStr,
  formatTime12h,
} from '../../data/appointmentsData';
import './Dashboard.css';

const STATUS_CLASS = {
  Confirmed: 'status-confirmed',
  Waiting:   'status-waiting',
  Completed: 'status-completed',
  Cancelled: 'status-cancelled',
};

const AVATAR_COLORS = ['#1B6B50', '#0D9488', '#D97706', '#16A34A', '#DC2626'];

function getInitials(name) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

function getTodayAppointments() {
  let list = initialAppointments;
  try {
    const raw = localStorage.getItem('dentacare_appointments_v1');
    if (raw) list = JSON.parse(raw);
  } catch {
    list = initialAppointments;
  }
  const todayStr = getLocalTodayStr();
  return list
    .filter((a) => a.date === todayStr)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));
}

function AppointmentsCard() {
  const todayShort = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
  const todaysAppointments = getTodayAppointments();

  return (
    <div className="card appt-card">
      <div className="appt-card-header">
        <div>
          <div className="appt-card-title">Today's Appointments</div>
          <div className="appt-card-sub">Scheduled patient visits for {todayShort}</div>
        </div>
        <span className="appt-date-badge">{todaysAppointments.length} scheduled</span>
      </div>

      <div className="appt-table-wrap">
        <table className="appt-table">
          <thead>
            <tr>
              <th>Patient</th>
              <th>Doctor</th>
              <th>Time</th>
              <th>Treatment</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {todaysAppointments.length === 0 ? (
              <tr>
                <td colSpan={5} className="appt-cell-muted" style={{ textAlign: 'center', padding: '24px 12px' }}>
                  No appointments scheduled for today.
                </td>
              </tr>
            ) : (
              todaysAppointments.map((appt, idx) => (
                <tr key={appt.id}>
                  <td>
                    <div className="appt-patient-cell">
                      <div
                        className="appt-avatar"
                        style={{ background: AVATAR_COLORS[idx % AVATAR_COLORS.length] }}
                      >
                        {getInitials(appt.patientName)}
                      </div>
                      <span className="appt-name">{appt.patientName}</span>
                    </div>
                  </td>
                  <td className="appt-cell-muted">{appt.doctorName}</td>
                  <td className="appt-time">{formatTime12h(appt.startTime)}</td>
                  <td>{appt.treatment}</td>
                  <td>
                    <span className={`appt-status-badge ${STATUS_CLASS[appt.status] || ''}`}>
                      {appt.status}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [period, setPeriod] = useState('today');

  const formattedDate = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div className="dashboard-page">
      {/* Page Heading */}
      <div className="dashboard-page-header">
        <div className="dashboard-page-heading">
          <h1 className="dashboard-page-title">Good Morning, Dr. Kim</h1>
          <p className="dashboard-page-sub">
            Here's what's happening at your clinic today.
          </p>
        </div>

        <div className="dashboard-page-controls">
          <div className="dashboard-date-pill">
            <FiCalendar size={14} aria-hidden="true" />
            <span>{formattedDate}</span>
          </div>

          <select
            className="dashboard-period-select"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            aria-label="Select dashboard period"
          >
            <option value="today">Today</option>
            <option value="week">This Week</option>
            <option value="month">This Month</option>
          </select>
        </div>
      </div>

      {/* Row 1: 4 Summary KPI Cards */}
      <StatsCards />

      {/* Row 2: Patient Arrivals + Expense Breakdown */}
      <div className="dashboard-row dashboard-row-chart">
        <ChartCard />
        <ExpenseCard />
      </div>

      {/* Row 3: Revenue Comparison + Patient Overview */}
      <div className="dashboard-row dashboard-row-2">
        <RevenueChart />
        <PatientsCard />
      </div>

      {/* Row 4: Today's Appointments Table */}
      <div className="dashboard-row">
        <AppointmentsCard />
      </div>

      {/* Row 5: Procedures This Week + Inventory Alerts */}
      <div className="dashboard-row dashboard-row-2">
        <ProcedureCard />
        <StockCard />
      </div>
    </div>
  );
}
