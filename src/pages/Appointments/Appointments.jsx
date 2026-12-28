import { useState, useMemo } from 'react';
import {
  FiPlus,
  FiSearch,
  FiCalendar,
  FiCheckCircle,
  FiClock,
  FiAward,
  FiChevronLeft,
  FiChevronRight,
  FiEye,
  FiEdit2,
  FiRefreshCw,
  FiXCircle,
} from 'react-icons/fi';
import Modal from '../../components/Modal/Modal';
import {
  initialAppointments,
  APPOINTMENT_STATUSES,
  toLocalDateStr,
  getLocalTodayStr,
  formatTime12h,
} from '../../data/appointmentsData';
import { getActiveTreatmentNames } from '../../data/treatmentsData';
import { initialPatients } from '../../data/patientsData';
import { initialDoctors } from '../../data/doctorsData';
import { useLocalStorageState, readStoredData, getNextPrefixedId } from '../../utils/storage';
import { defaultAppointmentSettings } from '../../data/settingsData';
import '../../styles/management.css';
import './Appointments.css';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const STATUS_BADGE_CLASS = {
  Confirmed: 'teal',
  Waiting:   'amber',
  Completed: 'green',
  Cancelled: 'red',
};

function readStoredList(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function getMondayOfWeek(date) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = d.getDay(); // 0=Sun..6=Sat
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return d;
}

function buildMonthCells(anchorDate) {
  const year = anchorDate.getFullYear();
  const month = anchorDate.getMonth();
  const firstOfMonth = new Date(year, month, 1);
  const start = getMondayOfWeek(firstOfMonth);
  const cells = [];
  for (let i = 0; i < 42; i += 1) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    cells.push({
      dateStr: toLocalDateStr(d),
      dayNum: d.getDate(),
      isCurrentMonth: d.getMonth() === month,
    });
  }
  return cells;
}

function buildWeekDays(anchorDate) {
  const monday = getMondayOfWeek(anchorDate);
  const days = [];
  for (let i = 0; i < 7; i += 1) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    days.push({
      dateStr: toLocalDateStr(d),
      dayName: WEEKDAYS[i],
      dayNum: d.getDate(),
    });
  }
  return days;
}

function hasDoctorOverlap(appointments, { doctorId, date, startTime, endTime, excludeId }) {
  return appointments.find((apt) => {
    if (apt.id === excludeId) return false;
    if (apt.status === 'Cancelled') return false;
    if (apt.doctorId !== doctorId || apt.date !== date) return false;
    return startTime < apt.endTime && apt.startTime < endTime;
  });
}

export default function Appointments() {
  const [appointments, setAppointments] = useLocalStorageState(
    'dentacare_appointments_v1',
    initialAppointments
  );

  // Pull current patients & doctors from localStorage if modified in Phase 3
  const patients = useMemo(
    () => readStoredList('dentacare_patients_v1', initialPatients),
    []
  );
  const doctors = useMemo(
    () => readStoredList('dentacare_doctors_v1', initialDoctors),
    []
  );

  const todayStr = getLocalTodayStr();

  // Calendar state
  const [calView, setCalView] = useState('week');
  const [calDate, setCalDate] = useState(() => new Date());

  // Table search & filters
  const [search, setSearch] = useState('');
  const [doctorFilter, setDoctorFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  // Add / Edit Modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    id: '',
    patientId: '',
    doctorId: '',
    date: todayStr,
    startTime: '09:00',
    endTime: '09:45',
    treatment: '',
    notes: '',
    status: 'Confirmed',
  });
  const [errors, setErrors] = useState({});

  const activeTreatments = useMemo(
    () => getActiveTreatmentNames(),
    // Re-read active treatments whenever the modal opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [formOpen]
  );

  // Detail, Reschedule, Cancel Modals
  const [detailAppt, setDetailAppt] = useState(null);
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [rescheduleForm, setRescheduleForm] = useState({ date: '', startTime: '', endTime: '' });
  const [rescheduleError, setRescheduleError] = useState('');
  const [cancelTarget, setCancelTarget] = useState(null);

  // KPI Statistics
  const stats = useMemo(() => ({
    total: appointments.length,
    confirmed: appointments.filter((a) => a.status === 'Confirmed').length,
    waiting: appointments.filter((a) => a.status === 'Waiting').length,
    completed: appointments.filter((a) => a.status === 'Completed').length,
  }), [appointments]);

  // Group appointments by date for calendar
  const apptsByDate = useMemo(() => {
    const map = {};
    const sorted = [...appointments].sort((a, b) => a.startTime.localeCompare(b.startTime));
    sorted.forEach((apt) => {
      if (!map[apt.date]) map[apt.date] = [];
      map[apt.date].push(apt);
    });
    return map;
  }, [appointments]);

  // Filtered table list
  const filteredAppointments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...appointments]
      .filter((apt) => {
        const matchesSearch =
          !q ||
          apt.patientName.toLowerCase().includes(q) ||
          apt.id.toLowerCase().includes(q);
        const matchesDoctor = doctorFilter === 'All' || apt.doctorId === doctorFilter;
        const matchesDate = !dateFilter || apt.date === dateFilter;
        const matchesStatus = statusFilter === 'All' || apt.status === statusFilter;
        return matchesSearch && matchesDoctor && matchesDate && matchesStatus;
      })
      .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`));
  }, [appointments, search, doctorFilter, dateFilter, statusFilter]);

  const hasActiveFilters =
    search !== '' || doctorFilter !== 'All' || dateFilter !== '' || statusFilter !== 'All';

  const clearFilters = () => {
    setSearch('');
    setDoctorFilter('All');
    setDateFilter('');
    setStatusFilter('All');
  };

  // Calendar navigation
  const navigateCalendar = (dir) => {
    const next = new Date(calDate);
    if (calView === 'day') next.setDate(next.getDate() + dir);
    else if (calView === 'week') next.setDate(next.getDate() + dir * 7);
    else next.setMonth(next.getMonth() + dir);
    setCalDate(next);
  };

  const calendarHeading = useMemo(() => {
    if (calView === 'day') {
      return calDate.toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      });
    }
    if (calView === 'week') {
      const monday = getMondayOfWeek(calDate);
      const sunday = new Date(monday);
      sunday.setDate(monday.getDate() + 6);
      const startLbl = monday.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const endLbl = sunday.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
      return `${startLbl} – ${endLbl}`;
    }
    return calDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  }, [calDate, calView]);

  const monthCells = useMemo(() => buildMonthCells(calDate), [calDate]);
  const weekDays = useMemo(() => buildWeekDays(calDate), [calDate]);
  const activeDayStr = toLocalDateStr(calDate);

  // Add / Edit Modal
  const openAddModal = () => {
    const apptSettings = readStoredData(
      'dentacare_appointment_settings_v1',
      defaultAppointmentSettings
    );
    const durMins = Number(apptSettings.defaultDuration) || 30;
    const startMins = 9 * 60;
    const endMins = startMins + durMins;
    const endHH = String(Math.floor(endMins / 60)).padStart(2, '0');
    const endMM = String(endMins % 60).padStart(2, '0');

    setEditingId(null);
    setForm({
      id: getNextPrefixedId(appointments, 'APT', 301),
      patientId: patients[0]?.id || '',
      doctorId: doctors[0]?.id || '',
      date: todayStr,
      startTime: '09:00',
      endTime: `${endHH}:${endMM}`,
      treatment: getActiveTreatmentNames()[0] || '',
      notes: '',
      status: 'Confirmed',
    });
    setErrors({});
    setFormOpen(true);
  };

  const openEditModal = (apt) => {
    setEditingId(apt.id);
    setForm({
      id: apt.id,
      patientId: apt.patientId,
      doctorId: apt.doctorId,
      date: apt.date,
      startTime: apt.startTime,
      endTime: apt.endTime,
      treatment: apt.treatment,
      notes: apt.notes || '',
      status: apt.status,
    });
    setErrors({});
    setFormOpen(true);
  };

  const validateAppointmentForm = () => {
    const next = {};
    if (!form.id.trim()) {
      next.id = 'Appointment ID is required.';
    } else if (
      !editingId &&
      appointments.some((a) => a.id.toLowerCase() === form.id.trim().toLowerCase())
    ) {
      next.id = 'Appointment ID already exists.';
    }

    const selectedPatient = patients.find((p) => p.id === form.patientId);
    if (!selectedPatient) next.patientId = 'Please select a valid patient.';

    const selectedDoctor = doctors.find((d) => d.id === form.doctorId);
    if (!selectedDoctor) next.doctorId = 'Please select a valid doctor.';

    if (!form.date) {
      next.date = 'Appointment date is required.';
    } else if (!editingId && form.date < todayStr) {
      next.date = 'Cannot schedule an appointment in the past.';
    }

    if (!form.startTime) next.startTime = 'Start time is required.';
    if (!form.endTime) next.endTime = 'End time is required.';

    if (form.startTime && form.endTime && form.endTime <= form.startTime) {
      next.endTime = 'End time must be after start time.';
    }

    if (!form.treatment.trim()) next.treatment = 'Treatment is required.';

    if (
      selectedDoctor &&
      form.date &&
      form.startTime &&
      form.endTime &&
      form.endTime > form.startTime &&
      form.status !== 'Cancelled'
    ) {
      const conflict = hasDoctorOverlap(appointments, {
        doctorId: selectedDoctor.id,
        date: form.date,
        startTime: form.startTime,
        endTime: form.endTime,
        excludeId: editingId,
      });
      if (conflict) {
        next.overlap = `${selectedDoctor.fullName} already has ${conflict.id} (${formatTime12h(
          conflict.startTime
        )} – ${formatTime12h(conflict.endTime)}) on this date.`;
      }
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSaveAppointment = (e) => {
    e.preventDefault();
    if (!validateAppointmentForm()) return;

    const patient = patients.find((p) => p.id === form.patientId);
    const doctor = doctors.find((d) => d.id === form.doctorId);

    const record = {
      id: form.id.trim(),
      patientId: patient.id,
      patientName: patient.fullName,
      doctorId: doctor.id,
      doctorName: doctor.fullName,
      date: form.date,
      startTime: form.startTime,
      endTime: form.endTime,
      treatment: form.treatment.trim(),
      notes: form.notes.trim(),
      status: form.status,
    };

    if (editingId) {
      setAppointments((prev) => prev.map((a) => (a.id === editingId ? record : a)));
    } else {
      setAppointments((prev) => [record, ...prev]);
    }
    setFormOpen(false);
  };

  // Status change
  const handleStatusChange = (id, newStatus) => {
    setAppointments((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status: newStatus } : a))
    );
    if (detailAppt?.id === id) {
      setDetailAppt((prev) => (prev ? { ...prev, status: newStatus } : null));
    }
  };

  // Reschedule
  const openReschedule = (apt) => {
    setRescheduleTarget(apt);
    setRescheduleForm({
      date: apt.date < todayStr ? todayStr : apt.date,
      startTime: apt.startTime,
      endTime: apt.endTime,
    });
    setRescheduleError('');
  };

  const handleRescheduleSave = (e) => {
    e.preventDefault();
    if (!rescheduleForm.date || !rescheduleForm.startTime || !rescheduleForm.endTime) {
      setRescheduleError('Date, start time, and end time are required.');
      return;
    }
    if (rescheduleForm.date < todayStr) {
      setRescheduleError('Cannot reschedule to a past date.');
      return;
    }
    if (rescheduleForm.endTime <= rescheduleForm.startTime) {
      setRescheduleError('End time must be after start time.');
      return;
    }

    const conflict = hasDoctorOverlap(appointments, {
      doctorId: rescheduleTarget.doctorId,
      date: rescheduleForm.date,
      startTime: rescheduleForm.startTime,
      endTime: rescheduleForm.endTime,
      excludeId: rescheduleTarget.id,
    });
    if (conflict) {
      setRescheduleError(
        `${rescheduleTarget.doctorName} already has ${conflict.id} (${formatTime12h(
          conflict.startTime
        )} – ${formatTime12h(conflict.endTime)}) on this date.`
      );
      return;
    }

    setAppointments((prev) =>
      prev.map((a) =>
        a.id === rescheduleTarget.id
          ? {
              ...a,
              date: rescheduleForm.date,
              startTime: rescheduleForm.startTime,
              endTime: rescheduleForm.endTime,
              status: a.status === 'Cancelled' ? 'Confirmed' : a.status,
            }
          : a
      )
    );
    setRescheduleTarget(null);
  };

  // Cancel confirmation
  const handleConfirmCancel = () => {
    if (!cancelTarget) return;
    handleStatusChange(cancelTarget.id, 'Cancelled');
    setCancelTarget(null);
  };

  return (
    <div className="mgmt-page">
      {/* Page Header */}
      <div className="mgmt-header">
        <div>
          <h1 className="mgmt-title">Appointments</h1>
          <p className="mgmt-subtitle">Manage and schedule dental clinic appointments.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openAddModal}>
          <FiPlus size={16} /> Add Appointment
        </button>
      </div>

      {/* 4 Dynamic KPI Cards */}
      <div className="mgmt-stats-grid">
        <div className="card mgmt-stat-card">
          <div className="mgmt-stat-icon" style={{ background: 'rgba(27, 107, 80, 0.10)', color: '#1B6B50' }}>
            <FiCalendar />
          </div>
          <div>
            <div className="mgmt-stat-label">Total Appointments</div>
            <div className="mgmt-stat-value">{stats.total}</div>
          </div>
        </div>

        <div className="card mgmt-stat-card">
          <div className="mgmt-stat-icon" style={{ background: 'rgba(13, 148, 136, 0.10)', color: '#0D9488' }}>
            <FiCheckCircle />
          </div>
          <div>
            <div className="mgmt-stat-label">Confirmed</div>
            <div className="mgmt-stat-value">{stats.confirmed}</div>
          </div>
        </div>

        <div className="card mgmt-stat-card">
          <div className="mgmt-stat-icon" style={{ background: 'rgba(217, 119, 6, 0.10)', color: '#D97706' }}>
            <FiClock />
          </div>
          <div>
            <div className="mgmt-stat-label">Waiting</div>
            <div className="mgmt-stat-value">{stats.waiting}</div>
          </div>
        </div>

        <div className="card mgmt-stat-card">
          <div className="mgmt-stat-icon" style={{ background: 'rgba(22, 163, 74, 0.10)', color: '#16A34A' }}>
            <FiAward />
          </div>
          <div>
            <div className="mgmt-stat-label">Completed</div>
            <div className="mgmt-stat-value">{stats.completed}</div>
          </div>
        </div>
      </div>

      {/* Calendar View */}
      <div className="card cal-card">
        <div className="cal-header">
          <div className="cal-nav">
            <button
              type="button"
              className="cal-nav-btn"
              onClick={() => navigateCalendar(-1)}
              aria-label="Previous"
            >
              <FiChevronLeft size={15} />
            </button>
            <button
              type="button"
              className="cal-nav-btn"
              onClick={() => setCalDate(new Date())}
            >
              Today
            </button>
            <button
              type="button"
              className="cal-nav-btn"
              onClick={() => navigateCalendar(1)}
              aria-label="Next"
            >
              <FiChevronRight size={15} />
            </button>
            <span className="cal-heading">{calendarHeading}</span>
          </div>

          <div className="cal-view-switch" role="group" aria-label="Calendar view">
            {['day', 'week', 'month'].map((v) => (
              <button
                key={v}
                type="button"
                className={`cal-view-btn${calView === v ? ' active' : ''}`}
                onClick={() => setCalView(v)}
              >
                {v.charAt(0).toUpperCase() + v.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {calView === 'month' && (
          <div className="cal-scroll-wrap">
            <div className="cal-month-grid">
              {WEEKDAYS.map((day) => (
                <div key={day} className="cal-weekday-head">
                  {day}
                </div>
              ))}
              {monthCells.map((cell) => {
                const dayAppts = apptsByDate[cell.dateStr] || [];
                return (
                  <div
                    key={cell.dateStr}
                    className={`cal-month-cell${cell.isCurrentMonth ? '' : ' outside'}`}
                    onClick={() => {
                      const [y, m, d] = cell.dateStr.split('-').map(Number);
                      setCalDate(new Date(y, m - 1, d));
                      setCalView('day');
                    }}
                  >
                    <span className={`cal-day-num${cell.dateStr === todayStr ? ' today' : ''}`}>
                      {cell.dayNum}
                    </span>
                    {dayAppts.slice(0, 2).map((apt) => (
                      <button
                        key={apt.id}
                        type="button"
                        className={`cal-pill ${apt.status.toLowerCase()}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setDetailAppt(apt);
                        }}
                        title={`${formatTime12h(apt.startTime)} ${apt.patientName}`}
                      >
                        {formatTime12h(apt.startTime)} {apt.patientName}
                      </button>
                    ))}
                    {dayAppts.length > 2 && (
                      <span className="cal-more">+{dayAppts.length - 2} more</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {calView === 'week' && (
          <div className="cal-scroll-wrap">
            <div className="cal-week-grid">
              {weekDays.map((day) => {
                const dayAppts = apptsByDate[day.dateStr] || [];
                const isToday = day.dateStr === todayStr;
                return (
                  <div key={day.dateStr} className="cal-week-col">
                    <div
                      className={`cal-week-col-head${isToday ? ' today' : ''}`}
                      onClick={() => {
                        const [y, m, d] = day.dateStr.split('-').map(Number);
                        setCalDate(new Date(y, m - 1, d));
                        setCalView('day');
                      }}
                    >
                      <div className="cal-week-day-name">{day.dayName}</div>
                      <div className="cal-week-day-num">{day.dayNum}</div>
                    </div>
                    <div className="cal-week-col-body">
                      {dayAppts.map((apt) => (
                        <button
                          key={apt.id}
                          type="button"
                          className="cal-week-item"
                          onClick={() => setDetailAppt(apt)}
                        >
                          <div className="cal-week-item-time">
                            {formatTime12h(apt.startTime)}
                          </div>
                          <div className="cal-week-item-patient">{apt.patientName}</div>
                          <div className="cal-week-item-doc">{apt.doctorName}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {calView === 'day' && (
          <div className="cal-day-list">
            {(apptsByDate[activeDayStr] || []).length === 0 ? (
              <div className="mgmt-empty">No appointments scheduled for this date.</div>
            ) : (
              (apptsByDate[activeDayStr] || []).map((apt) => (
                <div key={apt.id} className="cal-day-item">
                  <div className="cal-day-left">
                    <div className="cal-day-time">
                      {formatTime12h(apt.startTime)} – {formatTime12h(apt.endTime)}
                    </div>
                    <div>
                      <div className="cal-day-patient">{apt.patientName}</div>
                      <div className="cal-day-meta">
                        {apt.treatment} · {apt.doctorName}
                      </div>
                    </div>
                  </div>
                  <div className="cal-day-actions">
                    <span className={`mgmt-status ${STATUS_BADGE_CLASS[apt.status] || 'muted'}`}>
                      {apt.status}
                    </span>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() => setDetailAppt(apt)}
                    >
                      Details
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Search & Filters */}
      <div className="card mgmt-toolbar">
        <div className="mgmt-search">
          <FiSearch className="mgmt-search-icon" size={15} />
          <input
            type="text"
            className="mgmt-search-input"
            placeholder="Search by patient name or appointment ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search appointments"
          />
        </div>

        <select
          className="mgmt-filter-select"
          value={doctorFilter}
          onChange={(e) => setDoctorFilter(e.target.value)}
          aria-label="Filter by doctor"
        >
          <option value="All">All Doctors</option>
          {doctors.map((doc) => (
            <option key={doc.id} value={doc.id}>
              {doc.fullName}
            </option>
          ))}
        </select>

        <input
          type="date"
          className="mgmt-filter-select"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          aria-label="Filter by date"
        />

        <select
          className="mgmt-filter-select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by status"
        >
          <option value="All">All Statuses</option>
          {APPOINTMENT_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>

        {hasActiveFilters && (
          <button type="button" className="btn btn-ghost" onClick={clearFilters}>
            Clear Filters
          </button>
        )}
      </div>

      {/* Appointment List Table */}
      <div className="card mgmt-table-card">
        {filteredAppointments.length === 0 ? (
          <div className="mgmt-empty">
            No appointments match your search or filter criteria.
          </div>
        ) : (
          <div className="mgmt-table-wrap">
            <table className="mgmt-table">
              <thead>
                <tr>
                  <th>Appointment ID</th>
                  <th>Patient</th>
                  <th>Doctor</th>
                  <th>Date</th>
                  <th>Time</th>
                  <th>Treatment</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredAppointments.map((apt) => (
                  <tr key={apt.id}>
                    <td>
                      <span className="mgmt-id-badge">{apt.id}</span>
                    </td>
                    <td>
                      <div className="mgmt-person-name">{apt.patientName}</div>
                      <div className="mgmt-person-sub">{apt.patientId}</div>
                    </td>
                    <td>{apt.doctorName}</td>
                    <td>{apt.date}</td>
                    <td>
                      {formatTime12h(apt.startTime)} – {formatTime12h(apt.endTime)}
                    </td>
                    <td>{apt.treatment}</td>
                    <td>
                      <select
                        className={`appt-status-select ${apt.status}`}
                        value={apt.status}
                        onChange={(e) => handleStatusChange(apt.id, e.target.value)}
                        aria-label={`Change status for ${apt.id}`}
                      >
                        {APPOINTMENT_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <div className="mgmt-actions">
                        <button
                          type="button"
                          className="mgmt-action-btn"
                          title="View Details"
                          aria-label={`View details for ${apt.id}`}
                          onClick={() => setDetailAppt(apt)}
                        >
                          <FiEye size={14} />
                        </button>
                        <button
                          type="button"
                          className="mgmt-action-btn"
                          title="Edit Appointment"
                          aria-label={`Edit ${apt.id}`}
                          onClick={() => openEditModal(apt)}
                        >
                          <FiEdit2 size={14} />
                        </button>
                        <button
                          type="button"
                          className="mgmt-action-btn"
                          title="Reschedule"
                          aria-label={`Reschedule ${apt.id}`}
                          onClick={() => openReschedule(apt)}
                        >
                          <FiRefreshCw size={14} />
                        </button>
                        {apt.status !== 'Cancelled' && (
                          <button
                            type="button"
                            className="mgmt-action-btn danger"
                            title="Cancel Appointment"
                            aria-label={`Cancel ${apt.id}`}
                            onClick={() => setCancelTarget(apt)}
                          >
                            <FiXCircle size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Appointment Modal */}
      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingId ? 'Edit Appointment' : 'Schedule Appointment'}
        subtitle={editingId ? `Updating ${editingId}` : 'Book a dental clinic appointment'}
        size="md"
      >
        <form onSubmit={handleSaveAppointment} noValidate>
          <div className="mgmt-form-grid">
            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="apt-id">Appointment ID *</label>
              <input
                id="apt-id"
                type="text"
                className={`mgmt-form-input${errors.id ? ' error' : ''}`}
                value={form.id}
                onChange={(e) => setForm({ ...form, id: e.target.value })}
                disabled={Boolean(editingId)}
              />
              {errors.id && <span className="mgmt-form-error">{errors.id}</span>}
            </div>

            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="apt-status">Status</label>
              <select
                id="apt-status"
                className="mgmt-form-select"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                {APPOINTMENT_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="apt-patient">Patient *</label>
              <select
                id="apt-patient"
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
              <label className="mgmt-form-label" htmlFor="apt-doctor">Doctor *</label>
              <select
                id="apt-doctor"
                className={`mgmt-form-select${errors.doctorId ? ' error' : ''}`}
                value={form.doctorId}
                onChange={(e) => setForm({ ...form, doctorId: e.target.value })}
              >
                <option value="">Select doctor...</option>
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.fullName} — {d.specialization}
                  </option>
                ))}
              </select>
              {errors.doctorId && <span className="mgmt-form-error">{errors.doctorId}</span>}
            </div>

            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="apt-date">Appointment Date *</label>
              <input
                id="apt-date"
                type="date"
                className={`mgmt-form-input${errors.date ? ' error' : ''}`}
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
              />
              {errors.date && <span className="mgmt-form-error">{errors.date}</span>}
            </div>

            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="apt-treatment">Treatment *</label>
              <select
                id="apt-treatment"
                className={`mgmt-form-select${errors.treatment ? ' error' : ''}`}
                value={form.treatment}
                onChange={(e) => setForm({ ...form, treatment: e.target.value })}
              >
                {activeTreatments.length === 0 && !form.treatment && (
                  <option value="">No active treatments available</option>
                )}
                {editingId &&
                  form.treatment &&
                  !activeTreatments.includes(form.treatment) && (
                    <option value={form.treatment}>
                      {form.treatment} (Inactive)
                    </option>
                  )}
                {activeTreatments.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              {errors.treatment && <span className="mgmt-form-error">{errors.treatment}</span>}
            </div>

            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="apt-start">Start Time *</label>
              <input
                id="apt-start"
                type="time"
                className={`mgmt-form-input${errors.startTime ? ' error' : ''}`}
                value={form.startTime}
                onChange={(e) => setForm({ ...form, startTime: e.target.value })}
              />
              {errors.startTime && <span className="mgmt-form-error">{errors.startTime}</span>}
            </div>

            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="apt-end">End Time *</label>
              <input
                id="apt-end"
                type="time"
                className={`mgmt-form-input${errors.endTime ? ' error' : ''}`}
                value={form.endTime}
                onChange={(e) => setForm({ ...form, endTime: e.target.value })}
              />
              {errors.endTime && <span className="mgmt-form-error">{errors.endTime}</span>}
            </div>

            {errors.overlap && (
              <div className="mgmt-form-field full">
                <span className="mgmt-form-error">{errors.overlap}</span>
              </div>
            )}

            <div className="mgmt-form-field full">
              <label className="mgmt-form-label" htmlFor="apt-notes">Notes</label>
              <textarea
                id="apt-notes"
                rows={3}
                className="mgmt-form-textarea"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Clinical notes or patient instructions..."
              />
            </div>
          </div>

          <div className="mgmt-modal-footer">
            <button type="button" className="btn btn-ghost" onClick={() => setFormOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Save Appointment
            </button>
          </div>
        </form>
      </Modal>

      {/* Appointment Details Modal */}
      <Modal
        isOpen={Boolean(detailAppt)}
        onClose={() => setDetailAppt(null)}
        title={detailAppt ? `${detailAppt.treatment}` : 'Appointment Details'}
        subtitle={detailAppt ? `${detailAppt.id} · ${detailAppt.date}` : ''}
        size="md"
      >
        {detailAppt && (
          <div>
            <div className="detail-section">
              <div className="detail-section-title">Appointment Summary</div>
              <div className="detail-grid">
                <div>
                  <div className="detail-item-label">Patient</div>
                  <div className="detail-item-value">
                    {detailAppt.patientName} ({detailAppt.patientId})
                  </div>
                </div>
                <div>
                  <div className="detail-item-label">Doctor</div>
                  <div className="detail-item-value">{detailAppt.doctorName}</div>
                </div>
                <div>
                  <div className="detail-item-label">Date & Time</div>
                  <div className="detail-item-value">
                    {detailAppt.date} · {formatTime12h(detailAppt.startTime)} –{' '}
                    {formatTime12h(detailAppt.endTime)}
                  </div>
                </div>
                <div>
                  <div className="detail-item-label">Status</div>
                  <div className="detail-item-value">
                    <span
                      className={`mgmt-status ${STATUS_BADGE_CLASS[detailAppt.status] || 'muted'}`}
                    >
                      {detailAppt.status}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="detail-section">
              <div className="detail-section-title">Notes</div>
              <div className="detail-notes">
                {detailAppt.notes || 'No notes provided for this appointment.'}
              </div>
            </div>

            <div className="mgmt-modal-footer">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  const target = detailAppt;
                  setDetailAppt(null);
                  openReschedule(target);
                }}
              >
                Reschedule
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  const target = detailAppt;
                  setDetailAppt(null);
                  openEditModal(target);
                }}
              >
                Edit
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Reschedule Modal */}
      <Modal
        isOpen={Boolean(rescheduleTarget)}
        onClose={() => setRescheduleTarget(null)}
        title="Reschedule Appointment"
        subtitle={
          rescheduleTarget
            ? `${rescheduleTarget.id} · ${rescheduleTarget.patientName} with ${rescheduleTarget.doctorName}`
            : ''
        }
        size="sm"
      >
        <form onSubmit={handleRescheduleSave} noValidate>
          <div className="mgmt-form-grid">
            <div className="mgmt-form-field full">
              <label className="mgmt-form-label" htmlFor="rs-date">New Date *</label>
              <input
                id="rs-date"
                type="date"
                className="mgmt-form-input"
                value={rescheduleForm.date}
                onChange={(e) => setRescheduleForm({ ...rescheduleForm, date: e.target.value })}
              />
            </div>

            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="rs-start">Start Time *</label>
              <input
                id="rs-start"
                type="time"
                className="mgmt-form-input"
                value={rescheduleForm.startTime}
                onChange={(e) =>
                  setRescheduleForm({ ...rescheduleForm, startTime: e.target.value })
                }
              />
            </div>

            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="rs-end">End Time *</label>
              <input
                id="rs-end"
                type="time"
                className="mgmt-form-input"
                value={rescheduleForm.endTime}
                onChange={(e) =>
                  setRescheduleForm({ ...rescheduleForm, endTime: e.target.value })
                }
              />
            </div>

            {rescheduleError && (
              <div className="mgmt-form-field full">
                <span className="mgmt-form-error">{rescheduleError}</span>
              </div>
            )}
          </div>

          <div className="mgmt-modal-footer">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setRescheduleTarget(null)}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Confirm Reschedule
            </button>
          </div>
        </form>
      </Modal>

      {/* Cancel Appointment Confirmation Modal */}
      <Modal
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title="Cancel Appointment"
        subtitle="Confirm appointment cancellation"
        size="sm"
      >
        <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
          Are you sure you want to cancel appointment <strong>{cancelTarget?.id}</strong> for{' '}
          <strong>{cancelTarget?.patientName}</strong> on {cancelTarget?.date}?
        </p>
        <div className="mgmt-modal-footer">
          <button type="button" className="btn btn-ghost" onClick={() => setCancelTarget(null)}>
            Keep Appointment
          </button>
          <button type="button" className="btn btn-danger" onClick={handleConfirmCancel}>
            Cancel Appointment
          </button>
        </div>
      </Modal>
    </div>
  );
}
