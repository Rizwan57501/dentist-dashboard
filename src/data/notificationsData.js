import { initialAppointments, getLocalTodayStr, formatTime12h } from './appointmentsData';
import { initialInvoices } from './invoicesData';
import { initialPayments } from './paymentsData';
import { initialInventory, deriveStockStatus } from './inventoryData';
import { defaultNotificationSettings } from './settingsData';
import { readStoredData } from '../utils/storage';

export const NOTIFICATION_CATEGORIES = [
  'Appointments',
  'Payments',
  'Patients',
  'Inventory',
  'System',
];

export function seedNotificationsFromClinicData() {
  const todayStr = getLocalTodayStr();
  const appointments = readStoredData('dentacare_appointments_v1', initialAppointments);
  const invoices = readStoredData('dentacare_invoices_v1', initialInvoices);
  const payments = readStoredData('dentacare_payments_v1', initialPayments);
  const prefs = readStoredData('dentacare_notification_settings_v1', defaultNotificationSettings);

  const notifications = [];

  // Upcoming / today appointment alert
  const todayAppt = appointments.find((a) => a.date === todayStr && a.status !== 'Cancelled');
  if (prefs.appointments && todayAppt) {
    notifications.push({
      id: 'NTF-101',
      category: 'Appointments',
      title: `Upcoming Appointment: ${todayAppt.patientName}`,
      message: `${todayAppt.treatment} with ${todayAppt.doctorName} at ${formatTime12h(todayAppt.startTime)}.`,
      timestamp: 'Today, 08:30 AM',
      read: false,
      link: '/appointments',
    });
  }

  // Newly recorded payment
  const latestPayment = payments[0];
  if (prefs.payments && latestPayment) {
    notifications.push({
      id: 'NTF-102',
      category: 'Payments',
      title: `Payment Recorded (${latestPayment.id})`,
      message: `Received $${Number(latestPayment.amount).toFixed(2)} via ${latestPayment.method} from ${latestPayment.patientName} for ${latestPayment.invoiceId}.`,
      timestamp: 'Today, 09:45 AM',
      read: false,
      link: '/payments',
    });
  }

  // Overdue invoice alert
  const overdueInv = invoices.find((i) => i.status === 'Overdue');
  if (prefs.payments && overdueInv) {
    notifications.push({
      id: 'NTF-103',
      category: 'Payments',
      title: `Overdue Invoice ${overdueInv.id}`,
      message: `${overdueInv.patientName} has an overdue balance of $${Number(overdueInv.balance).toFixed(2)} (Due ${overdueInv.dueDate}).`,
      timestamp: 'Yesterday, 05:00 PM',
      read: false,
      link: '/invoices',
    });
  }

  // Low-stock / out-of-stock inventory alert
  const inventory = readStoredData('dentacare_inventory_v1', initialInventory);
  const criticalItem =
    inventory.find((i) => deriveStockStatus(i.quantity, i.minimumStock) !== 'In Stock') ||
    inventory[0];
  if (prefs.inventory && criticalItem) {
    notifications.push({
      id: 'NTF-104',
      category: 'Inventory',
      title: `Stock Alert: ${criticalItem.name}`,
      message: `Only ${criticalItem.quantity} ${criticalItem.unit} remaining (minimum level: ${criticalItem.minimumStock} ${criticalItem.unit}).`,
      timestamp: 'Yesterday, 02:15 PM',
      read: true,
      link: '/inventory',
    });
  }

  // New patient & system notifications
  if (prefs.patients) {
    notifications.push({
      id: 'NTF-105',
      category: 'Patients',
      title: 'New Patient Registration: Sophia Lee',
      message: 'Patient PT-1003 completed intake and cosmetic consultation forms.',
      timestamp: '2 days ago, 10:00 AM',
      read: true,
      link: '/patients',
    });
  }

  notifications.push({
    id: 'NTF-106',
    category: 'System',
    title: 'Clinic Schedule Synced',
    message: 'All doctor availability and room assignments are up to date.',
    timestamp: '2 days ago, 08:00 AM',
    read: true,
    link: '/dashboard',
  });

  return notifications;
}
