import { useState, useMemo } from 'react';
import {
  FiPlus,
  FiSearch,
  FiActivity,
  FiCheckCircle,
  FiGrid,
  FiStar,
  FiEye,
  FiEdit2,
  FiPower,
  FiTrash2,
} from 'react-icons/fi';
import Modal from '../../components/Modal/Modal';
import {
  initialTreatments,
  TREATMENT_CATEGORIES,
} from '../../data/treatmentsData';
import { useLocalStorageState, getNextPrefixedId } from '../../utils/storage';
import '../../styles/management.css';

const STATUS_BADGE = {
  Active:   'green',
  Inactive: 'muted',
};

const EMPTY_FORM = {
  id: '',
  name: '',
  category: TREATMENT_CATEGORIES[0],
  description: '',
  price: '',
  duration: '30',
  status: 'Active',
};

export default function Treatments() {
  const [treatments, setTreatments] = useLocalStorageState(
    'dentacare_treatments_v1',
    initialTreatments
  );

  // Filters
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  // Modals
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});

  const [detailTreatment, setDetailTreatment] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  // 4 Dynamic KPI Cards
  const stats = useMemo(() => {
    const categories = new Set(treatments.map((t) => t.category));
    return {
      total: treatments.length,
      active: treatments.filter((t) => t.status === 'Active').length,
      categories: categories.size,
      popular: treatments.filter((t) => t.popular).length,
    };
  }, [treatments]);

  // Filtered table rows
  const filteredTreatments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return treatments.filter((t) => {
      const matchesSearch =
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.id.toLowerCase().includes(q);
      const matchesCat = categoryFilter === 'All' || t.category === categoryFilter;
      const matchesStatus = statusFilter === 'All' || t.status === statusFilter;
      return matchesSearch && matchesCat && matchesStatus;
    });
  }, [treatments, search, categoryFilter, statusFilter]);

  const hasActiveFilters = search !== '' || categoryFilter !== 'All' || statusFilter !== 'All';

  const clearFilters = () => {
    setSearch('');
    setCategoryFilter('All');
    setStatusFilter('All');
  };

  // Add / Edit Handlers
  const openAddModal = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, id: getNextPrefixedId(treatments, 'TRT', 101) });
    setErrors({});
    setFormOpen(true);
  };

  const openEditModal = (treatment) => {
    setEditingId(treatment.id);
    setForm({
      id: treatment.id,
      name: treatment.name,
      category: treatment.category,
      description: treatment.description || '',
      price: String(treatment.price),
      duration: String(treatment.duration),
      status: treatment.status,
    });
    setErrors({});
    setFormOpen(true);
  };

  const validateForm = () => {
    const nextErrors = {};
    if (!form.id.trim()) {
      nextErrors.id = 'Treatment ID is required.';
    } else if (
      !editingId &&
      treatments.some((t) => t.id.toLowerCase() === form.id.trim().toLowerCase())
    ) {
      nextErrors.id = 'Treatment ID already exists.';
    }

    if (!form.name.trim()) {
      nextErrors.name = 'Treatment name is required.';
    }

    if (!form.category) {
      nextErrors.category = 'Category is required.';
    }

    const priceNum = Number(form.price);
    if (form.price === '' || Number.isNaN(priceNum) || priceNum < 0) {
      nextErrors.price = 'Price must be a valid non-negative amount.';
    }

    const durationNum = Number(form.duration);
    if (form.duration === '' || Number.isNaN(durationNum) || durationNum <= 0) {
      nextErrors.duration = 'Duration must be a positive number of minutes.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    const record = {
      id: form.id.trim(),
      name: form.name.trim(),
      category: form.category,
      description: form.description.trim() || 'Standard dental clinic procedure.',
      price: Number(form.price),
      duration: Math.round(Number(form.duration)),
      status: form.status,
      popular: editingId
        ? Boolean(treatments.find((t) => t.id === editingId)?.popular)
        : false,
    };

    if (editingId) {
      setTreatments((prev) => prev.map((t) => (t.id === editingId ? record : t)));
    } else {
      setTreatments((prev) => [record, ...prev]);
    }
    setFormOpen(false);
  };

  const toggleStatus = (treatment) => {
    const nextStatus = treatment.status === 'Active' ? 'Inactive' : 'Active';
    setTreatments((prev) =>
      prev.map((t) => (t.id === treatment.id ? { ...t, status: nextStatus } : t))
    );
    if (detailTreatment?.id === treatment.id) {
      setDetailTreatment((prev) => (prev ? { ...prev, status: nextStatus } : null));
    }
  };

  const handleDeleteConfirm = () => {
    if (!deleteTarget) return;
    setTreatments((prev) => prev.filter((t) => t.id !== deleteTarget.id));
    setDeleteTarget(null);
  };

  return (
    <div className="mgmt-page">
      {/* Page Header */}
      <div className="mgmt-header">
        <div>
          <h1 className="mgmt-title">Treatments & Services</h1>
          <p className="mgmt-subtitle">Manage dental treatments, services, and pricing.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openAddModal}>
          <FiPlus size={16} /> Add Treatment
        </button>
      </div>

      {/* 4 Dynamic KPI Cards */}
      <div className="mgmt-stats-grid">
        <div className="card mgmt-stat-card">
          <div className="mgmt-stat-icon" style={{ background: 'rgba(27, 107, 80, 0.10)', color: '#1B6B50' }}>
            <FiActivity />
          </div>
          <div>
            <div className="mgmt-stat-label">Total Treatments</div>
            <div className="mgmt-stat-value">{stats.total}</div>
          </div>
        </div>

        <div className="card mgmt-stat-card">
          <div className="mgmt-stat-icon" style={{ background: 'rgba(22, 163, 74, 0.10)', color: '#16A34A' }}>
            <FiCheckCircle />
          </div>
          <div>
            <div className="mgmt-stat-label">Active Treatments</div>
            <div className="mgmt-stat-value">{stats.active}</div>
          </div>
        </div>

        <div className="card mgmt-stat-card">
          <div className="mgmt-stat-icon" style={{ background: 'rgba(13, 148, 136, 0.10)', color: '#0D9488' }}>
            <FiGrid />
          </div>
          <div>
            <div className="mgmt-stat-label">Treatment Categories</div>
            <div className="mgmt-stat-value">{stats.categories}</div>
          </div>
        </div>

        <div className="card mgmt-stat-card">
          <div className="mgmt-stat-icon" style={{ background: 'rgba(217, 119, 6, 0.10)', color: '#D97706' }}>
            <FiStar />
          </div>
          <div>
            <div className="mgmt-stat-label">Popular Treatments</div>
            <div className="mgmt-stat-value">{stats.popular}</div>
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
            placeholder="Search by treatment name or ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search treatments"
          />
        </div>

        <select
          className="mgmt-filter-select"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filter by category"
        >
          <option value="All">All Categories</option>
          {TREATMENT_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <select
          className="mgmt-filter-select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by status"
        >
          <option value="All">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
        </select>

        {hasActiveFilters && (
          <button type="button" className="btn btn-ghost" onClick={clearFilters}>
            Clear Filters
          </button>
        )}
      </div>

      {/* Treatments Table */}
      <div className="card mgmt-table-card">
        {filteredTreatments.length === 0 ? (
          <div className="mgmt-empty">
            No treatments match your search or filter criteria.
          </div>
        ) : (
          <div className="mgmt-table-wrap">
            <table className="mgmt-table">
              <thead>
                <tr>
                  <th>Treatment ID</th>
                  <th>Treatment Name</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Duration</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredTreatments.map((trt) => (
                  <tr key={trt.id}>
                    <td>
                      <span className="mgmt-id-badge">{trt.id}</span>
                    </td>
                    <td>
                      <div className="mgmt-person-name">{trt.name}</div>
                    </td>
                    <td>{trt.category}</td>
                    <td>
                      <strong>${trt.price.toLocaleString()}</strong>
                    </td>
                    <td>{trt.duration} min</td>
                    <td>
                      <span className={`mgmt-status ${STATUS_BADGE[trt.status] || 'muted'}`}>
                        {trt.status}
                      </span>
                    </td>
                    <td>
                      <div className="mgmt-actions">
                        <button
                          type="button"
                          className="mgmt-action-btn"
                          title="View Details"
                          aria-label={`View details for ${trt.name}`}
                          onClick={() => setDetailTreatment(trt)}
                        >
                          <FiEye size={14} />
                        </button>
                        <button
                          type="button"
                          className="mgmt-action-btn"
                          title="Edit Treatment"
                          aria-label={`Edit ${trt.name}`}
                          onClick={() => openEditModal(trt)}
                        >
                          <FiEdit2 size={14} />
                        </button>
                        <button
                          type="button"
                          className="mgmt-action-btn"
                          title={trt.status === 'Active' ? 'Deactivate' : 'Activate'}
                          aria-label={`${trt.status === 'Active' ? 'Deactivate' : 'Activate'} ${trt.name}`}
                          onClick={() => toggleStatus(trt)}
                        >
                          <FiPower size={14} />
                        </button>
                        <button
                          type="button"
                          className="mgmt-action-btn danger"
                          title="Delete Treatment"
                          aria-label={`Delete ${trt.name}`}
                          onClick={() => setDeleteTarget(trt)}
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

      {/* Add / Edit Treatment Modal */}
      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingId ? 'Edit Treatment' : 'Add New Treatment'}
        subtitle={editingId ? `Updating ${editingId}` : 'Configure dental service and pricing'}
        size="md"
      >
        <form onSubmit={handleSave} noValidate>
          <div className="mgmt-form-grid">
            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="trt-id">Treatment ID *</label>
              <input
                id="trt-id"
                type="text"
                className={`mgmt-form-input${errors.id ? ' error' : ''}`}
                value={form.id}
                onChange={(e) => setForm({ ...form, id: e.target.value })}
                disabled={Boolean(editingId)}
              />
              {errors.id && <span className="mgmt-form-error">{errors.id}</span>}
            </div>

            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="trt-status">Status</label>
              <select
                id="trt-status"
                className="mgmt-form-select"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>

            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="trt-name">Treatment Name *</label>
              <input
                id="trt-name"
                type="text"
                className={`mgmt-form-input${errors.name ? ' error' : ''}`}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Routine Cleaning"
              />
              {errors.name && <span className="mgmt-form-error">{errors.name}</span>}
            </div>

            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="trt-category">Category *</label>
              <select
                id="trt-category"
                className={`mgmt-form-select${errors.category ? ' error' : ''}`}
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                {TREATMENT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              {errors.category && <span className="mgmt-form-error">{errors.category}</span>}
            </div>

            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="trt-price">Price ($) *</label>
              <input
                id="trt-price"
                type="number"
                min="0"
                step="0.01"
                className={`mgmt-form-input${errors.price ? ' error' : ''}`}
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                placeholder="120"
              />
              {errors.price && <span className="mgmt-form-error">{errors.price}</span>}
            </div>

            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="trt-duration">Duration (minutes) *</label>
              <input
                id="trt-duration"
                type="number"
                min="1"
                step="5"
                className={`mgmt-form-input${errors.duration ? ' error' : ''}`}
                value={form.duration}
                onChange={(e) => setForm({ ...form, duration: e.target.value })}
                placeholder="45"
              />
              {errors.duration && <span className="mgmt-form-error">{errors.duration}</span>}
            </div>

            <div className="mgmt-form-field full">
              <label className="mgmt-form-label" htmlFor="trt-desc">Description</label>
              <textarea
                id="trt-desc"
                rows={3}
                className="mgmt-form-textarea"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Procedure scope, clinical details, and patient prep..."
              />
            </div>
          </div>

          <div className="mgmt-modal-footer">
            <button type="button" className="btn btn-ghost" onClick={() => setFormOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Save Treatment
            </button>
          </div>
        </form>
      </Modal>

      {/* Treatment Details Modal */}
      <Modal
        isOpen={Boolean(detailTreatment)}
        onClose={() => setDetailTreatment(null)}
        title={detailTreatment?.name || 'Treatment Details'}
        subtitle={detailTreatment ? `${detailTreatment.id} · ${detailTreatment.category}` : ''}
        size="md"
      >
        {detailTreatment && (
          <div>
            <div className="detail-section">
              <div className="detail-section-title">Service Information</div>
              <div className="detail-grid">
                <div>
                  <div className="detail-item-label">Treatment ID</div>
                  <div className="detail-item-value">{detailTreatment.id}</div>
                </div>
                <div>
                  <div className="detail-item-label">Category</div>
                  <div className="detail-item-value">{detailTreatment.category}</div>
                </div>
                <div>
                  <div className="detail-item-label">Price</div>
                  <div className="detail-item-value">${detailTreatment.price.toLocaleString()}</div>
                </div>
                <div>
                  <div className="detail-item-label">Duration</div>
                  <div className="detail-item-value">{detailTreatment.duration} minutes</div>
                </div>
                <div>
                  <div className="detail-item-label">Status</div>
                  <div className="detail-item-value">
                    <span className={`mgmt-status ${STATUS_BADGE[detailTreatment.status] || 'muted'}`}>
                      {detailTreatment.status}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="detail-section">
              <div className="detail-section-title">Description</div>
              <div className="detail-notes">
                {detailTreatment.description || 'No description provided.'}
              </div>
            </div>

            <div className="mgmt-modal-footer">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => toggleStatus(detailTreatment)}
              >
                {detailTreatment.status === 'Active' ? 'Deactivate' : 'Activate'}
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  const target = detailTreatment;
                  setDetailTreatment(null);
                  openEditModal(target);
                }}
              >
                Edit Treatment
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Treatment"
        subtitle="Existing appointments using this treatment will keep their original record."
        size="sm"
      >
        <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
          Are you sure you want to delete <strong>{deleteTarget?.name}</strong> ({deleteTarget?.id})?
        </p>
        <div className="mgmt-modal-footer">
          <button type="button" className="btn btn-ghost" onClick={() => setDeleteTarget(null)}>
            Cancel
          </button>
          <button type="button" className="btn btn-danger" onClick={handleDeleteConfirm}>
            Delete Treatment
          </button>
        </div>
      </Modal>
    </div>
  );
}
