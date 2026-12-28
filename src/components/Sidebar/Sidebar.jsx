import { useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import {
  FiGrid,
  FiCalendar,
  FiUsers,
  FiUserCheck,
  FiActivity,
  FiFileText,
  FiCreditCard,
  FiPackage,
  FiBarChart2,
  FiSettings,
  FiHelpCircle,
  FiX,
} from 'react-icons/fi';
import './Sidebar.css';

const mainMenuItems = [
  { label: 'Overview',     to: '/dashboard',    icon: FiGrid },
  { label: 'Appointments', to: '/appointments', icon: FiCalendar },
  { label: 'Patients',     to: '/patients',     icon: FiUsers },
  { label: 'Doctors',      to: '/doctors',      icon: FiUserCheck },
  { label: 'Treatments',   to: '/treatments',   icon: FiActivity },
  { label: 'Invoices',     to: '/invoices',     icon: FiFileText },
  { label: 'Payments',     to: '/payments',     icon: FiCreditCard },
  { label: 'Inventory',    to: '/inventory',    icon: FiPackage },
  { label: 'Reports',      to: '/reports',      icon: FiBarChart2 },
];

const preferenceItems = [
  { label: 'Settings',    to: '/settings', icon: FiSettings },
  { label: 'Help Center', to: '/help',     icon: FiHelpCircle },
];

export default function Sidebar({ isOpen, onClose }) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const renderNavList = (items) => (
    <ul className="sidebar-list">
      {items.map(({ label, to, icon: Icon }) => (
        <li key={to}>
          <NavLink
            to={to}
            onClick={onClose}
            className={({ isActive }) =>
              `sidebar-link${isActive ? ' active' : ''}`
            }
          >
            <Icon className="sidebar-link-icon" size={18} aria-hidden="true" />
            <span className="sidebar-link-label">{label}</span>
          </NavLink>
        </li>
      ))}
    </ul>
  );

  return (
    <>
      {isOpen && (
        <div
          className="sidebar-backdrop"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`sidebar${isOpen ? ' open' : ''}`}
        aria-label="Sidebar Navigation"
      >
        {/* Clinic Logo + Name */}
        <div className="sidebar-brand">
          <NavLink to="/dashboard" className="sidebar-brand-link" onClick={onClose}>
            <div className="sidebar-logo" aria-hidden="true">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M7 3C4.8 3 3 4.8 3 7c0 2.5 1.2 4.3 2 6.8.7 2.2 1.2 5.2 2.8 5.2 1.1 0 1.6-1.8 2.2-3.4.4-1 1.6-1 2 0 .6 1.6 1.1 3.4 2.2 3.4 1.6 0 2.1-3 2.8-5.2.8-2.5 2-4.3 2-6.8 0-2.2-1.8-4-4-4-1.3 0-2.4.6-3 1.4C11.4 3.6 10.3 3 9 3H7z" />
              </svg>
            </div>
            <div className="sidebar-brand-text">
              <span className="sidebar-brand-name">DentaCare</span>
              <span className="sidebar-brand-sub">Dental Clinic</span>
            </div>
          </NavLink>

          <button
            type="button"
            className="sidebar-close-btn"
            onClick={onClose}
            aria-label="Close navigation menu"
          >
            <FiX size={18} />
          </button>
        </div>

        {/* Navigation Sections */}
        <nav className="sidebar-nav" aria-label="Main navigation">
          <div className="sidebar-section">
            <div className="sidebar-section-label">Main Menu</div>
            {renderNavList(mainMenuItems)}
          </div>

          <div className="sidebar-section">
            <div className="sidebar-section-label">Preferences</div>
            {renderNavList(preferenceItems)}
          </div>
        </nav>

        {/* Clinic Status Footer */}
        <div className="sidebar-footer">
          <div className="sidebar-status">
            <span className="sidebar-status-dot" aria-hidden="true" />
            <span className="sidebar-status-text">Clinic Online</span>
          </div>
        </div>
      </aside>
    </>
  );
}
