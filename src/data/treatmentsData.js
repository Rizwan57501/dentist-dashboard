export const TREATMENT_CATEGORIES = [
  'General Dentistry',
  'Cosmetic Dentistry',
  'Orthodontics',
  'Endodontics',
  'Oral Surgery',
];

export const initialTreatments = [
  {
    id: 'TRT-101',
    name: 'Routine Cleaning',
    category: 'General Dentistry',
    description: 'Comprehensive dental prophylaxis, plaque removal, polishing, and fluoride application.',
    price: 120,
    duration: 45,
    status: 'Active',
    popular: true,
  },
  {
    id: 'TRT-102',
    name: 'Composite Filling',
    category: 'General Dentistry',
    description: 'Tooth-colored resin restoration for treating cavities and minor enamel fractures.',
    price: 185,
    duration: 45,
    status: 'Active',
    popular: true,
  },
  {
    id: 'TRT-103',
    name: 'Root Canal Therapy',
    category: 'Endodontics',
    description: 'Endodontic treatment to remove infected pulp, disinfect canals, and seal the tooth.',
    price: 850,
    duration: 60,
    status: 'Active',
    popular: true,
  },
  {
    id: 'TRT-104',
    name: 'Tooth Extraction',
    category: 'Oral Surgery',
    description: 'Safe surgical or simple extraction of damaged, decayed, or impacted teeth.',
    price: 260,
    duration: 45,
    status: 'Active',
    popular: false,
  },
  {
    id: 'TRT-105',
    name: 'Teeth Whitening',
    category: 'Cosmetic Dentistry',
    description: 'In-office clinical bleaching treatment for brighter, stain-free enamel.',
    price: 390,
    duration: 45,
    status: 'Active',
    popular: true,
  },
  {
    id: 'TRT-106',
    name: 'Dental Checkup & X-Ray',
    category: 'General Dentistry',
    description: 'Full oral examination with digital bitewing radiographs and periodontal screening.',
    price: 95,
    duration: 30,
    status: 'Active',
    popular: true,
  },
  {
    id: 'TRT-107',
    name: 'Crown Placement',
    category: 'Cosmetic Dentistry',
    description: 'Custom-fitted porcelain or ceramic crown restoration for structurally weakened teeth.',
    price: 1150,
    duration: 60,
    status: 'Active',
    popular: false,
  },
  {
    id: 'TRT-108',
    name: 'Orthodontic Adjustment',
    category: 'Orthodontics',
    description: 'Scheduled braces wire tensioning or clear aligner progression check.',
    price: 160,
    duration: 30,
    status: 'Active',
    popular: false,
  },
];

export function getActiveTreatmentNames() {
  let list = initialTreatments;
  try {
    const raw = localStorage.getItem('dentacare_treatments_v1');
    if (raw) list = JSON.parse(raw);
  } catch {
    list = initialTreatments;
  }
  return list.filter((t) => t.status === 'Active').map((t) => t.name);
}
