export function toLocalDateStr(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getLocalTodayStr() {
  return toLocalDateStr(new Date());
}

function offsetDateStr(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return toLocalDateStr(d);
}

export function formatTime12h(hhmm) {
  if (!hhmm || !hhmm.includes(':')) return hhmm || '';
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(hour12).padStart(2, '0')}:${mStr} ${period}`;
}

export const TREATMENT_OPTIONS = [
  'Routine Cleaning',
  'Composite Filling',
  'Root Canal Therapy',
  'Tooth Extraction',
  'Teeth Whitening',
  'Dental Checkup & X-Ray',
  'Crown Placement',
  'Orthodontic Adjustment',
];

export const APPOINTMENT_STATUSES = [
  'Confirmed',
  'Waiting',
  'Completed',
  'Cancelled',
];

export const initialAppointments = [
  {
    id: 'APT-301',
    patientId: 'PT-1001',
    patientName: 'Emily Carter',
    doctorId: 'DR-201',
    doctorName: 'Dr. Sarah Kim',
    date: offsetDateStr(0),
    startTime: '09:00',
    endTime: '09:45',
    treatment: 'Routine Cleaning',
    notes: '6-month prophylaxis and fluoride treatment.',
    status: 'Completed',
  },
  {
    id: 'APT-302',
    patientId: 'PT-1002',
    patientName: 'Marcus Johnson',
    doctorId: 'DR-202',
    doctorName: 'Dr. Arjun Patel',
    date: offsetDateStr(0),
    startTime: '10:30',
    endTime: '11:30',
    treatment: 'Root Canal Therapy',
    notes: 'Follow-up endodontic session for tooth #14.',
    status: 'Confirmed',
  },
  {
    id: 'APT-303',
    patientId: 'PT-1003',
    patientName: 'Sophia Lee',
    doctorId: 'DR-201',
    doctorName: 'Dr. Sarah Kim',
    date: offsetDateStr(0),
    startTime: '11:15',
    endTime: '12:00',
    treatment: 'Teeth Whitening',
    notes: 'In-office whitening session; patient arrived early.',
    status: 'Waiting',
  },
  {
    id: 'APT-304',
    patientId: 'PT-1004',
    patientName: 'Daniel Brown',
    doctorId: 'DR-203',
    doctorName: 'Dr. Claire Nguyen',
    date: offsetDateStr(0),
    startTime: '13:00',
    endTime: '13:45',
    treatment: 'Tooth Extraction',
    notes: 'Pre-op blood pressure check required.',
    status: 'Confirmed',
  },
  {
    id: 'APT-305',
    patientId: 'PT-1005',
    patientName: 'Aisha Patel',
    doctorId: 'DR-202',
    doctorName: 'Dr. Arjun Patel',
    date: offsetDateStr(0),
    startTime: '14:30',
    endTime: '15:15',
    treatment: 'Composite Filling',
    notes: 'Cancelled by patient due to travel.',
    status: 'Cancelled',
  },
  {
    id: 'APT-306',
    patientId: 'PT-1001',
    patientName: 'Emily Carter',
    doctorId: 'DR-205',
    doctorName: 'Dr. Hannah Brooks',
    date: offsetDateStr(1),
    startTime: '10:00',
    endTime: '10:45',
    treatment: 'Dental Checkup & X-Ray',
    notes: 'Periodontal maintenance evaluation.',
    status: 'Confirmed',
  },
  {
    id: 'APT-307',
    patientId: 'PT-1002',
    patientName: 'Marcus Johnson',
    doctorId: 'DR-201',
    doctorName: 'Dr. Sarah Kim',
    date: offsetDateStr(2),
    startTime: '11:00',
    endTime: '12:00',
    treatment: 'Crown Placement',
    notes: 'Permanent porcelain crown seating.',
    status: 'Confirmed',
  },
  {
    id: 'APT-308',
    patientId: 'PT-1003',
    patientName: 'Sophia Lee',
    doctorId: 'DR-203',
    doctorName: 'Dr. Claire Nguyen',
    date: offsetDateStr(-1),
    startTime: '15:00',
    endTime: '15:30',
    treatment: 'Dental Checkup & X-Ray',
    notes: 'Completed initial panoramic imaging.',
    status: 'Completed',
  },
];
