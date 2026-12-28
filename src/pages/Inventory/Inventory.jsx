import { useState, useMemo } from 'react';
import {
  FiPlus,
  FiSearch,
  FiPackage,
  FiDollarSign,
  FiAlertTriangle,
  FiXCircle,
  FiEye,
  FiEdit2,
  FiTrash2,
  FiSliders,
  FiCheckCircle,
} from 'react-icons/fi';
import Modal from '../../components/Modal/Modal';
import {
  INVENTORY_CATEGORIES,
  STOCK_STATUSES,
  MOVEMENT_TYPES,
  deriveStockStatus,
  getExpiryStatus,
  computeInventoryKPIs,
  initialInventory,
  initialSuppliers,
  initialStockMovements,
  initialPurchases,
} from '../../data/inventoryData';
import { getLocalTodayStr } from '../../data/appointmentsData';
import { useLocalStorageState, isValidEmail, isValidPhone, getNextPrefixedId } from '../../utils/storage';
import '../../styles/management.css';
import '../../styles/billing.css';
import './Inventory.css';

const STATUS_BADGE = {
  'In Stock':     'green',
  'Low Stock':    'amber',
  'Out of Stock': 'red',
};

export default function Inventory() {
  const [inventory, setInventory] = useLocalStorageState(
    'dentacare_inventory_v1',
    initialInventory
  );
  const [suppliers, setSuppliers] = useLocalStorageState(
    'dentacare_suppliers_v1',
    initialSuppliers
  );
  const [movements, setMovements] = useLocalStorageState(
    'dentacare_stock_movements_v1',
    initialStockMovements
  );
  const [purchases, setPurchases] = useLocalStorageState(
    'dentacare_purchases_v1',
    initialPurchases
  );

  const [activeTab, setActiveTab] = useState('items'); // items | movements | suppliers | purchases

  // Items filters
  const [itemSearch, setItemSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortBy, setSortBy] = useState('name');

  // Movement filters
  const [movSearch, setMovSearch] = useState('');
  const [movTypeFilter, setMovTypeFilter] = useState('All');

  // Supplier filters
  const [supSearch, setSupSearch] = useState('');

  // Purchase filters
  const [purSearch, setPurSearch] = useState('');
  const [purStatusFilter, setPurStatusFilter] = useState('All');

  // Item Form Modal
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingItemId, setEditingItemId] = useState(null);
  const [itemForm, setItemForm] = useState({
    itemCode: '',
    name: '',
    category: INVENTORY_CATEGORIES[0],
    description: '',
    quantity: '0',
    unit: 'boxes',
    purchasePrice: '0',
    sellingPrice: '0',
    minimumStock: '5',
    supplierId: '',
    expiryDate: '',
    location: '',
  });
  const [itemErrors, setItemErrors] = useState({});
  const [detailItem, setDetailItem] = useState(null);
  const [deleteItemTarget, setDeleteItemTarget] = useState(null);

  // Stock Operation Modal
  const [opModalOpen, setOpModalOpen] = useState(false);
  const [opForm, setOpForm] = useState({
    itemId: '',
    type: 'Stock In',
    quantity: '',
    date: getLocalTodayStr(),
    reason: '',
    notes: '',
  });
  const [opError, setOpError] = useState('');

  // Supplier Modal
  const [supModalOpen, setSupModalOpen] = useState(false);
  const [editingSupId, setEditingSupId] = useState(null);
  const [supForm, setSupForm] = useState({
    supplierCode: '',
    name: '',
    contactPerson: '',
    phone: '',
    email: '',
    address: '',
    notes: '',
  });
  const [supErrors, setSupErrors] = useState({});
  const [detailSup, setDetailSup] = useState(null);
  const [deleteSupTarget, setDeleteSupTarget] = useState(null);
  const [supDeleteError, setSupDeleteError] = useState('');

  // Purchase Modal
  const [purModalOpen, setPurModalOpen] = useState(false);
  const [purForm, setPurForm] = useState({
    purchaseNumber: '',
    supplierId: '',
    purchaseDate: getLocalTodayStr(),
    items: [],
    notes: '',
    status: 'Pending',
  });
  const [purError, setPurError] = useState('');
  const [detailPur, setDetailPur] = useState(null);

  // KPIs & Alerts
  const kpis = useMemo(() => computeInventoryKPIs(inventory), [inventory]);

  const expiryAlerts = useMemo(() => {
    let expired = 0;
    let expiringSoon = 0;
    inventory.forEach((it) => {
      const exp = getExpiryStatus(it.expiryDate);
      if (exp === 'Expired') expired += 1;
      if (exp === 'Expiring Soon') expiringSoon += 1;
    });
    return { expired, expiringSoon };
  }, [inventory]);

  const supplierNameMap = useMemo(() => {
    const map = {};
    suppliers.forEach((s) => {
      map[s.id] = s.name;
    });
    return map;
  }, [suppliers]);

  // Filtered Items
  const filteredItems = useMemo(() => {
    const q = itemSearch.trim().toLowerCase();
    return [...inventory]
      .filter((it) => {
        const st = deriveStockStatus(it.quantity, it.minimumStock);
        const matchesSearch =
          !q ||
          it.name.toLowerCase().includes(q) ||
          it.itemCode.toLowerCase().includes(q);
        const matchesCat = categoryFilter === 'All' || it.category === categoryFilter;
        const matchesStatus = statusFilter === 'All' || st === statusFilter;
        return matchesSearch && matchesCat && matchesStatus;
      })
      .sort((a, b) => {
        if (sortBy === 'qty-asc') return Number(a.quantity) - Number(b.quantity);
        if (sortBy === 'qty-desc') return Number(b.quantity) - Number(a.quantity);
        if (sortBy === 'price-desc') return Number(b.purchasePrice) - Number(a.purchasePrice);
        return a.name.localeCompare(b.name);
      });
  }, [inventory, itemSearch, categoryFilter, statusFilter, sortBy]);

  // Filtered Movements
  const filteredMovements = useMemo(() => {
    const q = movSearch.trim().toLowerCase();
    return movements.filter((m) => {
      const matchesSearch =
        !q ||
        m.itemName.toLowerCase().includes(q) ||
        m.itemCode.toLowerCase().includes(q) ||
        m.reason.toLowerCase().includes(q);
      const matchesType = movTypeFilter === 'All' || m.type === movTypeFilter;
      return matchesSearch && matchesType;
    });
  }, [movements, movSearch, movTypeFilter]);

  // Filtered Suppliers
  const filteredSuppliers = useMemo(() => {
    const q = supSearch.trim().toLowerCase();
    return suppliers.filter(
      (s) =>
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.supplierCode.toLowerCase().includes(q) ||
        s.contactPerson.toLowerCase().includes(q)
    );
  }, [suppliers, supSearch]);

  // Filtered Purchases
  const filteredPurchases = useMemo(() => {
    const q = purSearch.trim().toLowerCase();
    return purchases.filter((p) => {
      const matchesSearch =
        !q ||
        p.purchaseNumber.toLowerCase().includes(q) ||
        p.supplierName.toLowerCase().includes(q);
      const matchesStatus = purStatusFilter === 'All' || p.status === purStatusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [purchases, purSearch, purStatusFilter]);

  // ─── Item CRUD ──────────────────────────────────────────────────────────────
  const openAddItem = () => {
    setEditingItemId(null);
    setItemForm({
      itemCode: getNextPrefixedId(inventory, 'ITM', 101, 'itemCode'),
      name: '',
      category: INVENTORY_CATEGORIES[0],
      description: '',
      quantity: '0',
      unit: 'boxes',
      purchasePrice: '0',
      sellingPrice: '0',
      minimumStock: '5',
      supplierId: suppliers[0]?.id || '',
      expiryDate: '',
      location: '',
    });
    setItemErrors({});
    setItemModalOpen(true);
  };

  const openEditItem = (it) => {
    setEditingItemId(it.id);
    setItemForm({
      itemCode: it.itemCode,
      name: it.name,
      category: it.category,
      description: it.description || '',
      quantity: String(it.quantity),
      unit: it.unit,
      purchasePrice: String(it.purchasePrice),
      sellingPrice: String(it.sellingPrice || 0),
      minimumStock: String(it.minimumStock),
      supplierId: it.supplierId || '',
      expiryDate: it.expiryDate || '',
      location: it.location || '',
    });
    setItemErrors({});
    setItemModalOpen(true);
  };

  const handleSaveItem = (e) => {
    e.preventDefault();
    const errs = {};
    if (!itemForm.itemCode.trim()) {
      errs.itemCode = 'Item code is required.';
    } else if (
      !editingItemId &&
      inventory.some((it) => it.itemCode.toLowerCase() === itemForm.itemCode.trim().toLowerCase())
    ) {
      errs.itemCode = 'Item code already exists.';
    }
    if (!itemForm.name.trim()) errs.name = 'Item name is required.';
    if (Number(itemForm.quantity) < 0 || Number.isNaN(Number(itemForm.quantity))) {
      errs.quantity = 'Quantity must be 0 or greater.';
    }
    if (Number(itemForm.purchasePrice) < 0 || Number.isNaN(Number(itemForm.purchasePrice))) {
      errs.purchasePrice = 'Purchase price cannot be negative.';
    }
    if (Number(itemForm.minimumStock) < 0 || Number.isNaN(Number(itemForm.minimumStock))) {
      errs.minimumStock = 'Minimum stock cannot be negative.';
    }
    if (!itemForm.unit.trim()) errs.unit = 'Unit is required.';
    setItemErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const payload = {
      id: editingItemId || `INV-ITEM-${Date.now()}`,
      itemCode: itemForm.itemCode.trim(),
      name: itemForm.name.trim(),
      category: itemForm.category,
      description: itemForm.description.trim(),
      quantity: Number(itemForm.quantity),
      unit: itemForm.unit.trim(),
      purchasePrice: Number(itemForm.purchasePrice),
      sellingPrice: Number(itemForm.sellingPrice || 0),
      minimumStock: Number(itemForm.minimumStock),
      supplierId: itemForm.supplierId,
      expiryDate: itemForm.expiryDate,
      location: itemForm.location.trim(),
    };

    if (editingItemId) {
      setInventory((prev) => prev.map((it) => (it.id === editingItemId ? payload : it)));
    } else {
      setInventory((prev) => [payload, ...prev]);
    }
    setItemModalOpen(false);
  };

  const handleDeleteItem = () => {
    if (!deleteItemTarget) return;
    setInventory((prev) => prev.filter((it) => it.id !== deleteItemTarget.id));
    setDeleteItemTarget(null);
  };

  // ─── Stock Operations ───────────────────────────────────────────────────────
  const openStockOp = (item = null) => {
    setOpForm({
      itemId: item?.id || inventory[0]?.id || '',
      type: 'Stock In',
      quantity: '',
      date: getLocalTodayStr(),
      reason: '',
      notes: '',
    });
    setOpError('');
    setOpModalOpen(true);
  };

  const handleSaveStockOp = (e) => {
    e.preventDefault();
    const target = inventory.find((it) => it.id === opForm.itemId);
    if (!target) {
      setOpError('Please select an inventory item.');
      return;
    }
    const qty = Number(opForm.quantity);
    if (opForm.quantity === '' || Number.isNaN(qty) || qty <= 0) {
      setOpError('Quantity must be a positive number.');
      return;
    }
    if (!opForm.reason.trim()) {
      setOpError('Please provide a reason for this stock operation.');
      return;
    }

    const prevQty = Number(target.quantity);
    let newQty = prevQty;
    let qtyChanged = qty;

    if (opForm.type === 'Stock In') {
      newQty = prevQty + qty;
    } else if (opForm.type === 'Stock Out') {
      if (qty > prevQty) {
        setOpError(`Stock Out cannot exceed available stock (${prevQty} ${target.unit}).`);
        return;
      }
      newQty = prevQty - qty;
    } else {
      // Stock Adjustment sets physical count
      if (qty < 0) {
        setOpError('Stock Adjustment cannot produce a negative quantity.');
        return;
      }
      newQty = qty;
      qtyChanged = Math.abs(newQty - prevQty);
    }

    const movement = {
      id: getNextPrefixedId(movements, 'MOV', 1),
      itemId: target.id,
      itemCode: target.itemCode,
      itemName: target.name,
      type: opForm.type,
      quantityChanged: qtyChanged,
      previousQty: prevQty,
      newQty,
      reason: opForm.reason.trim(),
      notes: opForm.notes.trim(),
      date: opForm.date || getLocalTodayStr(),
    };

    setInventory((prev) =>
      prev.map((it) => (it.id === target.id ? { ...it, quantity: newQty } : it))
    );
    setMovements((prev) => [movement, ...prev]);
    setOpModalOpen(false);
  };

  // ─── Supplier CRUD ──────────────────────────────────────────────────────────
  const openAddSupplier = () => {
    setEditingSupId(null);
    setSupForm({
      supplierCode: getNextPrefixedId(suppliers, 'SUP', 101, 'supplierCode'),
      name: '',
      contactPerson: '',
      phone: '',
      email: '',
      address: '',
      notes: '',
    });
    setSupErrors({});
    setSupModalOpen(true);
  };

  const openEditSupplier = (sup) => {
    setEditingSupId(sup.id);
    setSupForm({
      supplierCode: sup.supplierCode,
      name: sup.name,
      contactPerson: sup.contactPerson,
      phone: sup.phone,
      email: sup.email,
      address: sup.address,
      notes: sup.notes || '',
    });
    setSupErrors({});
    setSupModalOpen(true);
  };

  const handleSaveSupplier = (e) => {
    e.preventDefault();
    const errs = {};
    if (!supForm.supplierCode.trim()) {
      errs.supplierCode = 'Supplier code is required.';
    } else if (
      !editingSupId &&
      suppliers.some((s) => s.supplierCode.toLowerCase() === supForm.supplierCode.trim().toLowerCase())
    ) {
      errs.supplierCode = 'Supplier code already exists.';
    }
    if (!supForm.name.trim()) errs.name = 'Supplier name is required.';
    if (!supForm.contactPerson.trim()) errs.contactPerson = 'Contact person is required.';
    if (!supForm.phone.trim() || !isValidPhone(supForm.phone)) {
      errs.phone = 'Valid phone number is required.';
    }
    if (!supForm.email.trim() || !isValidEmail(supForm.email)) {
      errs.email = 'Valid email address is required.';
    }
    setSupErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const payload = {
      id: editingSupId || `SUP-${Date.now()}`,
      supplierCode: supForm.supplierCode.trim(),
      name: supForm.name.trim(),
      contactPerson: supForm.contactPerson.trim(),
      phone: supForm.phone.trim(),
      email: supForm.email.trim(),
      address: supForm.address.trim(),
      notes: supForm.notes.trim(),
    };

    if (editingSupId) {
      setSuppliers((prev) => prev.map((s) => (s.id === editingSupId ? payload : s)));
    } else {
      setSuppliers((prev) => [payload, ...prev]);
    }
    setSupModalOpen(false);
  };

  const attemptDeleteSupplier = (sup) => {
    setSupDeleteError('');
    setDeleteSupTarget(sup);
  };

  const handleDeleteSupplierConfirm = () => {
    if (!deleteSupTarget) return;
    const linkedItem = inventory.some((it) => it.supplierId === deleteSupTarget.id);
    const linkedPurchase = purchases.some((p) => p.supplierId === deleteSupTarget.id);
    if (linkedItem || linkedPurchase) {
      setSupDeleteError(
        'Cannot delete this supplier because it is linked to existing inventory items or purchase records.'
      );
      return;
    }
    setSuppliers((prev) => prev.filter((s) => s.id !== deleteSupTarget.id));
    setDeleteSupTarget(null);
  };

  // ─── Purchase Management ────────────────────────────────────────────────────
  const openCreatePurchase = () => {
    const firstItem = inventory[0];
    setPurForm({
      purchaseNumber: getNextPrefixedId(purchases, 'PO', 401, 'purchaseNumber'),
      supplierId: suppliers[0]?.id || '',
      purchaseDate: getLocalTodayStr(),
      items: firstItem
        ? [
            {
              rowId: Date.now(),
              inventoryItemId: firstItem.id,
              quantity: 5,
              unitCost: firstItem.purchasePrice,
            },
          ]
        : [],
      notes: '',
      status: 'Pending',
    });
    setPurError('');
    setPurModalOpen(true);
  };

  const addPurchaseLine = () => {
    const firstItem = inventory[0];
    if (!firstItem) return;
    setPurForm((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          rowId: Date.now(),
          inventoryItemId: firstItem.id,
          quantity: 1,
          unitCost: firstItem.purchasePrice,
        },
      ],
    }));
  };

  const updatePurchaseLine = (rowId, field, value) => {
    setPurForm((prev) => ({
      ...prev,
      items: prev.items.map((row) => {
        if (row.rowId !== rowId) return row;
        if (field === 'inventoryItemId') {
          const it = inventory.find((x) => x.id === value);
          return { ...row, inventoryItemId: value, unitCost: it ? it.purchasePrice : row.unitCost };
        }
        return { ...row, [field]: value };
      }),
    }));
  };

  const removePurchaseLine = (rowId) => {
    setPurForm((prev) => ({
      ...prev,
      items: prev.items.filter((r) => r.rowId !== rowId),
    }));
  };

  const applyPurchaseStock = (purchaseRecord) => {
    if (purchaseRecord.stockApplied) return;

    const newMovements = [];
    setInventory((prevInv) =>
      prevInv.map((invItem) => {
        const matchedLines = purchaseRecord.items.filter(
          (li) => li.inventoryItemId === invItem.id
        );
        if (matchedLines.length === 0) return invItem;

        const addedQty = matchedLines.reduce((s, li) => s + Number(li.quantity), 0);
        const prevQty = Number(invItem.quantity);
        const newQty = prevQty + addedQty;

        newMovements.push({
          id: `MOV-${Date.now()}-${invItem.itemCode}`,
          itemId: invItem.id,
          itemCode: invItem.itemCode,
          itemName: invItem.name,
          type: 'Stock In',
          quantityChanged: addedQty,
          previousQty: prevQty,
          newQty,
          reason: `Purchase ${purchaseRecord.purchaseNumber}`,
          notes: purchaseRecord.notes || 'Supplier restock',
          date: purchaseRecord.purchaseDate,
        });

        return { ...invItem, quantity: newQty };
      })
    );

    if (newMovements.length > 0) {
      setMovements((prev) => [...newMovements, ...prev]);
    }
  };

  const handleSavePurchase = (e) => {
    e.preventDefault();
    if (!purForm.purchaseNumber.trim() || !purForm.supplierId) {
      setPurError('Purchase number and supplier are required.');
      return;
    }
    if (purForm.items.length === 0) {
      setPurError('Add at least one inventory item.');
      return;
    }
    const invalid = purForm.items.some(
      (li) => Number(li.quantity) <= 0 || Number(li.unitCost) < 0 || !li.inventoryItemId
    );
    if (invalid) {
      setPurError('All line items must have positive quantity and non-negative unit cost.');
      return;
    }

    const sup = suppliers.find((s) => s.id === purForm.supplierId);
    const enrichedItems = purForm.items.map((li) => {
      const inv = inventory.find((i) => i.id === li.inventoryItemId);
      const qty = Number(li.quantity);
      const cost = Number(li.unitCost);
      return {
        inventoryItemId: li.inventoryItemId,
        itemCode: inv?.itemCode || 'N/A',
        itemName: inv?.name || 'Unknown Item',
        quantity: qty,
        unitCost: cost,
        lineTotal: Number((qty * cost).toFixed(2)),
      };
    });

    const subtotal = Number(
      enrichedItems.reduce((s, li) => s + li.lineTotal, 0).toFixed(2)
    );

    const isConfirmed = purForm.status === 'Confirmed';
    const newPurchase = {
      id: `PUR-${Date.now()}`,
      purchaseNumber: purForm.purchaseNumber.trim(),
      supplierId: purForm.supplierId,
      supplierName: sup?.name || 'Unknown Supplier',
      purchaseDate: purForm.purchaseDate,
      items: enrichedItems,
      subtotal,
      notes: purForm.notes.trim(),
      status: purForm.status,
      stockApplied: isConfirmed,
    };

    if (isConfirmed) {
      applyPurchaseStock({ ...newPurchase, stockApplied: false });
    }

    setPurchases((prev) => [newPurchase, ...prev]);
    setPurModalOpen(false);
  };

  const handleConfirmPendingPurchase = (pur) => {
    if (pur.status === 'Confirmed' || pur.stockApplied) return;
    applyPurchaseStock(pur);
    setPurchases((prev) =>
      prev.map((p) =>
        p.id === pur.id ? { ...p, status: 'Confirmed', stockApplied: true } : p
      )
    );
  };

  return (
    <div className="mgmt-page">
      {/* Header */}
      <div className="mgmt-header">
        <div>
          <h1 className="mgmt-title">Inventory Management</h1>
          <p className="mgmt-subtitle">
            Track dental supplies, manage stock levels, and monitor inventory activity.
          </p>
        </div>
        <div className="inv-header-actions">
          <button type="button" className="btn btn-ghost" onClick={() => openStockOp()}>
            <FiSliders size={15} /> Stock Operation
          </button>
          <button type="button" className="btn btn-primary" onClick={openAddItem}>
            <FiPlus size={16} /> Add Item
          </button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="mgmt-stats-grid">
        <div className="card mgmt-stat-card">
          <div className="mgmt-stat-icon" style={{ background: 'rgba(27, 107, 80, 0.10)', color: '#1B6B50' }}>
            <FiPackage />
          </div>
          <div>
            <div className="mgmt-stat-label">Total Inventory Items</div>
            <div className="mgmt-stat-value">{kpis.totalItems}</div>
          </div>
        </div>

        <div className="card mgmt-stat-card">
          <div className="mgmt-stat-icon" style={{ background: 'rgba(22, 163, 74, 0.10)', color: '#16A34A' }}>
            <FiDollarSign />
          </div>
          <div>
            <div className="mgmt-stat-label">Total Stock Value</div>
            <div className="mgmt-stat-value">${kpis.totalStockValue.toLocaleString()}</div>
          </div>
        </div>

        <div className="card mgmt-stat-card">
          <div className="mgmt-stat-icon" style={{ background: 'rgba(217, 119, 6, 0.10)', color: '#D97706' }}>
            <FiAlertTriangle />
          </div>
          <div>
            <div className="mgmt-stat-label">Low Stock Items</div>
            <div className="mgmt-stat-value">{kpis.lowStockCount}</div>
          </div>
        </div>

        <div className="card mgmt-stat-card">
          <div className="mgmt-stat-icon" style={{ background: 'rgba(220, 38, 38, 0.10)', color: '#DC2626' }}>
            <FiXCircle />
          </div>
          <div>
            <div className="mgmt-stat-label">Out of Stock Items</div>
            <div className="mgmt-stat-value">{kpis.outOfStockCount}</div>
          </div>
        </div>
      </div>

      {/* Stock Alerts Summary */}
      <div className="inv-alerts-grid">
        <div className="inv-alert-pill red">
          <span>Out of Stock</span>
          <strong>{kpis.outOfStockCount}</strong>
        </div>
        <div className="inv-alert-pill amber">
          <span>Low Stock</span>
          <strong>{kpis.lowStockCount}</strong>
        </div>
        <div className="inv-alert-pill amber">
          <span>Expiring Soon (≤30d)</span>
          <strong>{expiryAlerts.expiringSoon}</strong>
        </div>
        <div className="inv-alert-pill red">
          <span>Expired Items</span>
          <strong>{expiryAlerts.expired}</strong>
        </div>
      </div>

      {/* Tabs */}
      <div className="inv-tabs" role="tablist">
        {[
          { key: 'items', label: `Inventory Items (${inventory.length})` },
          { key: 'movements', label: `Stock Movements (${movements.length})` },
          { key: 'suppliers', label: `Suppliers (${suppliers.length})` },
          { key: 'purchases', label: `Purchases (${purchases.length})` },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={activeTab === t.key}
            className={`inv-tab-btn${activeTab === t.key ? ' active' : ''}`}
            onClick={() => setActiveTab(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: Inventory Items */}
      {activeTab === 'items' && (
        <>
          <div className="card mgmt-toolbar">
            <div className="mgmt-search">
              <FiSearch className="mgmt-search-icon" size={15} />
              <input
                type="text"
                className="mgmt-search-input"
                placeholder="Search by item name or code..."
                value={itemSearch}
                onChange={(e) => setItemSearch(e.target.value)}
              />
            </div>

            <select
              className="mgmt-filter-select"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="All">All Categories</option>
              {INVENTORY_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>

            <select
              className="mgmt-filter-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="All">All Statuses</option>
              {STOCK_STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>

            <select
              className="mgmt-filter-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="name">Sort: Name (A–Z)</option>
              <option value="qty-asc">Sort: Stock (Low–High)</option>
              <option value="qty-desc">Sort: Stock (High–Low)</option>
              <option value="price-desc">Sort: Price (High–Low)</option>
            </select>
          </div>

          <div className="card mgmt-table-card">
            {filteredItems.length === 0 ? (
              <div className="mgmt-empty">No inventory items match your filters.</div>
            ) : (
              <div className="mgmt-table-wrap">
                <table className="mgmt-table">
                  <thead>
                    <tr>
                      <th>Item Code</th>
                      <th>Item Name</th>
                      <th>Category</th>
                      <th>Available Stock</th>
                      <th>Minimum Stock</th>
                      <th>Purchase Price</th>
                      <th>Supplier</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredItems.map((it) => {
                      const status = deriveStockStatus(it.quantity, it.minimumStock);
                      const exp = getExpiryStatus(it.expiryDate);
                      return (
                        <tr key={it.id}>
                          <td><span className="mgmt-id-badge">{it.itemCode}</span></td>
                          <td>
                            <div className="mgmt-person-name">
                              {it.name}
                              {exp === 'Expired' && (
                                <span className="inv-expiry-tag expired">Expired</span>
                              )}
                              {exp === 'Expiring Soon' && (
                                <span className="inv-expiry-tag soon">Expiring Soon</span>
                              )}
                            </div>
                          </td>
                          <td>{it.category}</td>
                          <td><strong>{it.quantity} {it.unit}</strong></td>
                          <td>{it.minimumStock} {it.unit}</td>
                          <td>${Number(it.purchasePrice).toFixed(2)}</td>
                          <td>{supplierNameMap[it.supplierId] || 'Unassigned'}</td>
                          <td>
                            <span className={`mgmt-status ${STATUS_BADGE[status]}`}>
                              {status}
                            </span>
                          </td>
                          <td>
                            <div className="mgmt-actions">
                              <button
                                type="button"
                                className="mgmt-action-btn"
                                title="View Details"
                                aria-label={`View details for ${it.name}`}
                                onClick={() => setDetailItem(it)}
                              >
                                <FiEye size={14} />
                              </button>
                              <button
                                type="button"
                                className="mgmt-action-btn"
                                title="Stock In / Out / Adjust"
                                aria-label={`Stock operation for ${it.name}`}
                                onClick={() => openStockOp(it)}
                              >
                                <FiSliders size={14} />
                              </button>
                              <button
                                type="button"
                                className="mgmt-action-btn"
                                title="Edit Item"
                                aria-label={`Edit ${it.name}`}
                                onClick={() => openEditItem(it)}
                              >
                                <FiEdit2 size={14} />
                              </button>
                              <button
                                type="button"
                                className="mgmt-action-btn danger"
                                title="Delete Item"
                                aria-label={`Delete ${it.name}`}
                                onClick={() => setDeleteItemTarget(it)}
                              >
                                <FiTrash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* TAB 2: Stock Movements */}
      {activeTab === 'movements' && (
        <>
          <div className="card mgmt-toolbar">
            <div className="mgmt-search">
              <FiSearch className="mgmt-search-icon" size={15} />
              <input
                type="text"
                className="mgmt-search-input"
                placeholder="Search movements by item or reason..."
                value={movSearch}
                onChange={(e) => setMovSearch(e.target.value)}
              />
            </div>

            <select
              className="mgmt-filter-select"
              value={movTypeFilter}
              onChange={(e) => setMovTypeFilter(e.target.value)}
            >
              <option value="All">All Movement Types</option>
              {MOVEMENT_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>

          <div className="card mgmt-table-card">
            {filteredMovements.length === 0 ? (
              <div className="mgmt-empty">No stock movement records found.</div>
            ) : (
              <div className="mgmt-table-wrap">
                <table className="mgmt-table">
                  <thead>
                    <tr>
                      <th>Movement ID</th>
                      <th>Item</th>
                      <th>Movement Type</th>
                      <th>Quantity Changed</th>
                      <th>Previous Qty</th>
                      <th>New Qty</th>
                      <th>Reason</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredMovements.map((m) => (
                      <tr key={m.id}>
                        <td><span className="mgmt-id-badge">{m.id}</span></td>
                        <td>
                          <div className="mgmt-person-name">{m.itemName}</div>
                          <div className="mgmt-person-sub">{m.itemCode}</div>
                        </td>
                        <td>
                          <span
                            className={`mgmt-status ${
                              m.type === 'Stock In'
                                ? 'green'
                                : m.type === 'Stock Out'
                                ? 'amber'
                                : 'teal'
                            }`}
                          >
                            {m.type}
                          </span>
                        </td>
                        <td><strong>{m.quantityChanged}</strong></td>
                        <td>{m.previousQty}</td>
                        <td><strong>{m.newQty}</strong></td>
                        <td>{m.reason}</td>
                        <td>{m.date}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* TAB 3: Suppliers */}
      {activeTab === 'suppliers' && (
        <>
          <div className="card mgmt-toolbar">
            <div className="mgmt-search">
              <FiSearch className="mgmt-search-icon" size={15} />
              <input
                type="text"
                className="mgmt-search-input"
                placeholder="Search suppliers by name, code, or contact..."
                value={supSearch}
                onChange={(e) => setSupSearch(e.target.value)}
              />
            </div>

            <button type="button" className="btn btn-primary" onClick={openAddSupplier}>
              <FiPlus size={15} /> Add Supplier
            </button>
          </div>

          <div className="card mgmt-table-card">
            {filteredSuppliers.length === 0 ? (
              <div className="mgmt-empty">No suppliers found.</div>
            ) : (
              <div className="mgmt-table-wrap">
                <table className="mgmt-table">
                  <thead>
                    <tr>
                      <th>Supplier Code</th>
                      <th>Supplier Name</th>
                      <th>Contact Person</th>
                      <th>Phone</th>
                      <th>Email</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredSuppliers.map((s) => (
                      <tr key={s.id}>
                        <td><span className="mgmt-id-badge">{s.supplierCode}</span></td>
                        <td><strong>{s.name}</strong></td>
                        <td>{s.contactPerson}</td>
                        <td>{s.phone}</td>
                        <td>{s.email}</td>
                        <td>
                          <div className="mgmt-actions">
                            <button
                              type="button"
                              className="mgmt-action-btn"
                              title="View Supplier"
                              aria-label={`View supplier ${s.name}`}
                              onClick={() => setDetailSup(s)}
                            >
                              <FiEye size={14} />
                            </button>
                            <button
                              type="button"
                              className="mgmt-action-btn"
                              title="Edit Supplier"
                              aria-label={`Edit supplier ${s.name}`}
                              onClick={() => openEditSupplier(s)}
                            >
                              <FiEdit2 size={14} />
                            </button>
                            <button
                              type="button"
                              className="mgmt-action-btn danger"
                              title="Delete Supplier"
                              aria-label={`Delete supplier ${s.name}`}
                              onClick={() => attemptDeleteSupplier(s)}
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
        </>
      )}

      {/* TAB 4: Purchases */}
      {activeTab === 'purchases' && (
        <>
          <div className="card mgmt-toolbar">
            <div className="mgmt-search">
              <FiSearch className="mgmt-search-icon" size={15} />
              <input
                type="text"
                className="mgmt-search-input"
                placeholder="Search purchases by PO number or supplier..."
                value={purSearch}
                onChange={(e) => setPurSearch(e.target.value)}
              />
            </div>

            <select
              className="mgmt-filter-select"
              value={purStatusFilter}
              onChange={(e) => setPurStatusFilter(e.target.value)}
            >
              <option value="All">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Confirmed">Confirmed</option>
            </select>

            <button type="button" className="btn btn-primary" onClick={openCreatePurchase}>
              <FiPlus size={15} /> Create Purchase
            </button>
          </div>

          <div className="card mgmt-table-card">
            {filteredPurchases.length === 0 ? (
              <div className="mgmt-empty">No purchase orders found.</div>
            ) : (
              <div className="mgmt-table-wrap">
                <table className="mgmt-table">
                  <thead>
                    <tr>
                      <th>Purchase #</th>
                      <th>Supplier</th>
                      <th>Date</th>
                      <th>Items</th>
                      <th>Subtotal</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPurchases.map((p) => (
                      <tr key={p.id}>
                        <td><span className="mgmt-id-badge">{p.purchaseNumber}</span></td>
                        <td><strong>{p.supplierName}</strong></td>
                        <td>{p.purchaseDate}</td>
                        <td>{p.items.length} line(s)</td>
                        <td><strong>${Number(p.subtotal).toFixed(2)}</strong></td>
                        <td>
                          <span className={`mgmt-status ${p.status === 'Confirmed' ? 'green' : 'amber'}`}>
                            {p.status}
                          </span>
                        </td>
                        <td>
                          <div className="mgmt-actions">
                            <button
                              type="button"
                              className="mgmt-action-btn"
                              title="View Purchase Details"
                              aria-label={`View purchase ${p.purchaseNumber}`}
                              onClick={() => setDetailPur(p)}
                            >
                              <FiEye size={14} />
                            </button>
                            {p.status === 'Pending' && !p.stockApplied && (
                              <button
                                type="button"
                                className="mgmt-action-btn"
                                title="Confirm Purchase & Add Stock"
                                aria-label={`Confirm purchase ${p.purchaseNumber}`}
                                onClick={() => handleConfirmPendingPurchase(p)}
                              >
                                <FiCheckCircle size={14} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* ─── Modals ──────────────────────────────────────────────────────────── */}
      {/* Add/Edit Item Modal */}
      <Modal
        isOpen={itemModalOpen}
        onClose={() => setItemModalOpen(false)}
        title={editingItemId ? 'Edit Inventory Item' : 'Add Inventory Item'}
        size="md"
      >
        <form onSubmit={handleSaveItem} noValidate>
          <div className="mgmt-form-grid">
            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="itm-code">Item Code *</label>
              <input
                id="itm-code"
                type="text"
                className={`mgmt-form-input${itemErrors.itemCode ? ' error' : ''}`}
                value={itemForm.itemCode}
                onChange={(e) => setItemForm({ ...itemForm, itemCode: e.target.value })}
              />
              {itemErrors.itemCode && <span className="mgmt-form-error">{itemErrors.itemCode}</span>}
            </div>

            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="itm-name">Item Name *</label>
              <input
                id="itm-name"
                type="text"
                className={`mgmt-form-input${itemErrors.name ? ' error' : ''}`}
                value={itemForm.name}
                onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })}
              />
              {itemErrors.name && <span className="mgmt-form-error">{itemErrors.name}</span>}
            </div>

            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="itm-cat">Category</label>
              <select
                id="itm-cat"
                className="mgmt-form-select"
                value={itemForm.category}
                onChange={(e) => setItemForm({ ...itemForm, category: e.target.value })}
              >
                {INVENTORY_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="itm-sup">Supplier</label>
              <select
                id="itm-sup"
                className="mgmt-form-select"
                value={itemForm.supplierId}
                onChange={(e) => setItemForm({ ...itemForm, supplierId: e.target.value })}
              >
                <option value="">None</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>

            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="itm-qty">Quantity *</label>
              <input
                id="itm-qty"
                type="number"
                min="0"
                className={`mgmt-form-input${itemErrors.quantity ? ' error' : ''}`}
                value={itemForm.quantity}
                onChange={(e) => setItemForm({ ...itemForm, quantity: e.target.value })}
              />
              {itemErrors.quantity && <span className="mgmt-form-error">{itemErrors.quantity}</span>}
            </div>

            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="itm-unit">Unit *</label>
              <input
                id="itm-unit"
                type="text"
                className={`mgmt-form-input${itemErrors.unit ? ' error' : ''}`}
                value={itemForm.unit}
                onChange={(e) => setItemForm({ ...itemForm, unit: e.target.value })}
                placeholder="boxes, bottles, units"
              />
              {itemErrors.unit && <span className="mgmt-form-error">{itemErrors.unit}</span>}
            </div>

            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="itm-price">Purchase Price ($) *</label>
              <input
                id="itm-price"
                type="number"
                min="0"
                step="0.01"
                className={`mgmt-form-input${itemErrors.purchasePrice ? ' error' : ''}`}
                value={itemForm.purchasePrice}
                onChange={(e) => setItemForm({ ...itemForm, purchasePrice: e.target.value })}
              />
              {itemErrors.purchasePrice && <span className="mgmt-form-error">{itemErrors.purchasePrice}</span>}
            </div>

            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="itm-min">Minimum Stock *</label>
              <input
                id="itm-min"
                type="number"
                min="0"
                className={`mgmt-form-input${itemErrors.minimumStock ? ' error' : ''}`}
                value={itemForm.minimumStock}
                onChange={(e) => setItemForm({ ...itemForm, minimumStock: e.target.value })}
              />
              {itemErrors.minimumStock && <span className="mgmt-form-error">{itemErrors.minimumStock}</span>}
            </div>

            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="itm-exp">Expiry Date (Optional)</label>
              <input
                id="itm-exp"
                type="date"
                className="mgmt-form-input"
                value={itemForm.expiryDate}
                onChange={(e) => setItemForm({ ...itemForm, expiryDate: e.target.value })}
              />
            </div>

            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="itm-loc">Storage Location</label>
              <input
                id="itm-loc"
                type="text"
                className="mgmt-form-input"
                value={itemForm.location}
                onChange={(e) => setItemForm({ ...itemForm, location: e.target.value })}
                placeholder="e.g. Cabinet B2"
              />
            </div>

            <div className="mgmt-form-field full">
              <label className="mgmt-form-label" htmlFor="itm-desc">Description</label>
              <textarea
                id="itm-desc"
                rows={2}
                className="mgmt-form-textarea"
                value={itemForm.description}
                onChange={(e) => setItemForm({ ...itemForm, description: e.target.value })}
              />
            </div>
          </div>

          <div className="mgmt-modal-footer">
            <button type="button" className="btn btn-ghost" onClick={() => setItemModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">Save Item</button>
          </div>
        </form>
      </Modal>

      {/* Item Details Modal */}
      <Modal
        isOpen={Boolean(detailItem)}
        onClose={() => setDetailItem(null)}
        title={detailItem?.name || 'Item Details'}
        subtitle={detailItem ? `${detailItem.itemCode} · ${detailItem.category}` : ''}
        size="md"
      >
        {detailItem && (
          <div>
            <div className="detail-grid" style={{ marginBottom: 14 }}>
              <div>
                <div className="detail-item-label">Available Stock</div>
                <div className="detail-item-value">{detailItem.quantity} {detailItem.unit}</div>
              </div>
              <div>
                <div className="detail-item-label">Minimum Stock</div>
                <div className="detail-item-value">{detailItem.minimumStock} {detailItem.unit}</div>
              </div>
              <div>
                <div className="detail-item-label">Purchase Price</div>
                <div className="detail-item-value">${Number(detailItem.purchasePrice).toFixed(2)}</div>
              </div>
              <div>
                <div className="detail-item-label">Location</div>
                <div className="detail-item-value">{detailItem.location || 'Not specified'}</div>
              </div>
              <div>
                <div className="detail-item-label">Supplier</div>
                <div className="detail-item-value">{supplierNameMap[detailItem.supplierId] || 'Unassigned'}</div>
              </div>
              <div>
                <div className="detail-item-label">Expiry Date</div>
                <div className="detail-item-value">{detailItem.expiryDate || 'N/A'}</div>
              </div>
            </div>
            <div className="detail-notes">{detailItem.description || 'No description.'}</div>
          </div>
        )}
      </Modal>

      {/* Delete Item Confirmation */}
      <Modal
        isOpen={Boolean(deleteItemTarget)}
        onClose={() => setDeleteItemTarget(null)}
        title="Delete Inventory Item"
        subtitle="Historical stock movements and purchase records will be preserved."
        size="sm"
      >
        <p style={{ fontSize: 13.5, color: 'var(--text-secondary)' }}>
          Delete <strong>{deleteItemTarget?.name}</strong> ({deleteItemTarget?.itemCode})?
        </p>
        <div className="mgmt-modal-footer">
          <button type="button" className="btn btn-ghost" onClick={() => setDeleteItemTarget(null)}>Cancel</button>
          <button type="button" className="btn btn-danger" onClick={handleDeleteItem}>Delete Item</button>
        </div>
      </Modal>

      {/* Stock Operation Modal */}
      <Modal
        isOpen={opModalOpen}
        onClose={() => setOpModalOpen(false)}
        title="Stock Operation"
        subtitle="Record Stock In, Stock Out, or Stock Adjustment"
        size="md"
      >
        <form onSubmit={handleSaveStockOp} noValidate>
          <div className="mgmt-form-grid">
            <div className="mgmt-form-field full">
              <label className="mgmt-form-label" htmlFor="op-item">Inventory Item *</label>
              <select
                id="op-item"
                className="mgmt-form-select"
                value={opForm.itemId}
                onChange={(e) => setOpForm({ ...opForm, itemId: e.target.value })}
              >
                {inventory.map((it) => (
                  <option key={it.id} value={it.id}>
                    {it.name} ({it.itemCode}) — Avail: {it.quantity} {it.unit}
                  </option>
                ))}
              </select>
            </div>

            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="op-type">Operation Type</label>
              <select
                id="op-type"
                className="mgmt-form-select"
                value={opForm.type}
                onChange={(e) => setOpForm({ ...opForm, type: e.target.value })}
              >
                {MOVEMENT_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="op-qty">
                {opForm.type === 'Stock Adjustment' ? 'New Physical Count *' : 'Quantity *'}
              </label>
              <input
                id="op-qty"
                type="number"
                min="1"
                className="mgmt-form-input"
                value={opForm.quantity}
                onChange={(e) => setOpForm({ ...opForm, quantity: e.target.value })}
              />
            </div>

            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="op-date">Date *</label>
              <input
                id="op-date"
                type="date"
                className="mgmt-form-input"
                value={opForm.date}
                onChange={(e) => setOpForm({ ...opForm, date: e.target.value })}
              />
            </div>

            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="op-reason">Reason *</label>
              <input
                id="op-reason"
                type="text"
                className="mgmt-form-input"
                value={opForm.reason}
                onChange={(e) => setOpForm({ ...opForm, reason: e.target.value })}
                placeholder="e.g. Clinical Usage, Physical Count"
              />
            </div>

            <div className="mgmt-form-field full">
              <label className="mgmt-form-label" htmlFor="op-notes">Notes (Optional)</label>
              <textarea
                id="op-notes"
                rows={2}
                className="mgmt-form-textarea"
                value={opForm.notes}
                onChange={(e) => setOpForm({ ...opForm, notes: e.target.value })}
              />
            </div>

            {opError && (
              <div className="mgmt-form-field full">
                <span className="mgmt-form-error">{opError}</span>
              </div>
            )}
          </div>

          <div className="mgmt-modal-footer">
            <button type="button" className="btn btn-ghost" onClick={() => setOpModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Apply Operation</button>
          </div>
        </form>
      </Modal>

      {/* Add/Edit Supplier Modal */}
      <Modal
        isOpen={supModalOpen}
        onClose={() => setSupModalOpen(false)}
        title={editingSupId ? 'Edit Supplier' : 'Add Supplier'}
        size="md"
      >
        <form onSubmit={handleSaveSupplier} noValidate>
          <div className="mgmt-form-grid">
            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="sup-code">Supplier Code *</label>
              <input
                id="sup-code"
                type="text"
                className={`mgmt-form-input${supErrors.supplierCode ? ' error' : ''}`}
                value={supForm.supplierCode}
                onChange={(e) => setSupForm({ ...supForm, supplierCode: e.target.value })}
              />
              {supErrors.supplierCode && <span className="mgmt-form-error">{supErrors.supplierCode}</span>}
            </div>

            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="sup-name">Supplier Name *</label>
              <input
                id="sup-name"
                type="text"
                className={`mgmt-form-input${supErrors.name ? ' error' : ''}`}
                value={supForm.name}
                onChange={(e) => setSupForm({ ...supForm, name: e.target.value })}
              />
              {supErrors.name && <span className="mgmt-form-error">{supErrors.name}</span>}
            </div>

            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="sup-contact">Contact Person *</label>
              <input
                id="sup-contact"
                type="text"
                className={`mgmt-form-input${supErrors.contactPerson ? ' error' : ''}`}
                value={supForm.contactPerson}
                onChange={(e) => setSupForm({ ...supForm, contactPerson: e.target.value })}
              />
              {supErrors.contactPerson && <span className="mgmt-form-error">{supErrors.contactPerson}</span>}
            </div>

            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="sup-phone">Phone *</label>
              <input
                id="sup-phone"
                type="tel"
                className={`mgmt-form-input${supErrors.phone ? ' error' : ''}`}
                value={supForm.phone}
                onChange={(e) => setSupForm({ ...supForm, phone: e.target.value })}
              />
              {supErrors.phone && <span className="mgmt-form-error">{supErrors.phone}</span>}
            </div>

            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="sup-email">Email *</label>
              <input
                id="sup-email"
                type="email"
                className={`mgmt-form-input${supErrors.email ? ' error' : ''}`}
                value={supForm.email}
                onChange={(e) => setSupForm({ ...supForm, email: e.target.value })}
              />
              {supErrors.email && <span className="mgmt-form-error">{supErrors.email}</span>}
            </div>

            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="sup-addr">Address</label>
              <input
                id="sup-addr"
                type="text"
                className="mgmt-form-input"
                value={supForm.address}
                onChange={(e) => setSupForm({ ...supForm, address: e.target.value })}
              />
            </div>

            <div className="mgmt-form-field full">
              <label className="mgmt-form-label" htmlFor="sup-notes">Notes</label>
              <textarea
                id="sup-notes"
                rows={2}
                className="mgmt-form-textarea"
                value={supForm.notes}
                onChange={(e) => setSupForm({ ...supForm, notes: e.target.value })}
              />
            </div>
          </div>

          <div className="mgmt-modal-footer">
            <button type="button" className="btn btn-ghost" onClick={() => setSupModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Save Supplier</button>
          </div>
        </form>
      </Modal>

      {/* Supplier Details Modal */}
      <Modal
        isOpen={Boolean(detailSup)}
        onClose={() => setDetailSup(null)}
        title={detailSup?.name || 'Supplier Details'}
        subtitle={detailSup?.supplierCode || ''}
        size="md"
      >
        {detailSup && (
          <div>
            <div className="detail-grid" style={{ marginBottom: 12 }}>
              <div>
                <div className="detail-item-label">Contact Person</div>
                <div className="detail-item-value">{detailSup.contactPerson}</div>
              </div>
              <div>
                <div className="detail-item-label">Phone</div>
                <div className="detail-item-value">{detailSup.phone}</div>
              </div>
              <div>
                <div className="detail-item-label">Email</div>
                <div className="detail-item-value">{detailSup.email}</div>
              </div>
              <div>
                <div className="detail-item-label">Address</div>
                <div className="detail-item-value">{detailSup.address || 'N/A'}</div>
              </div>
            </div>
            <div className="detail-notes">{detailSup.notes || 'No notes.'}</div>
          </div>
        )}
      </Modal>

      {/* Delete Supplier Confirmation */}
      <Modal
        isOpen={Boolean(deleteSupTarget)}
        onClose={() => setDeleteSupTarget(null)}
        title="Delete Supplier"
        size="sm"
      >
        <p style={{ fontSize: 13.5, color: 'var(--text-secondary)' }}>
          Delete supplier <strong>{deleteSupTarget?.name}</strong>?
        </p>
        {supDeleteError && <p className="mgmt-form-error" style={{ marginTop: 8 }}>{supDeleteError}</p>}
        <div className="mgmt-modal-footer">
          <button type="button" className="btn btn-ghost" onClick={() => setDeleteSupTarget(null)}>Cancel</button>
          <button type="button" className="btn btn-danger" onClick={handleDeleteSupplierConfirm}>Delete Supplier</button>
        </div>
      </Modal>

      {/* Create Purchase Modal */}
      <Modal
        isOpen={purModalOpen}
        onClose={() => setPurModalOpen(false)}
        title="Create Purchase Order"
        subtitle="Record supplier order; confirming increases inventory stock"
        size="lg"
      >
        <form onSubmit={handleSavePurchase} noValidate>
          <div className="mgmt-form-grid">
            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="pur-num">Purchase # *</label>
              <input
                id="pur-num"
                type="text"
                className="mgmt-form-input"
                value={purForm.purchaseNumber}
                onChange={(e) => setPurForm({ ...purForm, purchaseNumber: e.target.value })}
              />
            </div>

            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="pur-sup">Supplier *</label>
              <select
                id="pur-sup"
                className="mgmt-form-select"
                value={purForm.supplierId}
                onChange={(e) => setPurForm({ ...purForm, supplierId: e.target.value })}
              >
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>

            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="pur-date">Purchase Date</label>
              <input
                id="pur-date"
                type="date"
                className="mgmt-form-input"
                value={purForm.purchaseDate}
                onChange={(e) => setPurForm({ ...purForm, purchaseDate: e.target.value })}
              />
            </div>

            <div className="mgmt-form-field">
              <label className="mgmt-form-label" htmlFor="pur-status">Status</label>
              <select
                id="pur-status"
                className="mgmt-form-select"
                value={purForm.status}
                onChange={(e) => setPurForm({ ...purForm, status: e.target.value })}
              >
                <option value="Pending">Pending</option>
                <option value="Confirmed">Confirmed (Receive Stock Now)</option>
              </select>
            </div>

            <div className="mgmt-form-field full">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="mgmt-form-label">Order Items</span>
                <button type="button" className="btn btn-ghost" onClick={addPurchaseLine}>
                  <FiPlus size={14} /> Add Item
                </button>
              </div>
              <div className="line-items-box">
                {purForm.items.map((row) => (
                  <div key={row.rowId} className="line-item-row">
                    <select
                      className="mgmt-form-select"
                      value={row.inventoryItemId}
                      onChange={(e) => updatePurchaseLine(row.rowId, 'inventoryItemId', e.target.value)}
                    >
                      {inventory.map((it) => (
                        <option key={it.id} value={it.id}>{it.name} ({it.itemCode})</option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min="1"
                      className="mgmt-form-input"
                      value={row.quantity}
                      onChange={(e) => updatePurchaseLine(row.rowId, 'quantity', e.target.value)}
                    />
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      className="mgmt-form-input"
                      value={row.unitCost}
                      onChange={(e) => updatePurchaseLine(row.rowId, 'unitCost', e.target.value)}
                    />
                    <button
                      type="button"
                      className="line-item-remove"
                      onClick={() => removePurchaseLine(row.rowId)}
                      disabled={purForm.items.length <= 1}
                      aria-label="Remove purchase line item"
                    >
                      <FiTrash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {purError && (
              <div className="mgmt-form-field full">
                <span className="mgmt-form-error">{purError}</span>
              </div>
            )}
          </div>

          <div className="mgmt-modal-footer">
            <button type="button" className="btn btn-ghost" onClick={() => setPurModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary">Save Purchase</button>
          </div>
        </form>
      </Modal>

      {/* Purchase Details Modal */}
      <Modal
        isOpen={Boolean(detailPur)}
        onClose={() => setDetailPur(null)}
        title={detailPur ? `Purchase ${detailPur.purchaseNumber}` : 'Purchase Details'}
        subtitle={detailPur ? `${detailPur.supplierName} · ${detailPur.purchaseDate}` : ''}
        size="md"
      >
        {detailPur && (
          <div>
            <table className="print-items-table">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Qty</th>
                  <th>Unit Cost</th>
                  <th>Line Total</th>
                </tr>
              </thead>
              <tbody>
                {detailPur.items.map((li, idx) => (
                  <tr key={`${li.inventoryItemId}-${idx}`}>
                    <td>{li.itemName} ({li.itemCode})</td>
                    <td>{li.quantity}</td>
                    <td>${Number(li.unitCost).toFixed(2)}</td>
                    <td>${Number(li.lineTotal).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="invoice-calc-summary">
              <div className="invoice-calc-row total">
                <span>Subtotal</span>
                <span>${Number(detailPur.subtotal).toFixed(2)}</span>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
