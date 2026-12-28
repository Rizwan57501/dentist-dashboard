import { useState, useRef } from 'react';
import {
  FiHome,
  FiUser,
  FiSliders,
  FiCalendar,
  FiBell,
  FiDatabase,
  FiDownload,
  FiUpload,
  FiRotateCcw,
} from 'react-icons/fi';
import Modal from '../../components/Modal/Modal';
import {
  defaultClinicProfile,
  defaultUserProfile,
  defaultGeneralPreferences,
  defaultAppointmentSettings,
  defaultNotificationSettings,
  exportAllClinicData,
  validateImportBackup,
  applyClinicBackup,
  resetAllDemoData,
} from '../../data/settingsData';
import { getLocalTodayStr } from '../../data/appointmentsData';
import { useLocalStorageState, isValidEmail } from '../../utils/storage';
import '../../styles/management.css';
import './Settings.css';

const SECTIONS = [
  { key: 'clinic',        label: 'Clinic Profile',        icon: FiHome },
  { key: 'user',          label: 'User Profile',          icon: FiUser },
  { key: 'preferences',   label: 'General Preferences',   icon: FiSliders },
  { key: 'appointments',  label: 'Appointment Settings',  icon: FiCalendar },
  { key: 'notifications', label: 'Notification Settings', icon: FiBell },
  { key: 'data',          label: 'Data Management',       icon: FiDatabase },
];

export default function Settings() {
  const [activeSection, setActiveSection] = useState('clinic');
  const [feedback, setFeedback] = useState(null); // { type: 'success'|'error', text: string }

  // Stored states
  const [clinicStored, setClinicStored] = useLocalStorageState(
    'dentacare_clinic_profile_v1',
    defaultClinicProfile
  );
  const [userStored, setUserStored] = useLocalStorageState(
    'dentacare_user_profile_v1',
    defaultUserProfile
  );
  const [prefsStored, setPrefsStored] = useLocalStorageState(
    'dentacare_preferences_v1',
    defaultGeneralPreferences
  );
  const [apptStored, setApptStored] = useLocalStorageState(
    'dentacare_appointment_settings_v1',
    defaultAppointmentSettings
  );
  const [notifStored, setNotifStored] = useLocalStorageState(
    'dentacare_notification_settings_v1',
    defaultNotificationSettings
  );

  // Draft forms
  const [clinicForm, setClinicForm] = useState(clinicStored);
  const [clinicErrors, setClinicErrors] = useState({});

  const [userForm, setUserForm] = useState(userStored);
  const [userErrors, setUserErrors] = useState({});

  const [prefsForm, setPrefsForm] = useState(prefsStored);

  const [apptForm, setApptForm] = useState(apptStored);
  const [apptErrors, setApptErrors] = useState({});

  const [notifForm, setNotifForm] = useState(notifStored);

  // Import & Reset modals
  const fileInputRef = useRef(null);
  const [pendingBackup, setPendingBackup] = useState(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const switchSection = (key) => {
    setActiveSection(key);
    setFeedback(null);
  };

  // ─── Save Handlers ──────────────────────────────────────────────────────────
  const handleSaveClinic = (e) => {
    e.preventDefault();
    const errs = {};
    if (!clinicForm.clinicName.trim()) errs.clinicName = 'Clinic name is required.';
    if (!clinicForm.address.trim()) errs.address = 'Address is required.';
    if (!clinicForm.phone.trim()) errs.phone = 'Phone number is required.';
    if (!clinicForm.email.trim() || !isValidEmail(clinicForm.email)) {
      errs.email = 'Valid clinic email is required.';
    }
    if (
      clinicForm.openingTime &&
      clinicForm.closingTime &&
      clinicForm.closingTime <= clinicForm.openingTime
    ) {
      errs.closingTime = 'Closing time must be after opening time.';
    }
    setClinicErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setClinicStored({ ...clinicForm, clinicName: clinicForm.clinicName.trim() });
    setFeedback({ type: 'success', text: 'Clinic profile saved.' });
  };

  const handleSaveUser = (e) => {
    e.preventDefault();
    const errs = {};
    if (!userForm.fullName.trim()) errs.fullName = 'Full name is required.';
    if (!userForm.jobTitle.trim()) errs.jobTitle = 'Job title is required.';
    if (!userForm.email.trim() || !isValidEmail(userForm.email)) {
      errs.email = 'Valid email address is required.';
    }
    setUserErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setUserStored({ ...userForm, fullName: userForm.fullName.trim() });
    setFeedback({ type: 'success', text: 'User profile saved and header updated.' });
  };

  const handleSavePrefs = (e) => {
    e.preventDefault();
    setPrefsStored(prefsForm);
    setFeedback({ type: 'success', text: 'General preferences saved.' });
  };

  const handleSaveAppt = (e) => {
    e.preventDefault();
    const errs = {};
    if (
      apptForm.openingTime &&
      apptForm.closingTime &&
      apptForm.closingTime <= apptForm.openingTime
    ) {
      errs.closingTime = 'Closing time must be after opening time.';
    }
    if (Number(apptForm.bufferMinutes) < 0) {
      errs.bufferMinutes = 'Buffer cannot be negative.';
    }
    setApptErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setApptStored({
      ...apptForm,
      defaultDuration: Number(apptForm.defaultDuration),
      bufferMinutes: Number(apptForm.bufferMinutes || 0),
    });
    setFeedback({ type: 'success', text: 'Appointment settings saved.' });
  };

  const handleSaveNotif = (e) => {
    e.preventDefault();
    setNotifStored(notifForm);
    setFeedback({ type: 'success', text: 'Notification preferences saved.' });
  };

  // ─── Data Management ────────────────────────────────────────────────────────
  const handleExportJson = () => {
    const payload = exportAllClinicData();
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `dentacare-backup-${getLocalTodayStr()}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setFeedback({ type: 'success', text: 'Clinic data backup exported as JSON.' });
  };

  const handleFileSelected = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const check = validateImportBackup(parsed);
        if (!check.valid) {
          setFeedback({ type: 'error', text: check.error });
          return;
        }
        setPendingBackup({ parsed, keysCount: check.keysCount, fileName: file.name });
      } catch {
        setFeedback({ type: 'error', text: 'Malformed JSON file. Import cancelled without changes.' });
      }
    };
    reader.readAsText(file);
  };

  const handleConfirmImport = () => {
    if (!pendingBackup) return;
    applyClinicBackup(pendingBackup.parsed);
    // Refresh local drafts from imported storage
    setClinicForm({ ...defaultClinicProfile, ...(pendingBackup.parsed.data.dentacare_clinic_profile_v1 || {}) });
    setUserForm({ ...defaultUserProfile, ...(pendingBackup.parsed.data.dentacare_user_profile_v1 || {}) });
    setPrefsForm({ ...defaultGeneralPreferences, ...(pendingBackup.parsed.data.dentacare_preferences_v1 || {}) });
    setApptForm({ ...defaultAppointmentSettings, ...(pendingBackup.parsed.data.dentacare_appointment_settings_v1 || {}) });
    setNotifForm({ ...defaultNotificationSettings, ...(pendingBackup.parsed.data.dentacare_notification_settings_v1 || {}) });
    setPendingBackup(null);
    setFeedback({
      type: 'success',
      text: `Imported ${pendingBackup.keysCount} clinic data sets. Previous data was backed up automatically.`,
    });
  };

  const handleConfirmReset = () => {
    resetAllDemoData();
    setClinicForm(defaultClinicProfile);
    setUserForm(defaultUserProfile);
    setPrefsForm(defaultGeneralPreferences);
    setApptForm(defaultAppointmentSettings);
    setNotifForm(defaultNotificationSettings);
    setResetConfirmOpen(false);
    setFeedback({
      type: 'success',
      text: 'All supported DentaCare demo data has been reset to initial defaults.',
    });
  };

  return (
    <div className="mgmt-page">
      {/* Page Header */}
      <div className="mgmt-header">
        <div>
          <h1 className="mgmt-title">Settings</h1>
          <p className="mgmt-subtitle">
            Manage your clinic information, account preferences, and application configuration.
          </p>
        </div>
      </div>

      <div className="settings-shell">
        {/* Left Navigation */}
        <nav className="card settings-nav" aria-label="Settings sections">
          {SECTIONS.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              className={`settings-nav-btn${activeSection === key ? ' active' : ''}`}
              onClick={() => switchSection(key)}
            >
              <Icon size={16} aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        {/* Right Content Panel */}
        <div className="card settings-panel">
          {feedback && (
            <div className={`settings-banner ${feedback.type}`} role="status">
              {feedback.text}
            </div>
          )}

          {/* 1. Clinic Profile */}
          {activeSection === 'clinic' && (
            <form onSubmit={handleSaveClinic} noValidate>
              <div className="settings-panel-head">
                <h2 className="settings-panel-title">Clinic Profile</h2>
                <p className="settings-panel-sub">Update clinic contact details and operating hours.</p>
              </div>

              <div className="mgmt-form-grid">
                <div className="mgmt-form-field">
                  <label className="mgmt-form-label" htmlFor="cl-name">Clinic Name *</label>
                  <input
                    id="cl-name"
                    type="text"
                    className={`mgmt-form-input${clinicErrors.clinicName ? ' error' : ''}`}
                    value={clinicForm.clinicName}
                    onChange={(e) => setClinicForm({ ...clinicForm, clinicName: e.target.value })}
                  />
                  {clinicErrors.clinicName && <span className="mgmt-form-error">{clinicErrors.clinicName}</span>}
                </div>

                <div className="mgmt-form-field">
                  <label className="mgmt-form-label" htmlFor="cl-logo">Clinic Logo URL (Optional)</label>
                  <input
                    id="cl-logo"
                    type="url"
                    className="mgmt-form-input"
                    value={clinicForm.logoUrl}
                    onChange={(e) => setClinicForm({ ...clinicForm, logoUrl: e.target.value })}
                    placeholder="https://..."
                  />
                </div>

                <div className="mgmt-form-field full">
                  <label className="mgmt-form-label" htmlFor="cl-addr">Address *</label>
                  <input
                    id="cl-addr"
                    type="text"
                    className={`mgmt-form-input${clinicErrors.address ? ' error' : ''}`}
                    value={clinicForm.address}
                    onChange={(e) => setClinicForm({ ...clinicForm, address: e.target.value })}
                  />
                  {clinicErrors.address && <span className="mgmt-form-error">{clinicErrors.address}</span>}
                </div>

                <div className="mgmt-form-field">
                  <label className="mgmt-form-label" htmlFor="cl-phone">Phone *</label>
                  <input
                    id="cl-phone"
                    type="tel"
                    className={`mgmt-form-input${clinicErrors.phone ? ' error' : ''}`}
                    value={clinicForm.phone}
                    onChange={(e) => setClinicForm({ ...clinicForm, phone: e.target.value })}
                  />
                  {clinicErrors.phone && <span className="mgmt-form-error">{clinicErrors.phone}</span>}
                </div>

                <div className="mgmt-form-field">
                  <label className="mgmt-form-label" htmlFor="cl-email">Email *</label>
                  <input
                    id="cl-email"
                    type="email"
                    className={`mgmt-form-input${clinicErrors.email ? ' error' : ''}`}
                    value={clinicForm.email}
                    onChange={(e) => setClinicForm({ ...clinicForm, email: e.target.value })}
                  />
                  {clinicErrors.email && <span className="mgmt-form-error">{clinicErrors.email}</span>}
                </div>

                <div className="mgmt-form-field">
                  <label className="mgmt-form-label" htmlFor="cl-web">Website</label>
                  <input
                    id="cl-web"
                    type="text"
                    className="mgmt-form-input"
                    value={clinicForm.website}
                    onChange={(e) => setClinicForm({ ...clinicForm, website: e.target.value })}
                  />
                </div>

                <div className="mgmt-form-field">
                  <label className="mgmt-form-label" htmlFor="cl-days">Working Days</label>
                  <input
                    id="cl-days"
                    type="text"
                    className="mgmt-form-input"
                    value={clinicForm.workingDays}
                    onChange={(e) => setClinicForm({ ...clinicForm, workingDays: e.target.value })}
                  />
                </div>

                <div className="mgmt-form-field">
                  <label className="mgmt-form-label" htmlFor="cl-open">Opening Time</label>
                  <input
                    id="cl-open"
                    type="time"
                    className="mgmt-form-input"
                    value={clinicForm.openingTime}
                    onChange={(e) => setClinicForm({ ...clinicForm, openingTime: e.target.value })}
                  />
                </div>

                <div className="mgmt-form-field">
                  <label className="mgmt-form-label" htmlFor="cl-close">Closing Time</label>
                  <input
                    id="cl-close"
                    type="time"
                    className={`mgmt-form-input${clinicErrors.closingTime ? ' error' : ''}`}
                    value={clinicForm.closingTime}
                    onChange={(e) => setClinicForm({ ...clinicForm, closingTime: e.target.value })}
                  />
                  {clinicErrors.closingTime && <span className="mgmt-form-error">{clinicErrors.closingTime}</span>}
                </div>
              </div>

              <div className="mgmt-modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setClinicForm(clinicStored)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">Save Clinic Profile</button>
              </div>
            </form>
          )}

          {/* 2. User Profile */}
          {activeSection === 'user' && (
            <form onSubmit={handleSaveUser} noValidate>
              <div className="settings-panel-head">
                <h2 className="settings-panel-title">User Profile</h2>
                <p className="settings-panel-sub">Update administrator display details shown in the dashboard header.</p>
              </div>

              <div className="mgmt-form-grid">
                <div className="mgmt-form-field">
                  <label className="mgmt-form-label" htmlFor="usr-name">Full Name *</label>
                  <input
                    id="usr-name"
                    type="text"
                    className={`mgmt-form-input${userErrors.fullName ? ' error' : ''}`}
                    value={userForm.fullName}
                    onChange={(e) => setUserForm({ ...userForm, fullName: e.target.value })}
                  />
                  {userErrors.fullName && <span className="mgmt-form-error">{userErrors.fullName}</span>}
                </div>

                <div className="mgmt-form-field">
                  <label className="mgmt-form-label" htmlFor="usr-title">Job Title *</label>
                  <input
                    id="usr-title"
                    type="text"
                    className={`mgmt-form-input${userErrors.jobTitle ? ' error' : ''}`}
                    value={userForm.jobTitle}
                    onChange={(e) => setUserForm({ ...userForm, jobTitle: e.target.value })}
                  />
                  {userErrors.jobTitle && <span className="mgmt-form-error">{userErrors.jobTitle}</span>}
                </div>

                <div className="mgmt-form-field">
                  <label className="mgmt-form-label" htmlFor="usr-email">Email *</label>
                  <input
                    id="usr-email"
                    type="email"
                    className={`mgmt-form-input${userErrors.email ? ' error' : ''}`}
                    value={userForm.email}
                    onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                  />
                  {userErrors.email && <span className="mgmt-form-error">{userErrors.email}</span>}
                </div>

                <div className="mgmt-form-field">
                  <label className="mgmt-form-label" htmlFor="usr-phone">Phone</label>
                  <input
                    id="usr-phone"
                    type="tel"
                    className="mgmt-form-input"
                    value={userForm.phone}
                    onChange={(e) => setUserForm({ ...userForm, phone: e.target.value })}
                  />
                </div>

                <div className="mgmt-form-field full">
                  <label className="mgmt-form-label" htmlFor="usr-avatar">Profile Image URL (Optional)</label>
                  <input
                    id="usr-avatar"
                    type="url"
                    className="mgmt-form-input"
                    value={userForm.avatarUrl}
                    onChange={(e) => setUserForm({ ...userForm, avatarUrl: e.target.value })}
                    placeholder="https://..."
                  />
                </div>
              </div>

              <div className="mgmt-modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setUserForm(userStored)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">Save User Profile</button>
              </div>
            </form>
          )}

          {/* 3. General Preferences */}
          {activeSection === 'preferences' && (
            <form onSubmit={handleSavePrefs}>
              <div className="settings-panel-head">
                <h2 className="settings-panel-title">General Preferences</h2>
                <p className="settings-panel-sub">Configure display formats and default dashboard period.</p>
              </div>

              <div className="settings-banner info">
                Note: Changing currency preference is saved for clinic configuration and does not alter or convert existing stored invoice or payment amounts.
              </div>

              <div className="mgmt-form-grid">
                <div className="mgmt-form-field">
                  <label className="mgmt-form-label" htmlFor="pref-curr">Currency</label>
                  <select
                    id="pref-curr"
                    className="mgmt-form-select"
                    value={prefsForm.currency}
                    onChange={(e) => setPrefsForm({ ...prefsForm, currency: e.target.value })}
                  >
                    <option value="USD">USD ($)</option>
                    <option value="PKR">PKR (Rs)</option>
                    <option value="GBP">GBP (£)</option>
                    <option value="EUR">EUR (€)</option>
                  </select>
                </div>

                <div className="mgmt-form-field">
                  <label className="mgmt-form-label" htmlFor="pref-date">Date Format</label>
                  <select
                    id="pref-date"
                    className="mgmt-form-select"
                    value={prefsForm.dateFormat}
                    onChange={(e) => setPrefsForm({ ...prefsForm, dateFormat: e.target.value })}
                  >
                    <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                    <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                    <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                  </select>
                </div>

                <div className="mgmt-form-field">
                  <label className="mgmt-form-label" htmlFor="pref-time">Time Format</label>
                  <select
                    id="pref-time"
                    className="mgmt-form-select"
                    value={prefsForm.timeFormat}
                    onChange={(e) => setPrefsForm({ ...prefsForm, timeFormat: e.target.value })}
                  >
                    <option value="12h">12-hour (AM/PM)</option>
                    <option value="24h">24-hour</option>
                  </select>
                </div>

                <div className="mgmt-form-field">
                  <label className="mgmt-form-label" htmlFor="pref-period">Default Dashboard Period</label>
                  <select
                    id="pref-period"
                    className="mgmt-form-select"
                    value={prefsForm.defaultDashboardPeriod}
                    onChange={(e) =>
                      setPrefsForm({ ...prefsForm, defaultDashboardPeriod: e.target.value })
                    }
                  >
                    <option value="Weekly">Weekly</option>
                    <option value="Monthly">Monthly</option>
                    <option value="Yearly">Yearly</option>
                  </select>
                </div>
              </div>

              <div className="mgmt-modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setPrefsForm(prefsStored)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">Save Preferences</button>
              </div>
            </form>
          )}

          {/* 4. Appointment Settings */}
          {activeSection === 'appointments' && (
            <form onSubmit={handleSaveAppt} noValidate>
              <div className="settings-panel-head">
                <h2 className="settings-panel-title">Appointment Settings</h2>
                <p className="settings-panel-sub">Set default scheduling rules for new appointments.</p>
              </div>

              <div className="mgmt-form-grid">
                <div className="mgmt-form-field">
                  <label className="mgmt-form-label" htmlFor="ap-dur">Default Duration</label>
                  <select
                    id="ap-dur"
                    className="mgmt-form-select"
                    value={apptForm.defaultDuration}
                    onChange={(e) => setApptForm({ ...apptForm, defaultDuration: Number(e.target.value) })}
                  >
                    <option value={15}>15 minutes</option>
                    <option value={30}>30 minutes</option>
                    <option value={45}>45 minutes</option>
                    <option value={60}>60 minutes</option>
                  </select>
                </div>

                <div className="mgmt-form-field">
                  <label className="mgmt-form-label" htmlFor="ap-buf">Appointment Buffer (min)</label>
                  <input
                    id="ap-buf"
                    type="number"
                    min="0"
                    step="5"
                    className={`mgmt-form-input${apptErrors.bufferMinutes ? ' error' : ''}`}
                    value={apptForm.bufferMinutes}
                    onChange={(e) => setApptForm({ ...apptForm, bufferMinutes: e.target.value })}
                  />
                  {apptErrors.bufferMinutes && <span className="mgmt-form-error">{apptErrors.bufferMinutes}</span>}
                </div>

                <div className="mgmt-form-field full">
                  <label className="mgmt-form-label" htmlFor="ap-days">Working Days</label>
                  <input
                    id="ap-days"
                    type="text"
                    className="mgmt-form-input"
                    value={apptForm.workingDays}
                    onChange={(e) => setApptForm({ ...apptForm, workingDays: e.target.value })}
                  />
                </div>

                <div className="mgmt-form-field">
                  <label className="mgmt-form-label" htmlFor="ap-open">Opening Time</label>
                  <input
                    id="ap-open"
                    type="time"
                    className="mgmt-form-input"
                    value={apptForm.openingTime}
                    onChange={(e) => setApptForm({ ...apptForm, openingTime: e.target.value })}
                  />
                </div>

                <div className="mgmt-form-field">
                  <label className="mgmt-form-label" htmlFor="ap-close">Closing Time</label>
                  <input
                    id="ap-close"
                    type="time"
                    className={`mgmt-form-input${apptErrors.closingTime ? ' error' : ''}`}
                    value={apptForm.closingTime}
                    onChange={(e) => setApptForm({ ...apptForm, closingTime: e.target.value })}
                  />
                  {apptErrors.closingTime && <span className="mgmt-form-error">{apptErrors.closingTime}</span>}
                </div>
              </div>

              <div className="mgmt-modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setApptForm(apptStored)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">Save Appointment Settings</button>
              </div>
            </form>
          )}

          {/* 5. Notification Settings */}
          {activeSection === 'notifications' && (
            <form onSubmit={handleSaveNotif}>
              <div className="settings-panel-head">
                <h2 className="settings-panel-title">Notification Settings</h2>
                <p className="settings-panel-sub">
                  Control which notification categories are generated. Disabling a category preserves existing notifications.
                </p>
              </div>

              <div className="settings-toggle-list">
                {[
                  { key: 'appointments', label: 'Appointment Notifications', desc: 'Upcoming and today’s scheduled patient visits.' },
                  { key: 'payments', label: 'Payment Notifications', desc: 'Newly recorded payments and overdue invoice alerts.' },
                  { key: 'patients', label: 'Patient Notifications', desc: 'New patient registrations and intake updates.' },
                  { key: 'inventory', label: 'Inventory Alerts', desc: 'Low stock, out-of-stock, and expiry alerts.' },
                  { key: 'messages', label: 'Message Notifications', desc: 'Internal clinic messages from doctors and staff.' },
                ].map((item) => (
                  <div key={item.key} className="settings-toggle-row">
                    <div>
                      <div className="settings-toggle-title">{item.label}</div>
                      <div className="settings-toggle-desc">{item.desc}</div>
                    </div>
                    <label className="switch" aria-label={item.label}>
                      <input
                        type="checkbox"
                        checked={Boolean(notifForm[item.key])}
                        onChange={(e) =>
                          setNotifForm({ ...notifForm, [item.key]: e.target.checked })
                        }
                      />
                      <span className="switch-slider" />
                    </label>
                  </div>
                ))}
              </div>

              <div className="mgmt-modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setNotifForm(notifStored)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">Save Notification Settings</button>
              </div>
            </form>
          )}

          {/* 6. Data Management */}
          {activeSection === 'data' && (
            <div>
              <div className="settings-panel-head">
                <h2 className="settings-panel-title">Data Management</h2>
                <p className="settings-panel-sub">
                  Export, import, or reset locally stored DentaCare clinic records.
                </p>
              </div>

              <div className="data-mgmt-stack">
                <div className="data-mgmt-box">
                  <div>
                    <div className="settings-toggle-title">Export Clinic Data</div>
                    <div className="settings-toggle-desc">
                      Download all 17 DentaCare LocalStorage datasets and settings as a JSON backup.
                    </div>
                  </div>
                  <button type="button" className="btn btn-primary" onClick={handleExportJson}>
                    <FiDownload size={15} /> Export JSON
                  </button>
                </div>

                <div className="data-mgmt-box">
                  <div>
                    <div className="settings-toggle-title">Import Clinic Data</div>
                    <div className="settings-toggle-desc">
                      Restore from a previously exported DentaCare JSON backup. Current data is backed up before replacement.
                    </div>
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".json,application/json"
                    style={{ display: 'none' }}
                    onChange={handleFileSelected}
                  />
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <FiUpload size={15} /> Import JSON
                  </button>
                </div>

                <div className="data-mgmt-box danger">
                  <div>
                    <div className="settings-toggle-title" style={{ color: 'var(--danger)' }}>
                      Reset Demo Data
                    </div>
                    <div className="settings-toggle-desc">
                      Removes locally stored changes for DentaCare keys only and restores initial demo data. Unrelated browser storage is untouched.
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={() => setResetConfirmOpen(true)}
                  >
                    <FiRotateCcw size={15} /> Reset Demo Data
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Confirm Import Modal */}
      <Modal
        isOpen={Boolean(pendingBackup)}
        onClose={() => setPendingBackup(null)}
        title="Confirm Backup Import"
        subtitle={pendingBackup ? `File: ${pendingBackup.fileName}` : ''}
        size="sm"
      >
        <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
          Import <strong>{pendingBackup?.keysCount}</strong> DentaCare data sets? Your current data will be saved to a local pre-import backup before replacing.
        </p>
        <div className="mgmt-modal-footer">
          <button type="button" className="btn btn-ghost" onClick={() => setPendingBackup(null)}>
            Cancel
          </button>
          <button type="button" className="btn btn-primary" onClick={handleConfirmImport}>
            Confirm Import
          </button>
        </div>
      </Modal>

      {/* Confirm Reset Modal */}
      <Modal
        isOpen={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        title="Reset Demo Data"
        subtitle="This action cannot be undone."
        size="sm"
      >
        <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
          Are you sure you want to remove all locally stored DentaCare changes and restore the initial demonstration data?
        </p>
        <div className="mgmt-modal-footer">
          <button type="button" className="btn btn-ghost" onClick={() => setResetConfirmOpen(false)}>
            Cancel
          </button>
          <button type="button" className="btn btn-danger" onClick={handleConfirmReset}>
            Reset All Demo Data
          </button>
        </div>
      </Modal>
    </div>
  );
}
