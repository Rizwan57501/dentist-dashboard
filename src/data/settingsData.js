import { initialPatients } from './patientsData';
import { initialDoctors } from './doctorsData';
import { initialAppointments } from './appointmentsData';
import { initialTreatments } from './treatmentsData';
import { initialInvoices } from './invoicesData';
import { initialPayments } from './paymentsData';
import { initialMessages } from './messagesData';
import {
  initialInventory,
  initialSuppliers,
  initialStockMovements,
  initialPurchases,
} from './inventoryData';
import { readStoredData } from '../utils/storage';

export const defaultClinicProfile = {
  clinicName: 'DentaCare Dental Clinic',
  logoUrl: '',
  address: '1200 Health Plaza, Seattle, WA',
  phone: '(555) 100-2000',
  email: 'contact@dentacare.example',
  website: 'https://dentacare.example',
  workingDays: 'Mon – Sat',
  openingTime: '08:30',
  closingTime: '17:30',
};

export const defaultUserProfile = {
  fullName: 'Dr. Sarah Kim',
  jobTitle: 'Administrator',
  email: 'sarah.kim@dentacare.example',
  phone: '(555) 101-2401',
  avatarUrl: '',
};

export const defaultGeneralPreferences = {
  currency: 'USD',
  dateFormat: 'MM/DD/YYYY',
  timeFormat: '12h',
  defaultDashboardPeriod: 'Weekly',
};

export const defaultAppointmentSettings = {
  defaultDuration: 30,
  workingDays: 'Mon – Sat',
  openingTime: '08:30',
  closingTime: '17:30',
  bufferMinutes: 10,
};

export const defaultNotificationSettings = {
  appointments: true,
  payments: true,
  patients: true,
  inventory: true,
  messages: true,
};

const LIST_KEYS = {
  dentacare_patients_v1: initialPatients,
  dentacare_doctors_v1: initialDoctors,
  dentacare_appointments_v1: initialAppointments,
  dentacare_treatments_v1: initialTreatments,
  dentacare_invoices_v1: initialInvoices,
  dentacare_payments_v1: initialPayments,
  dentacare_messages_v1: initialMessages,
  dentacare_notifications_v1: [],
  dentacare_inventory_v1: initialInventory,
  dentacare_suppliers_v1: initialSuppliers,
  dentacare_stock_movements_v1: initialStockMovements,
  dentacare_purchases_v1: initialPurchases,
};

const OBJECT_KEYS = {
  dentacare_clinic_profile_v1: defaultClinicProfile,
  dentacare_user_profile_v1: defaultUserProfile,
  dentacare_preferences_v1: defaultGeneralPreferences,
  dentacare_appointment_settings_v1: defaultAppointmentSettings,
  dentacare_notification_settings_v1: defaultNotificationSettings,
};

export const ALL_DENTACARE_KEYS = [
  ...Object.keys(LIST_KEYS),
  ...Object.keys(OBJECT_KEYS),
];

export function exportAllClinicData() {
  const data = {};
  Object.entries(LIST_KEYS).forEach(([key, fallback]) => {
    data[key] = readStoredData(key, fallback);
  });
  Object.entries(OBJECT_KEYS).forEach(([key, fallback]) => {
    data[key] = readStoredData(key, fallback);
  });

  return {
    app: 'DentaCare',
    version: 1,
    exportedAt: new Date().toISOString(),
    data,
  };
}

export function validateImportBackup(parsed) {
  if (!parsed || typeof parsed !== 'object' || !parsed.data || typeof parsed.data !== 'object') {
    return { valid: false, error: 'Invalid backup format: missing "data" object.' };
  }

  const recognizedKeys = Object.keys(parsed.data).filter((k) =>
    ALL_DENTACARE_KEYS.includes(k)
  );
  if (recognizedKeys.length === 0) {
    return { valid: false, error: 'Backup contains no recognized DentaCare clinic data keys.' };
  }

  for (const key of recognizedKeys) {
    const val = parsed.data[key];
    if (key in LIST_KEYS && !Array.isArray(val)) {
      return { valid: false, error: `Invalid data type for "${key}": expected an array.` };
    }
    if (key in OBJECT_KEYS && (typeof val !== 'object' || val === null || Array.isArray(val))) {
      return { valid: false, error: `Invalid data type for "${key}": expected an object.` };
    }
  }

  return { valid: true, keysCount: recognizedKeys.length };
}

export function applyClinicBackup(parsed) {
  // Create a backup snapshot of current data before replacing
  const previousSnapshot = exportAllClinicData();
  try {
    localStorage.setItem(
      'dentacare_pre_import_backup_v1',
      JSON.stringify(previousSnapshot)
    );
  } catch {
    // Ignore quota errors for pre-import snapshot
  }

  Object.keys(parsed.data).forEach((key) => {
    if (!ALL_DENTACARE_KEYS.includes(key)) return;
    localStorage.setItem(key, JSON.stringify(parsed.data[key]));
  });

  window.dispatchEvent(new CustomEvent('dentacare:storage', { detail: { key: 'import' } }));
}

export function resetAllDemoData() {
  ALL_DENTACARE_KEYS.forEach((key) => {
    localStorage.removeItem(key);
  });
  window.dispatchEvent(new CustomEvent('dentacare:storage', { detail: { key: 'reset' } }));
}
