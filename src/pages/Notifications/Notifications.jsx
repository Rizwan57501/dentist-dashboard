import { useState, useMemo } from 'react';
import {
  FiBell,
  FiCheckCircle,
  FiCheck,
  FiTrash2,
} from 'react-icons/fi';
import Modal from '../../components/Modal/Modal';
import {
  NOTIFICATION_CATEGORIES,
  seedNotificationsFromClinicData,
} from '../../data/notificationsData';
import { useLocalStorageState } from '../../utils/storage';
import '../../styles/management.css';
import './Notifications.css';

const CATEGORY_BADGE = {
  Appointments: 'teal',
  Payments:     'green',
  Patients:     'amber',
  Inventory:    'red',
  System:       'muted',
};

export default function Notifications() {
  const [notifications, setNotifications] = useLocalStorageState(
    'dentacare_notifications_v1',
    seedNotificationsFromClinicData()
  );

  const [readFilter, setReadFilter] = useState('all'); // all | unread
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const filtered = useMemo(() => {
    return notifications.filter((n) => {
      const matchesRead = readFilter === 'all' || !n.read;
      const matchesCat = categoryFilter === 'All' || n.category === categoryFilter;
      return matchesRead && matchesCat;
    });
  }, [notifications, readFilter, categoryFilter]);

  const toggleRead = (id) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: !n.read } : n))
    );
  };

  const markAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const deleteNotification = (id) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  const clearAllNotifications = () => {
    setNotifications([]);
    setClearConfirmOpen(false);
  };

  return (
    <div className="mgmt-page">
      {/* Header */}
      <div className="mgmt-header">
        <div>
          <h1 className="mgmt-title">Notifications</h1>
          <p className="mgmt-subtitle">
            Stay updated on appointments, payments, patients, and inventory.
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={markAllAsRead}
            disabled={unreadCount === 0}
          >
            <FiCheckCircle size={15} /> Mark All as Read
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => setClearConfirmOpen(true)}
            disabled={notifications.length === 0}
          >
            <FiTrash2 size={15} /> Clear All
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card mgmt-toolbar">
        <div style={{ display: 'flex', gap: 6 }}>
          <button
            type="button"
            className={`btn ${readFilter === 'all' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setReadFilter('all')}
          >
            <FiBell size={14} /> All Notifications ({notifications.length})
          </button>
          <button
            type="button"
            className={`btn ${readFilter === 'unread' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setReadFilter('unread')}
          >
            Unread ({unreadCount})
          </button>
        </div>

        <select
          className="mgmt-filter-select"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filter by notification category"
          style={{ marginLeft: 'auto' }}
        >
          <option value="All">All Categories</option>
          {NOTIFICATION_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {/* Notifications List */}
      <div className="card notif-list-card">
        {filtered.length === 0 ? (
          <div className="mgmt-empty">No notifications to display.</div>
        ) : (
          filtered.map((n) => (
            <div key={n.id} className={`notif-row${n.read ? '' : ' unread'}`}>
              <div className="notif-row-left">
                <span className={`notif-dot${n.read ? ' read' : ''}`} aria-hidden="true" />
                <div className="notif-content">
                  <div className="notif-title-row">
                    <span className="notif-title">{n.title}</span>
                    <span className={`mgmt-status ${CATEGORY_BADGE[n.category] || 'muted'}`}>
                      {n.category}
                    </span>
                  </div>
                  <div className="notif-msg">{n.message}</div>
                  <div className="notif-time">{n.timestamp}</div>
                </div>
              </div>

              <div className="notif-actions">
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => toggleRead(n.id)}
                >
                  <FiCheck size={14} />
                  {n.read ? 'Mark Unread' : 'Mark Read'}
                </button>
                <button
                  type="button"
                  className="mgmt-action-btn danger"
                  title="Delete Notification"
                  aria-label={`Delete ${n.title}`}
                  onClick={() => deleteNotification(n.id)}
                >
                  <FiTrash2 size={14} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Clear All Confirmation Modal */}
      <Modal
        isOpen={clearConfirmOpen}
        onClose={() => setClearConfirmOpen(false)}
        title="Clear All Notifications"
        subtitle="This will remove all notifications from your center."
        size="sm"
      >
        <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
          Are you sure you want to clear all {notifications.length} notifications?
        </p>
        <div className="mgmt-modal-footer">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => setClearConfirmOpen(false)}
          >
            Cancel
          </button>
          <button type="button" className="btn btn-danger" onClick={clearAllNotifications}>
            Clear All
          </button>
        </div>
      </Modal>
    </div>
  );
}
