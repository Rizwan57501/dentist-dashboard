import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FiMenu,
  FiSearch,
  FiX,
  FiBell,
  FiMessageSquare,
  FiSettings,
  FiHelpCircle,
  FiChevronDown,
  FiUser,
  FiLogOut,
  FiLock,
} from 'react-icons/fi';
import { initialMessages } from '../../data/messagesData';
import { seedNotificationsFromClinicData } from '../../data/notificationsData';
import { defaultUserProfile } from '../../data/settingsData';
import { readStoredData } from '../../utils/storage';
import { useAuth } from '../../context/useAuth';
import './Header.css';

export default function Header({ onMenuClick }) {
  const { logout } = useAuth();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [messages, setMessages] = useState(() =>
    readStoredData('dentacare_messages_v1', initialMessages)
  );
  const [notifications, setNotifications] = useState(() =>
    readStoredData('dentacare_notifications_v1', seedNotificationsFromClinicData())
  );
  const [userProfile, setUserProfile] = useState(() =>
    readStoredData('dentacare_user_profile_v1', defaultUserProfile)
  );

  const dropRef = useRef(null);
  const notifRef = useRef(null);
  const navigate = useNavigate();

  // Keep Header badges & dropdown synced with localStorage updates
  useEffect(() => {
    const syncHandler = () => {
      setMessages(readStoredData('dentacare_messages_v1', initialMessages));
      setNotifications(
        readStoredData('dentacare_notifications_v1', seedNotificationsFromClinicData())
      );
      setUserProfile(
        readStoredData('dentacare_user_profile_v1', defaultUserProfile)
      );
    };
    window.addEventListener('dentacare:storage', syncHandler);
    window.addEventListener('storage', syncHandler);
    return () => {
      window.removeEventListener('dentacare:storage', syncHandler);
      window.removeEventListener('storage', syncHandler);
    };
  }, []);

  // Close dropdowns on outside click or Escape key
  useEffect(() => {
    const handleMouseDown = (e) => {
      if (dropRef.current && !dropRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setDropdownOpen(false);
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const unreadMessagesCount = messages.filter((m) => !m.read).length;
  const unreadNotifsCount = notifications.filter((n) => !n.read).length;

  const handleDropdownAction = (path) => {
    setDropdownOpen(false);
    if (path) {
      navigate(path);
    }
  };

  const handleSignOut = () => {
    setDropdownOpen(false);
    logout();
    navigate('/login', { replace: true });
  };

  const handleNotificationClick = (notif) => {
    const updated = notifications.map((n) =>
      n.id === notif.id ? { ...n, read: true } : n
    );
    setNotifications(updated);
    try {
      localStorage.setItem('dentacare_notifications_v1', JSON.stringify(updated));
      window.dispatchEvent(
        new CustomEvent('dentacare:storage', { detail: { key: 'dentacare_notifications_v1' } })
      );
    } catch {
      // Ignore storage errors
    }
    setNotifOpen(false);
    if (notif.link) {
      navigate(notif.link);
    }
  };

  const handleMarkAllRead = () => {
    const updated = notifications.map((n) => ({ ...n, read: true }));
    setNotifications(updated);
    try {
      localStorage.setItem('dentacare_notifications_v1', JSON.stringify(updated));
      window.dispatchEvent(
        new CustomEvent('dentacare:storage', { detail: { key: 'dentacare_notifications_v1' } })
      );
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <header className="header">
      {/* Mobile / Tablet Sidebar Toggle */}
      <button
        type="button"
        className="header-menu-btn"
        onClick={onMenuClick}
        aria-label="Open navigation menu"
      >
        <FiMenu size={20} />
      </button>

      {/* Search */}
      <div className="header-search">
        <FiSearch className="header-search-icon" aria-hidden="true" />
        <input
          type="text"
          className="header-search-input"
          placeholder="Search patients, doctors, appointments..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          aria-label="Search clinic records"
        />
        {searchQuery && (
          <button
            type="button"
            className="header-search-clear"
            onClick={() => setSearchQuery('')}
            aria-label="Clear search"
          >
            <FiX size={14} />
          </button>
        )}
      </div>

      {/* Right Actions */}
      <div className="header-right">
        <button
          type="button"
          className="header-icon-btn"
          title="Help Center"
          aria-label="Help Center"
          onClick={() => navigate('/help')}
        >
          <FiHelpCircle />
        </button>

        <button
          type="button"
          className="header-icon-btn"
          title="Messages"
          aria-label={`Messages (${unreadMessagesCount} unread)`}
          onClick={() => navigate('/messages')}
        >
          <FiMessageSquare />
          {unreadMessagesCount > 0 && (
            <span className="header-notif-badge header-notif-badge--green">
              {unreadMessagesCount}
            </span>
          )}
        </button>

        {/* Notifications Dropdown */}
        <div ref={notifRef} className="header-notif-wrap">
          <button
            type="button"
            className={`header-icon-btn${notifOpen ? ' active' : ''}`}
            title="Notifications"
            aria-label={`Notifications (${unreadNotifsCount} unread)`}
            aria-expanded={notifOpen}
            onClick={() => setNotifOpen((v) => !v)}
          >
            <FiBell />
            {unreadNotifsCount > 0 && (
              <span className="header-notif-badge">{unreadNotifsCount}</span>
            )}
          </button>

          {notifOpen && (
            <div className="header-notif-dropdown" role="dialog" aria-label="Notifications">
              <div className="header-notif-head">
                <span className="header-notif-title">Notifications</span>
                {unreadNotifsCount > 0 && (
                  <button
                    type="button"
                    className="header-notif-mark"
                    onClick={handleMarkAllRead}
                  >
                    Mark all read
                  </button>
                )}
              </div>

              <div className="header-notif-list">
                {notifications.length === 0 ? (
                  <div className="header-notif-empty">No notifications.</div>
                ) : (
                  notifications.slice(0, 5).map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      className={`header-notif-item${n.read ? '' : ' unread'}`}
                      onClick={() => handleNotificationClick(n)}
                    >
                      <span
                        className={`header-notif-dot${n.read ? ' read' : ''}`}
                        aria-hidden="true"
                      />
                      <div className="header-notif-content">
                        <div className="header-notif-item-title">{n.title}</div>
                        <div className="header-notif-item-sub">{n.message}</div>
                        <div className="header-notif-item-time">{n.timestamp}</div>
                      </div>
                    </button>
                  ))
                )}
              </div>

              <div className="header-notif-foot">
                <button
                  type="button"
                  className="header-notif-viewall"
                  onClick={() => {
                    setNotifOpen(false);
                    navigate('/notifications');
                  }}
                >
                  View All Notifications
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="header-sep" aria-hidden="true" />

        {/* Profile Dropdown */}
        <div ref={dropRef} className="header-user-wrap">
          <button
            type="button"
            className={`header-user${dropdownOpen ? ' open' : ''}`}
            onClick={() => setDropdownOpen((v) => !v)}
            aria-expanded={dropdownOpen}
            aria-haspopup="menu"
          >
            <div className="header-user-avatar">
              {userProfile.avatarUrl ? (
                <img
                  src={userProfile.avatarUrl}
                  alt={userProfile.fullName}
                  style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }}
                />
              ) : (
                userProfile.fullName
                  .replace(/^Dr\.\s*/i, '')
                  .split(' ')
                  .filter(Boolean)
                  .slice(0, 2)
                  .map((p) => p[0].toUpperCase())
                  .join('') || 'DK'
              )}
            </div>
            <div className="header-user-info">
              <div className="header-user-name">{userProfile.fullName}</div>
              <div className="header-user-role">{userProfile.jobTitle}</div>
            </div>
            <FiChevronDown className="header-chevron" aria-hidden="true" />
          </button>

          {dropdownOpen && (
            <div className="header-dropdown" role="menu">
              <button
                type="button"
                className="header-dropdown-item"
                role="menuitem"
                onClick={() => handleDropdownAction('/settings')}
              >
                <FiUser size={15} /> My Profile
              </button>
              <button
                type="button"
                className="header-dropdown-item"
                role="menuitem"
                onClick={() => handleDropdownAction('/settings')}
              >
                <FiSettings size={15} /> Settings
              </button>
              <button
                type="button"
                className="header-dropdown-item"
                role="menuitem"
                onClick={() => handleDropdownAction('/settings')}
              >
                <FiLock size={15} /> Change Password
              </button>
              <div className="header-dropdown-sep" role="separator" />
              <button
                type="button"
                className="header-dropdown-item danger"
                role="menuitem"
                onClick={handleSignOut}
              >
                <FiLogOut size={15} /> Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
