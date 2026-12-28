import { useState, useMemo } from 'react';
import {
  FiPlus,
  FiSearch,
  FiUserCheck,
  FiCheckCircle,
  FiClock,
  FiAward,
  FiEye,
  FiEdit2,
  FiTrash2,
} from 'react-icons/fi';
import Modal from '../../components/Modal/Modal';
import { initialDoctors } from '../../data/doctorsData';
import { useLocalStorageState, isValidEmail, isValidPhone, getNextPrefixedId } from '../../utils/storage';
import '../../styles/management.css';

const AVAILABILITY_BADGE = {
  Available:    'green',
  'In Session': 'amber',
  'On Leave':   'red',
};

const SPECIALIZATIONS = [
  'General Dentistry',
  'Orthodontics',
  'Endodontics',
  'Periodontics',
  'Oral Surgery',
  'Pediatric Dentistry',
];

const EMPTY_FORM = {
  id: '',
  fullName: '',
  specialization: 'General Dentistry',
  phone: '',
  email: '',
  workingDays: '',
  workingHours: '',
  availabilityStatus: 'Available',
};

function getInitials(name) {
  const cleaned = name.replace(/^Dr\.\s*/i, '');
  return cleaned
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

export default function Doctors() {
  const [doctors, setDoctors] = useLocalStorageState('dentacare_doctors_v1', initialDoctors);

  // Filters
  const [search, setSearch] = useState('');
  const [specFilter, setSpecFilter] = useState('All');
  const [availFilter, setAvailFilter] = useState('All');

  // Modals
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});

  const [detailDoctor, setDetailDoctor] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Statistics
  const stats = useMemo(() => {
    const uniqueSpecs = new Set(doctors.map((d) => d.specialization));
    return {
      total: doctors.length,
      available: doctors.filter((d) => d.availabilityStatus === 'Available').length,
      onLeave: doctors.filter((d) => d.availabilityStatus === 'On Leave').length,
      specializations: uniqueSpecs.size,
    };
  }, [doctors]);

  // Dynamic specialization options for filter
  const specializationOptions = useMemo(() => {
    const set = new Set([...SPECIALIZATIONS, ...doctors.map((d) => d.specialization)]);
    return Array.from(set);
  }, [doctors]);

  // Filtered list
  const filteredDoctors = useMemo(() => {
    const q = search.trim().toLowerCase();
    return doctors.filter((d) => {
      const matchesSearch =
        !q ||
        d.fullName.toLowerCase().includes(q) ||
        d.id.toLowerCase().includes(q);
      const matchesSpec = specFilter === 'All' || d.specialization === specFilter;
      const matchesAvail = availFilter === 'All' || d.availabilityStatus === availFilter;
      return matchesSearch && matchesSpec && matchesAvail;
    });
  }, [doctors, search, specFilter, availFilter]);

  const hasActiveFilters = search !== '' || specFilter !== 'All' || availFilter !== 'All';

  const clearFilters = () => {
    setSearch('');
    setSpecFilter('All');
    setAvailFilter('All');
  };

  // Form Handlers
  const openAddModal = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, id: getNextPrefixedId(doctors, 'DR', 201) });
    setErrors({});
    setFormOpen(true);
  };

  const openEditModal = (doctor) => {
    setEditingId(doctor.id);
    setForm({
      id: doctor.id,
      fullName: doctor.fullName,
      specialization: doctor.specialization,
      phone: doctor.phone,
      email: doctor.email,
      workingDays: doctor.workingDays,
      workingHours: doctor.workingHours,
      availabilityStatus: doctor.availabilityStatus,
    });
    setErrors({});
    setFormOpen(true);
  };

  const validateForm = () => {
    const nextErrors = {};
    if (!form.fullName.trim()) nextErrors.fullName = 'Full name is required.';
    if (!form.id.trim()) {
      nextErrors.id = 'Doctor ID is required.';
    } else if (
      !editingId &&
      doctors.some((d) => d.id.toLowerCase() === form.id.trim().toLowerCase())
    ) {
      nextErrors.id = 'Doctor ID already exists.';
    }

    if (!form.specialization.trim()) {
      nextErrors.specialization = 'Specialization is required.';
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

    if (!form.workingDays.trim()) nextErrors.workingDays = 'Working days are required.';
    if (!form.workingHours.trim()) nextErrors.workingHours = 'Working hours are required.';

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    const payload = {
      id: form.id.trim(),
      fullName: form.fullName.trim(),
      specialization: form.specialization.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      workingDays: form.workingDays.trim(),
      workingHours: form.workingHours.trim(),
      availabilityStatus: form.availabilityStatus,
    };

    if (editingId) {
      setDoctors((prev) => prev.map((d) => (d.id === editingId ? payload : d)));
    } else {
      setDoctors((prev) => [payload, ...prev]);
    }

    setFormOpen(false);
  };

  const handleDeleteConfirm = () => {
    if (!deleteTarget) return;
    setDoctors((prev) => prev.filter((d) => d.id !== deleteTarget.id));
    setDeleteTarget(null);
  };

  return (
    <div className="mgmt-page">
      {/* Page Header */}
      <div className="mgmt-header">
        <div>
          <h1 className="mgmt-title">Doctors</h1>
          <p className="mgmt-subtitle">Manage clinic doctors and their availability.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openAddModal}>
          <FiPlus size={16} /> Add Doctor
        </button>
      </div>

      {/* Statistics */}
      <div className="mgmt-stats-grid">
        <div className="card mgmt-stat-card">
          <div className="mgmt-stat-icon" style={{ background: 'rgba(27, 107, 80, 0.10)', color: '#1B6B50' }}>
            <FiUserCheck />
          </div>
          <div>
            <div className="mgmt-stat-label">Total Doctors</div>
            <div className="mgmt-stat-value">{stats.total}</div>
          </div>
        </div>

        <div className="card mgmt-stat-card">
          <div className="mgmt-stat-icon" style={{ background: 'rgba(22, 163, 74, 0.10)', color: '#16A34A' }}>
            <FiCheckCircle />
          </div>
          <div>
            <div className="mgmt-stat-label">Available Doctors</div>
            <div className="mgmt-stat-value">{stats.available}</div>
          </div>
        </div>

        <div className="card mgmt-stat-card">
          <div className="mgmt-stat-icon" style={{ background: 'rgba(220, 38, 38, 0.10)', color: '#DC2626' }}>
            <FiClock />
          </div>
          <div>
            <div className="mgmt-stat-label">On Leave</div>
            <div className="mgmt-stat-value">{stats.onLeave}</div>
          </div>
        </div>

        <div className="card mgmt-stat-card">
          <div className="mgmt-stat-icon" style={{ background: 'rgba(13, 148, 136, 0.10)', color: '#0D9488' }}>
            <FiAward />
          </div>
          <div>
            <div className="mgmt-stat-label">Specializations</div>
            <div className="mgmt-stat-value">{stats.specializations}</div>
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
            placeholder="Search by doctor name or ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search doctors"
          />
        </div>

        <select
          className="mgmt-filter-select"
          value={specFilter}
          onChange={(e) => setSpecFilter(e.target.value)}
          aria-label="Filter by specialization"
        >
          <option value="All">All Specializations</option>
          {specializationOptions.map((spec) => (
            <option key={spec} value={spec}>
              {spec}
            </option>
          ))}
        </select>

        <select
          className="mgmt-filter-select"
          value={availFilter}
          onChange={(e) => setAvailFilter(e.target.value)}
          aria-label="Filter by availability"
        >
          <option value="All">All Availability</option>
          <option value="Available">Available</option>
          <option value="In Session">In Session</option>
          <option value="On Leave">On Leave</option>
        </select>

        {hasActiveFilters && (
          <button type="button" className="btn btn-ghost" onClick={clearFilters}>
            Clear Filters
          </button>
        )}
      </div>

      {/* Doctors Table */}
      <div className="card mgmt-table-card">
        {filteredDoctors.length === 0 ? (
          <div className="mgmt-empty">
            No doctors match your search or filter criteria.
          </div>
        ) : (
          <div className="mgmt-table-wrap">
            <table className="mgmt-table">
              <thead>
                <tr>
                  <th>Doctor Name</th>
                  <th>Doctor ID</th>
                  <th>Specialization</th>
                  <th>Contact</th>
                  <th>Availability</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredDoctors.map((doctor) => (
                  <tr key={doctor.id}>
                    <td>
                      <div className="mgmt-person-cell">
                        <div className="mgmt-avatar">{getInitials(doctor.fullName)}</div>
                        <div className="mgmt-person-name">{doctor.fullName}</div>
                      </div>
                    </td>
                    <td>
                      <span className="mgmt-id-badge">{doctor.id}</span>
                    </td>
                    <td>{doctor.specialization}</td>
                    <td>
                      <div className="mgmt-contact-primary">{doctor.phone}</div>
                      <div className="mgmt-contact-sub">{doctor.email}</div>
                    </td>
                    <td>
                      <div className="mgmt-contact-primary">{doctor.workingDays}</div>
                      <div className="mgmt-contact-sub">{doctor.workingHours}</div>
                    </td>
                    <td>
                      <span
                        className={`mgmt-status ${AVAILABILITY_BADGE[doctor.availabilityStatus] || 'muted'}`}
                      >
                        {doctor.availabilityStatus}
                      </span>
                    </td>
                    <td>
                      <div className="mgmt-actions">
                        <button
                          type="button"
                          className="mgmt-action-btn"
                          title="View Details"
                          aria-label={`View details for ${doctor.fullName}`}
                          onClick={() => setDetailDoctor(doctor)}
                        >
                          <FiEye size={14} />
                        </button>
                        <button
                          type="button"
                          className="mgmt-action-btn"
                          title="Edit Doctor"
                          aria-label={`Edit ${doctor.fullName}`}
                          onClick={() => openEditModal(doctor)}
                        >
                          <FiEdit2 size={14} />
                        </button>
                        <button
                          type="button"
                          className="mgmt-action-btn danger"
                          title="Delete Doctor"
                          aria-label={`Delete ${doctor.fullName}`}
                          onClick={() => setDeleteTarget(doctor)}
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

      {/* Add / Edit Doctor Modal */}
      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingId ? 'Edit Doctor' : 'Add New Doctor'}
        subtitle={editingId ? `Updating profile ${editingId}` : 'Enter doctor credentials and schedule'}
        size="md"
      >
        <form onSubmit={handleSave} noValidate>
          <div className="mgmt-form-grid">
            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="dr-name">Full Name *</label>
              <input
                id="dr-name"
                type="text"
                className={`mgmt-form-input${errors.fullName ? ' error' : ''}`}
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                placeholder="e.g. Dr. Sarah Kim"
              />
              {errors.fullName && <span className="mgmt-form-error">{errors.fullName}</span>}
            </div>

            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="dr-id">Doctor ID *</label>
              <input
                id="dr-id"
                type="text"
                className={`mgmt-form-input${errors.id ? ' error' : ''}`}
                value={form.id}
                onChange={(e) => setForm({ ...form, id: e.target.value })}
                disabled={Boolean(editingId)}
              />
              {errors.id && <span className="mgmt-form-error">{errors.id}</span>}
            </div>

            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="dr-spec">Specialization *</label>
              <select
                id="dr-spec"
                className={`mgmt-form-select${errors.specialization ? ' error' : ''}`}
                value={form.specialization}
                onChange={(e) => setForm({ ...form, specialization: e.target.value })}
              >
                {specializationOptions.map((spec) => (
                  <option key={spec} value={spec}>
                    {spec}
                  </option>
                ))}
              </select>
              {errors.specialization && (
                <span className="mgmt-form-error">{errors.specialization}</span>
              )}
            </div>

            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="dr-status">Availability Status</label>
              <select
                id="dr-status"
                className="mgmt-form-select"
                value={form.availabilityStatus}
                onChange={(e) => setForm({ ...form, availabilityStatus: e.target.value })}
              >
                <option value="Available">Available</option>
                <option value="In Session">In Session</option>
                <option value="On Leave">On Leave</option>
              </select>
            </div>

            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="dr-phone">Phone Number *</label>
              <input
                id="dr-phone"
                type="tel"
                className={`mgmt-form-input${errors.phone ? ' error' : ''}`}
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="(555) 101-2401"
              />
              {errors.phone && <span className="mgmt-form-error">{errors.phone}</span>}
            </div>

            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="dr-email">Email *</label>
              <input
                id="dr-email"
                type="email"
                className={`mgmt-form-input${errors.email ? ' error' : ''}`}
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="doctor@dentacare.example"
              />
              {errors.email && <span className="mgmt-form-error">{errors.email}</span>}
            </div>

            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="dr-days">Working Days *</label>
              <input
                id="dr-days"
                type="text"
                className={`mgmt-form-input${errors.workingDays ? ' error' : ''}`}
                value={form.workingDays}
                onChange={(e) => setForm({ ...form, workingDays: e.target.value })}
                placeholder="e.g. Mon – Fri"
              />
              {errors.workingDays && (
                <span className="mgmt-form-error">{errors.workingDays}</span>
              )}
            </div>

            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="dr-hours">Working Hours *</label>
              <input
                id="dr-hours"
                type="text"
                className={`mgmt-form-input${errors.workingHours ? ' error' : ''}`}
                value={form.workingHours}
                onChange={(e) => setForm({ ...form, workingHours: e.target.value })}
                placeholder="e.g. 09:00 AM – 05:00 PM"
              />
              {errors.workingHours && (
                <span className="mgmt-form-error">{errors.workingHours}</span>
              )}
            </div>
          </div>

          <div className="mgmt-modal-footer">
            <button type="button" className="btn btn-ghost" onClick={() => setFormOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Save Doctor
            </button>
          </div>
        </form>
      </Modal>

      {/* Doctor Details Modal */}
      <Modal
        isOpen={Boolean(detailDoctor)}
        onClose={() => setDetailDoctor(null)}
        title={detailDoctor?.fullName || 'Doctor Details'}
        subtitle={detailDoctor ? `${detailDoctor.id} · ${detailDoctor.specialization}` : ''}
        size="md"
      >
        {detailDoctor && (
          <div>
            <div className="detail-section">
              <div className="detail-section-title">Doctor Profile</div>
              <div className="detail-grid">
                <div>
                  <div className="detail-item-label">Full Name</div>
                  <div className="detail-item-value">{detailDoctor.fullName}</div>
                </div>
                <div>
                  <div className="detail-item-label">Doctor ID</div>
                  <div className="detail-item-value">{detailDoctor.id}</div>
                </div>
                <div>
                  <div className="detail-item-label">Specialization</div>
                  <div className="detail-item-value">{detailDoctor.specialization}</div>
                </div>
                <div>
                  <div className="detail-item-label">Status</div>
                  <div className="detail-item-value">
                    <span
                      className={`mgmt-status ${AVAILABILITY_BADGE[detailDoctor.availabilityStatus] || 'muted'}`}
                    >
                      {detailDoctor.availabilityStatus}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="detail-section">
              <div className="detail-section-title">Contact & Schedule</div>
              <div className="detail-grid">
                <div>
                  <div className="detail-item-label">Phone</div>
                  <div className="detail-item-value">{detailDoctor.phone}</div>
                </div>
                <div>
                  <div className="detail-item-label">Email</div>
                  <div className="detail-item-value">{detailDoctor.email}</div>
                </div>
                <div>
                  <div className="detail-item-label">Working Days</div>
                  <div className="detail-item-value">{detailDoctor.workingDays}</div>
                </div>
                <div>
                  <div className="detail-item-label">Working Hours</div>
                  <div className="detail-item-value">{detailDoctor.workingHours}</div>
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Remove Doctor"
        subtitle="This action cannot be undone."
        size="sm"
      >
        <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
          Are you sure you want to remove <strong>{deleteTarget?.fullName}</strong> ({deleteTarget?.id}) from the clinic roster?
        </p>
        <div className="mgmt-modal-footer">
          <button type="button" className="btn btn-ghost" onClick={() => setDeleteTarget(null)}>
            Cancel
          </button>
          <button type="button" className="btn btn-danger" onClick={handleDeleteConfirm}>
            Delete Doctor
          </button>
        </div>
      </Modal>
    </div>
  );
}
