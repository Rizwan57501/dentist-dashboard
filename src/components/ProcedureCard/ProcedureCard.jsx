import { procedureData } from '../../data/dashboardData';
import './ProcedureCard.css';

const totalProcedures = procedureData.reduce((sum, item) => sum + item.count, 0);

export default function ProcedureCard() {
  return (
    <div className="card procedure-card">
      <div className="procedure-card-header">
        <div>
          <div className="procedure-card-title">Procedures This Week</div>
          <div className="procedure-card-sub">Common dental treatments performed</div>
        </div>
        <span className="procedure-total-badge">{totalProcedures} total</span>
      </div>

      <div className="procedure-list">
        {procedureData.map((item) => (
          <div key={item.name} className="procedure-item">
            <div className="procedure-item-top">
              <div className="procedure-item-left">
                <span
                  className="procedure-legend-dot"
                  style={{ background: item.color }}
                  aria-hidden="true"
                />
                <span className="procedure-item-name">{item.name}</span>
              </div>
              <div className="procedure-item-stats">
                <span className="procedure-item-count">{item.count}</span>
                <span className="procedure-item-pct">({item.percent}%)</span>
              </div>
            </div>
            <div className="procedure-progress-track">
              <div
                className="procedure-progress-fill"
                style={{ width: `${item.percent}%`, background: item.color }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
