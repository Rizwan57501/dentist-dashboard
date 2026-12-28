import { useState, useMemo } from 'react';
import {
  FiPlus,
  FiSearch,
  FiUsers,
  FiUserPlus,
  FiRepeat,
  FiUserCheck,
  FiEye,
  FiEdit2,
  FiTrash2,
} from 'react-icons/fi';
import Modal from '../../components/Modal/Modal';
import { initialPatients } from '../../data/patientsData';
import { useLocalStorageState, isValidEmail, isValidPhone, getNextPrefixedId } from '../../utils/storage';
import '../../styles/management.css';

const STATUS_BADGE = {
  Active:    'green',
  New:       'teal',
  Returning: 'amber',
  Inactive:  'muted',
};

const EMPTY_FORM = {
  id: '',
  fullName: '',
  age: '',
  gender: 'Female',
  phone: '',
  email: '',
  address: '',
  medicalNotes: '',
  status: 'New',
};

function getInitials(name) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

export default function Patients() {
  const [patients, setPatients] = useLocalStorageState('dentacare_patients_v1', initialPatients);

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [genderFilter, setGenderFilter] = useState('All');

  // Modals
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});

  const [detailPatient, setDetailPatient] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Statistics
  const stats = useMemo(() => ({
    total: patients.length,
    newCount: patients.filter((p) => p.status === 'New').length,
    returning: patients.filter((p) => p.status === 'Returning').length,
    active: patients.filter((p) => p.status === 'Active').length,
  }), [patients]);

  // Filtered list
  const filteredPatients = useMemo(() => {
    const q = search.trim().toLowerCase();
    return patients.filter((p) => {
      const matchesSearch =
        !q ||
        p.fullName.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'All' || p.status === statusFilter;
      const matchesGender = genderFilter === 'All' || p.gender === genderFilter;
      return matchesSearch && matchesStatus && matchesGender;
    });
  }, [patients, search, statusFilter, genderFilter]);

  const hasActiveFilters = search !== '' || statusFilter !== 'All' || genderFilter !== 'All';

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('All');
    setGenderFilter('All');
  };

  // Form Handlers
  const openAddModal = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, id: getNextPrefixedId(patients, 'PT', 1001) });
    setErrors({});
    setFormOpen(true);
  };

  const openEditModal = (patient) => {
    setEditingId(patient.id);
    setForm({
      id: patient.id,
      fullName: patient.fullName,
      age: String(patient.age),
      gender: patient.gender,
      phone: patient.phone,
      email: patient.email,
      address: patient.address,
      medicalNotes: patient.medicalNotes,
      status: patient.status,
    });
    setErrors({});
    setFormOpen(true);
  };

  const validateForm = () => {
    const nextErrors = {};
    if (!form.fullName.trim()) nextErrors.fullName = 'Full name is required.';
    if (!form.id.trim()) {
      nextErrors.id = 'Patient ID is required.';
    } else if (
      !editingId &&
      patients.some((p) => p.id.toLowerCase() === form.id.trim().toLowerCase())
    ) {
      nextErrors.id = 'Patient ID already exists.';
    }

    const ageNum = Number(form.age);
    if (!form.age.toString().trim() || Number.isNaN(ageNum) || ageNum < 1 || ageNum > 120) {
      nextErrors.age = 'Enter a valid age (1–120).';
    }

    if (!form.phone.trim()) {
      nextErrors.phone = 'Phone number is required.';
    } else if (!isValidPhone(form.phone)) {
      nextErrors.phone = 'Enter a valid phone number.';
    }

    if (!form.email.trim()) {
      nextErrors.email = 'Email address is required.';
    } else if (!isValidEmail(form.email)) {
      nextErrors.email = 'Enter a valid email address.';
    }

    if (!form.address.trim()) nextErrors.address = 'Address is required.';

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    const todayStr = new Date().toISOString().slice(0, 10);

    if (editingId) {
      setPatients((prev) =>
        prev.map((p) =>
          p.id === editingId
            ? {
                ...p,
                id: form.id.trim(),
                fullName: form.fullName.trim(),
                age: Number(form.age),
                gender: form.gender,
                phone: form.phone.trim(),
                email: form.email.trim(),
                address: form.address.trim(),
                medicalNotes: form.medicalNotes.trim(),
                status: form.status,
              }
            : p
        )
      );
    } else {
      const newPatient = {
        id: form.id.trim(),
        fullName: form.fullName.trim(),
        age: Number(form.age),
        gender: form.gender,
        phone: form.phone.trim(),
        email: form.email.trim(),
        address: form.address.trim(),
        medicalNotes: form.medicalNotes.trim() || 'No medical notes recorded.',
        lastVisit: todayStr,
        status: form.status,
        appointmentHistory: [],
        treatmentHistory: [],
      };
      setPatients((prev) => [newPatient, ...prev]);
    }

    setFormOpen(false);
  };

  const handleDeleteConfirm = () => {
    if (!deleteTarget) return;
    setPatients((prev) => prev.filter((p) => p.id !== deleteTarget.id));
    setDeleteTarget(null);
  };

  return (
    <div className="mgmt-page">
      {/* Page Header */}
      <div className="mgmt-header">
        <div>
          <h1 className="mgmt-title">Patients</h1>
          <p className="mgmt-subtitle">Manage your dental clinic patients.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openAddModal}>
          <FiPlus size={16} /> Add Patient
        </button>
      </div>

      {/* Statistics */}
      <div className="mgmt-stats-grid">
        <div className="card mgmt-stat-card">
          <div className="mgmt-stat-icon" style={{ background: 'rgba(27, 107, 80, 0.10)', color: '#1B6B50' }}>
            <FiUsers />
          </div>
          <div>
            <div className="mgmt-stat-label">Total Patients</div>
            <div className="mgmt-stat-value">{stats.total}</div>
          </div>
        </div>

        <div className="card mgmt-stat-card">
          <div className="mgmt-stat-icon" style={{ background: 'rgba(13, 148, 136, 0.10)', color: '#0D9488' }}>
            <FiUserPlus />
          </div>
          <div>
            <div className="mgmt-stat-label">New Patients</div>
            <div className="mgmt-stat-value">{stats.newCount}</div>
          </div>
        </div>

        <div className="card mgmt-stat-card">
          <div className="mgmt-stat-icon" style={{ background: 'rgba(217, 119, 6, 0.10)', color: '#D97706' }}>
            <FiRepeat />
          </div>
          <div>
            <div className="mgmt-stat-label">Returning Patients</div>
            <div className="mgmt-stat-value">{stats.returning}</div>
          </div>
        </div>

        <div className="card mgmt-stat-card">
          <div className="mgmt-stat-icon" style={{ background: 'rgba(22, 163, 74, 0.10)', color: '#16A34A' }}>
            <FiUserCheck />
          </div>
          <div>
            <div className="mgmt-stat-label">Active Patients</div>
            <div className="mgmt-stat-value">{stats.active}</div>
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
            placeholder="Search by patient name or ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search patients"
          />
        </div>

        <select
          className="mgmt-filter-select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by status"
        >
          <option value="All">All Statuses</option>
          <option value="Active">Active</option>
          <option value="New">New</option>
          <option value="Returning">Returning</option>
          <option value="Inactive">Inactive</option>
        </select>

        <select
          className="mgmt-filter-select"
          value={genderFilter}
          onChange={(e) => setGenderFilter(e.target.value)}
          aria-label="Filter by gender"
        >
          <option value="All">All Genders</option>
          <option value="Female">Female</option>
          <option value="Male">Male</option>
          <option value="Other">Other</option>
        </select>

        {hasActiveFilters && (
          <button type="button" className="btn btn-ghost" onClick={clearFilters}>
            Clear Filters
          </button>
        )}
      </div>

      {/* Patients Table */}
      <div className="card mgmt-table-card">
        {filteredPatients.length === 0 ? (
          <div className="mgmt-empty">
            No patients match your search or filter criteria.
          </div>
        ) : (
          <div className="mgmt-table-wrap">
            <table className="mgmt-table">
              <thead>
                <tr>
                  <th>Patient ID</th>
                  <th>Patient Name</th>
                  <th>Age</th>
                  <th>Contact</th>
                  <th>Last Visit</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredPatients.map((patient) => (
                  <tr key={patient.id}>
                    <td>
                      <span className="mgmt-id-badge">{patient.id}</span>
                    </td>
                    <td>
                      <div className="mgmt-person-cell">
                        <div className="mgmt-avatar">{getInitials(patient.fullName)}</div>
                        <div>
                          <div className="mgmt-person-name">{patient.fullName}</div>
                          <div className="mgmt-person-sub">{patient.gender}</div>
                        </div>
                      </div>
                    </td>
                    <td>{patient.age} yrs</td>
                    <td>
                      <div className="mgmt-contact-primary">{patient.phone}</div>
                      <div className="mgmt-contact-sub">{patient.email}</div>
                    </td>
                    <td>{patient.lastVisit}</td>
                    <td>
                      <span className={`mgmt-status ${STATUS_BADGE[patient.status] || 'muted'}`}>
                        {patient.status}
                      </span>
                    </td>
                    <td>
                      <div className="mgmt-actions">
                        <button
                          type="button"
                          className="mgmt-action-btn"
                          title="View Details"
                          aria-label={`View details for ${patient.fullName}`}
                          onClick={() => setDetailPatient(patient)}
                        >
                          <FiEye size={14} />
                        </button>
                        <button
                          type="button"
                          className="mgmt-action-btn"
                          title="Edit Patient"
                          aria-label={`Edit ${patient.fullName}`}
                          onClick={() => openEditModal(patient)}
                        >
                          <FiEdit2 size={14} />
                        </button>
                        <button
                          type="button"
                          className="mgmt-action-btn danger"
                          title="Delete Patient"
                          aria-label={`Delete ${patient.fullName}`}
                          onClick={() => setDeleteTarget(patient)}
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

      {/* Add / Edit Patient Modal */}
      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingId ? 'Edit Patient' : 'Add New Patient'}
        subtitle={editingId ? `Updating record ${editingId}` : 'Enter patient registration details'}
        size="md"
      >
        <form onSubmit={handleSave} noValidate>
          <div className="mgmt-form-grid">
            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="pt-name">Full Name *</label>
              <input
                id="pt-name"
                type="text"
                className={`mgmt-form-input${errors.fullName ? ' error' : ''}`}
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                placeholder="e.g. Emily Carter"
              />
              {errors.fullName && <span className="mgmt-form-error">{errors.fullName}</span>}
            </div>

            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="pt-id">Patient ID *</label>
              <input
                id="pt-id"
                type="text"
                className={`mgmt-form-input${errors.id ? ' error' : ''}`}
                value={form.id}
                onChange={(e) => setForm({ ...form, id: e.target.value })}
                disabled={Boolean(editingId)}
              />
              {errors.id && <span className="mgmt-form-error">{errors.id}</span>}
            </div>

            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="pt-age">Age *</label>
              <input
                id="pt-age"
                type="number"
                min="1"
                max="120"
                className={`mgmt-form-input${errors.age ? ' error' : ''}`}
                value={form.age}
                onChange={(e) => setForm({ ...form, age: e.target.value })}
                placeholder="32"
              />
              {errors.age && <span className="mgmt-form-error">{errors.age}</span>}
            </div>

            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="pt-gender">Gender</label>
              <select
                id="pt-gender"
                className="mgmt-form-select"
                value={form.gender}
                onChange={(e) => setForm({ ...form, gender: e.target.value })}
              >
                <option value="Female">Female</option>
                <option value="Male">Male</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="pt-phone">Phone Number *</label>
              <input
                id="pt-phone"
                type="tel"
                className={`mgmt-form-input${errors.phone ? ' error' : ''}`}
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="(555) 234-8910"
              />
              {errors.phone && <span className="mgmt-form-error">{errors.phone}</span>}
            </div>

            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="pt-email">Email *</label>
              <input
                id="pt-email"
                type="email"
                className={`mgmt-form-input${errors.email ? ' error' : ''}`}
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="patient@example.com"
              />
              {errors.email && <span className="mgmt-form-error">{errors.email}</span>}
            </div>

            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="pt-status">Patient Status</label>
              <select
                id="pt-status"
                className="mgmt-form-select"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                <option value="New">New</option>
                <option value="Active">Active</option>
                <option value="Returning">Returning</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>

            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="pt-address">Address *</label>
              <input
                id="pt-address"
                type="text"
                className={`mgmt-form-input${errors.address ? ' error' : ''}`}
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="Street, City, State"
              />
              {errors.address && <span className="mgmt-form-error">{errors.address}</span>}
            </div>

            <div className="mgmt-form-field full">
              <label className="mgmt-form-label" htmlFor="pt-notes">Medical Notes</label>
              <textarea
                id="pt-notes"
                rows={3}
                className="mgmt-form-textarea"
                value={form.medicalNotes}
                onChange={(e) => setForm({ ...form, medicalNotes: e.target.value })}
                placeholder="Allergies, sensitivities, or relevant medical history..."
              />
            </div>
          </div>

          <div className="mgmt-modal-footer">
            <button type="button" className="btn btn-ghost" onClick={() => setFormOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Save Patient
            </button>
          </div>
        </form>
      </Modal>

      {/* Patient Details Modal */}
      <Modal
        isOpen={Boolean(detailPatient)}
        onClose={() => setDetailPatient(null)}
        title={detailPatient?.fullName || 'Patient Details'}
        subtitle={detailPatient ? `${detailPatient.id} · Last visit ${detailPatient.lastVisit}` : ''}
        size="lg"
      >
        {detailPatient && (
          <div>
            <div className="detail-section">
              <div className="detail-section-title">Personal Information</div>
              <div className="detail-grid">
                <div>
                  <div className="detail-item-label">Full Name</div>
                  <div className="detail-item-value">{detailPatient.fullName}</div>
                </div>
                <div>
                  <div className="detail-item-label">Patient ID</div>
                  <div className="detail-item-value">{detailPatient.id}</div>
                </div>
                <div>
                  <div className="detail-item-label">Age & Gender</div>
                  <div className="detail-item-value">
                    {detailPatient.age} years · {detailPatient.gender}
                  </div>
                </div>
                <div>
                  <div className="detail-item-label">Status</div>
                  <div className="detail-item-value">
                    <span className={`mgmt-status ${STATUS_BADGE[detailPatient.status] || 'muted'}`}>
                      {detailPatient.status}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="detail-section">
              <div className="detail-section-title">Contact Information</div>
              <div className="detail-grid">
                <div>
                  <div className="detail-item-label">Phone</div>
                  <div className="detail-item-value">{detailPatient.phone}</div>
                </div>
                <div>
                  <div className="detail-item-label">Email</div>
                  <div className="detail-item-value">{detailPatient.email}</div>
                </div>
                <div style={{ gridColumn: '1 / -1' }}>
                  <div className="detail-item-label">Address</div>
                  <div className="detail-item-value">{detailPatient.address}</div>
                </div>
              </div>
            </div>

            <div className="detail-section">
              <div className="detail-section-title">Medical Notes</div>
              <div className="detail-notes">
                {detailPatient.medicalNotes || 'No medical notes recorded.'}
              </div>
            </div>

            <div className="detail-section">
              <div className="detail-section-title">Appointment History</div>
              {detailPatient.appointmentHistory?.length ? (
                <div className="detail-history-list">
                  {detailPatient.appointmentHistory.map((apt) => (
                    <div key={apt.id} className="detail-history-item">
                      <div>
                        <strong>{apt.treatment}</strong> · {apt.doctor}
                        <div className="mgmt-contact-sub">{apt.date}</div>
                      </div>
                      <span className="mgmt-status teal">{apt.status}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="detail-notes">No appointment history recorded.</div>
              )}
            </div>

            <div className="detail-section">
              <div className="detail-section-title">Treatment History</div>
              {detailPatient.treatmentHistory?.length ? (
                <div className="detail-history-list">
                  {detailPatient.treatmentHistory.map((trt) => (
                    <div key={trt.id} className="detail-history-item">
                      <div>
                        <strong>{trt.procedure}</strong> (Tooth: {trt.tooth})
                        <div className="mgmt-contact-sub">
                          {trt.date} · {trt.doctor} — {trt.notes}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="detail-notes">No treatment history recorded.</div>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Patient Record"
        subtitle="This action cannot be undone."
        size="sm"
      >
        <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
          Are you sure you want to remove <strong>{deleteTarget?.fullName}</strong> ({deleteTarget?.id}) from the clinic records?
        </p>
        <div className="mgmt-modal-footer">
          <button type="button" className="btn btn-ghost" onClick={() => setDeleteTarget(null)}>
            Cancel
          </button>
          <button type="button" className="btn btn-danger" onClick={handleDeleteConfirm}>
            Delete Patient
          </button>
        </div>
      </Modal>
    </div>
  );
}
