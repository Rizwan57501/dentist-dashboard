import { getLocalTodayStr, toLocalDateStr } from './appointmentsData';

function offsetDateStr(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return toLocalDateStr(d);
}

export const INVENTORY_CATEGORIES = [
  'Dental Materials',
  'Instruments',
  'Protective Equipment',
  'Cleaning Supplies',
  'Medicines',
  'Office Supplies',
];

export const STOCK_STATUSES = ['In Stock', 'Low Stock', 'Out of Stock'];

export const MOVEMENT_TYPES = ['Stock In', 'Stock Out', 'Stock Adjustment'];

export function deriveStockStatus(quantity, minimumStock) {
  const qty = Number(quantity) || 0;
  const min = Number(minimumStock) || 0;
  if (qty <= 0) return 'Out of Stock';
  if (qty <= min) return 'Low Stock';
  return 'In Stock';
}

export function getExpiryStatus(expiryDate) {
  if (!expiryDate) return null;
  const todayStr = getLocalTodayStr();
  if (expiryDate < todayStr) return 'Expired';
  const plus30 = offsetDateStr(30);
  if (expiryDate <= plus30) return 'Expiring Soon';
  return null;
}

export function computeInventoryKPIs(items = []) {
  let totalStockValue = 0;
  let lowStockCount = 0;
  let outOfStockCount = 0;

  items.forEach((item) => {
    const qty = Math.max(0, Number(item.quantity) || 0);
    const price = Math.max(0, Number(item.purchasePrice) || 0);
    totalStockValue += qty * price;
    const st = deriveStockStatus(qty, item.minimumStock);
    if (st === 'Low Stock') lowStockCount += 1;
    if (st === 'Out of Stock') outOfStockCount += 1;
  });

  return {
    totalItems: items.length,
    totalStockValue: Number(totalStockValue.toFixed(2)),
    lowStockCount,
    outOfStockCount,
  };
}

export const initialSuppliers = [
  {
    id: 'SUP-01',
    supplierCode: 'PDS-101',
    name: 'Pacific Dental Supply',
    contactPerson: 'Rachel Morgan',
    phone: '(555) 410-8820',
    email: 'orders@pacificdental.example',
    address: '210 Harbor Blvd, Seattle, WA',
    notes: 'Primary vendor for composites, gloves, and consumables.',
  },
  {
    id: 'SUP-02',
    supplierCode: 'NWM-204',
    name: 'Northwest MedEquip',
    contactPerson: 'Kevin Brooks',
    phone: '(555) 529-1140',
    email: 'support@nwmedequip.example',
    address: '450 Industrial Way, Bellevue, WA',
    notes: 'Surgical instruments and sterilization equipment.',
  },
  {
    id: 'SUP-03',
    supplierCode: 'ACC-309',
    name: 'Apex Clinical Care',
    contactPerson: 'Linda Chen',
    phone: '(555) 688-3390',
    email: 'sales@apexclinical.example',
    address: '88 Valley Pkwy, Redmond, WA',
    notes: 'Anesthetics, topical gels, and clinic pharmaceuticals.',
  },
];

export const initialInventory = [
  {
    id: 'INV-ITEM-101',
    itemCode: 'PPE-001',
    name: 'Nitrile Dental Gloves (M)',
    category: 'Protective Equipment',
    description: 'Powder-free nitrile examination gloves, 100 per box.',
    quantity: 42,
    unit: 'boxes',
    purchasePrice: 12.5,
    sellingPrice: 0,
    minimumStock: 20,
    supplierId: 'SUP-01',
    expiryDate: offsetDateStr(365),
    location: 'Supply Closet A',
  },
  {
    id: 'INV-ITEM-102',
    itemCode: 'MAT-014',
    name: 'Composite Resin A2',
    category: 'Dental Materials',
    description: 'Light-cured nano-hybrid composite syringe, Shade A2.',
    quantity: 6,
    unit: 'syringes',
    purchasePrice: 38,
    sellingPrice: 65,
    minimumStock: 12,
    supplierId: 'SUP-01',
    expiryDate: offsetDateStr(180),
    location: 'Cabinet B2',
  },
  {
    id: 'INV-ITEM-103',
    itemCode: 'MED-008',
    name: 'Lidocaine 2% Carpules',
    category: 'Medicines',
    description: 'Local anesthetic carpules with 1:100,000 epinephrine (50/box).',
    quantity: 8,
    unit: 'boxes',
    purchasePrice: 44,
    sellingPrice: 0,
    minimumStock: 10,
    supplierId: 'SUP-03',
    expiryDate: offsetDateStr(15), // Expiring Soon
    location: 'Pharma Drawer 1',
  },
  {
    id: 'INV-ITEM-104',
    itemCode: 'CLN-003',
    name: 'Sterilization Pouches',
    category: 'Cleaning Supplies',
    description: 'Self-sealing autoclave sterilization pouches (200/roll).',
    quantity: 0,
    unit: 'rolls',
    purchasePrice: 18,
    sellingPrice: 0,
    minimumStock: 8,
    supplierId: 'SUP-02',
    expiryDate: '',
    location: 'Sterilization Room',
  },
  {
    id: 'INV-ITEM-105',
    itemCode: 'INS-021',
    name: 'Dental Examination Mirrors',
    category: 'Instruments',
    description: 'Stainless steel #5 front-surface mouth mirrors.',
    quantity: 35,
    unit: 'units',
    purchasePrice: 9.5,
    sellingPrice: 0,
    minimumStock: 15,
    supplierId: 'SUP-02',
    expiryDate: '',
    location: 'Tray Rack 3',
  },
  {
    id: 'INV-ITEM-106',
    itemCode: 'OFF-011',
    name: 'Patient Appointment Cards',
    category: 'Office Supplies',
    description: 'Printed clinic reminder cards (500/pack).',
    quantity: 14,
    unit: 'packs',
    purchasePrice: 15,
    sellingPrice: 0,
    minimumStock: 5,
    supplierId: 'SUP-01',
    expiryDate: '',
    location: 'Reception Desk',
  },
  {
    id: 'INV-ITEM-107',
    itemCode: 'MED-012',
    name: 'Topical Fluoride Gel',
    category: 'Medicines',
    description: '1.23% APF topical fluoride gel bottle, mint flavor.',
    quantity: 5,
    unit: 'bottles',
    purchasePrice: 24,
    sellingPrice: 40,
    minimumStock: 4,
    supplierId: 'SUP-03',
    expiryDate: offsetDateStr(-10), // Expired
    location: 'Pharma Drawer 2',
  },
];

export const initialStockMovements = [
  {
    id: 'MOV-001',
    itemId: 'INV-ITEM-101',
    itemCode: 'PPE-001',
    itemName: 'Nitrile Dental Gloves (M)',
    type: 'Stock In',
    quantityChanged: 20,
    previousQty: 22,
    newQty: 42,
    reason: 'Purchase Order PO-401',
    notes: 'Monthly PPE restock.',
    date: offsetDateStr(-3),
  },
  {
    id: 'MOV-002',
    itemId: 'INV-ITEM-102',
    itemCode: 'MAT-014',
    itemName: 'Composite Resin A2',
    type: 'Stock Out',
    quantityChanged: 4,
    previousQty: 10,
    newQty: 6,
    reason: 'Clinical Usage',
    notes: 'Used in restorative rooms 1 & 2.',
    date: offsetDateStr(-1),
  },
  {
    id: 'MOV-003',
    itemId: 'INV-ITEM-104',
    itemCode: 'CLN-003',
    itemName: 'Sterilization Pouches',
    type: 'Stock Out',
    quantityChanged: 3,
    previousQty: 3,
    newQty: 0,
    reason: 'Sterilization Cycle',
    notes: 'Depleted remaining rolls.',
    date: offsetDateStr(0),
  },
];

export const initialPurchases = [
  {
    id: 'PUR-401',
    purchaseNumber: 'PO-401',
    supplierId: 'SUP-01',
    supplierName: 'Pacific Dental Supply',
    purchaseDate: offsetDateStr(-3),
    items: [
      {
        inventoryItemId: 'INV-ITEM-101',
        itemCode: 'PPE-001',
        itemName: 'Nitrile Dental Gloves (M)',
        quantity: 20,
        unitCost: 12.5,
        lineTotal: 250,
      },
    ],
    subtotal: 250,
    notes: 'Monthly PPE restock delivered.',
    status: 'Confirmed',
    stockApplied: true,
  },
  {
    id: 'PUR-402',
    purchaseNumber: 'PO-402',
    supplierId: 'SUP-02',
    supplierName: 'Northwest MedEquip',
    purchaseDate: offsetDateStr(0),
    items: [
      {
        inventoryItemId: 'INV-ITEM-104',
        itemCode: 'CLN-003',
        itemName: 'Sterilization Pouches',
        quantity: 12,
        unitCost: 18,
        lineTotal: 216,
      },
    ],
    subtotal: 216,
    notes: 'Urgent restock for sterilization room.',
    status: 'Pending',
    stockApplied: false,
  },
];
