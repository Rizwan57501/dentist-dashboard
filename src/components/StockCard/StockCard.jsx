import { useNavigate } from 'react-router-dom';
import {
  initialInventory,
  deriveStockStatus,
  computeInventoryKPIs,
} from '../../data/inventoryData';
import { readStoredData } from '../../utils/storage';
import './StockCard.css';

const STATUS_CLASS = {
  'In Stock':     'ok',
  'Low Stock':    'low',
  'Out of Stock': 'out',
};

export default function StockCard() {
  const navigate = useNavigate();
  const inventory = readStoredData('dentacare_inventory_v1', initialInventory);
  const { totalItems, totalStockValue, lowStockCount, outOfStockCount } =
    computeInventoryKPIs(inventory);

  const inStockCount = Math.max(0, totalItems - lowStockCount - outOfStockCount);
  const total = Math.max(1, totalItems);

  const alertItems = inventory
    .map((it) => ({
      ...it,
      derivedStatus: deriveStockStatus(it.quantity, it.minimumStock),
    }))
    .filter((it) => it.derivedStatus !== 'In Stock')
    .slice(0, 4);

  return (
    <div className="card stock-card">
      <div className="stock-card-header">
        <div>
          <div className="stock-card-title">Inventory Alerts</div>
          <div className="stock-card-sub">Supplies below minimum stock level</div>
        </div>
        <button
          type="button"
          className="stock-btn-view"
          onClick={() => navigate('/inventory')}
        >
          View All
        </button>
      </div>

      <div className="stock-summary">
        <div className="stock-summary-item">
          <div className="stock-summary-value">${totalStockValue.toLocaleString()}</div>
          <div className="stock-summary-label">Stock Value</div>
        </div>
        <div className="stock-summary-item">
          <div className="stock-summary-value">{totalItems}</div>
          <div className="stock-summary-label">Total Items</div>
        </div>
      </div>

      {/* Availability bar */}
      <div className="stock-avail-bar-wrap">
        <div className="stock-avail-label">Stock Availability</div>
        <div className="stock-avail-bar">
          <div
            className="stock-avail-seg"
            style={{ width: `${(inStockCount / total) * 100}%`, background: '#16A34A' }}
          />
          <div
            className="stock-avail-seg"
            style={{ width: `${(lowStockCount / total) * 100}%`, background: '#D97706' }}
          />
          <div
            className="stock-avail-seg"
            style={{ width: `${(outOfStockCount / total) * 100}%`, background: '#DC2626' }}
          />
        </div>
        <div className="stock-avail-legend">
          <div className="stock-avail-legend-item">
            <div className="stock-avail-legend-dot" style={{ background: '#16A34A' }} />
            In Stock ({inStockCount})
          </div>
          <div className="stock-avail-legend-item">
            <div className="stock-avail-legend-dot" style={{ background: '#D97706' }} />
            Low ({lowStockCount})
          </div>
          <div className="stock-avail-legend-item">
            <div className="stock-avail-legend-dot" style={{ background: '#DC2626' }} />
            Out ({outOfStockCount})
          </div>
        </div>
      </div>

      {/* Low & Out of stock items */}
      <div className="stock-items-list">
        {alertItems.length === 0 ? (
          <div style={{ fontSize: 12.5, color: 'var(--text-muted)', padding: '8px 0' }}>
            All inventory items are adequately stocked.
          </div>
        ) : (
          alertItems.map((item) => {
            const cls = STATUS_CLASS[item.derivedStatus] || 'low';
            return (
              <div key={item.id} className={`stock-item-row is-${cls}`}>
                <div className="stock-item-info">
                  <div className="stock-item-name">{item.name}</div>
                  <div className="stock-item-min">
                    Min level: {item.minimumStock} {item.unit}
                  </div>
                </div>
                <div className="stock-item-qty">
                  {item.quantity} {item.unit}
                </div>
                <span className={`stock-item-badge ${cls}`}>{item.derivedStatus}</span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
