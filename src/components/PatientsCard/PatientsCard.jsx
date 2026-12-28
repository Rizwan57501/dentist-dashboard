import { patientsBreakdown } from '../../data/dashboardData';
import './PatientsCard.css';

const AVATARS = ['EC', 'MJ', 'SL', 'DB', 'AP'];

export default function PatientsCard() {
  const { newPatients, returningPatients, totalThisMonth, growth } = patientsBreakdown;

  return (
    <div className="card patients-card">
      <div className="patients-card-title">Patient Overview</div>

      <div className="patients-total-row">
        <span className="patients-total-number">{totalThisMonth}</span>
        <span className="patients-total-growth">{growth} this month</span>
      </div>

      <div className="patients-type">
        <div className="patients-type-row">
          <div className="patients-type-header">
            <span className="patients-type-label">New Patients</span>
            <span className="patients-type-count">
              {newPatients.count} ({newPatients.percent}%)
            </span>
          </div>
          <div className="patients-progress-track">
            <div
              className="patients-progress-fill"
              style={{ width: `${newPatients.percent}%`, background: '#1B6B50' }}
            />
          </div>
        </div>

        <div className="patients-type-row">
          <div className="patients-type-header">
            <span className="patients-type-label">Returning Patients</span>
            <span className="patients-type-count">
              {returningPatients.count} ({returningPatients.percent}%)
            </span>
          </div>
          <div className="patients-progress-track">
            <div
              className="patients-progress-fill"
              style={{ width: `${returningPatients.percent}%`, background: '#0D9488' }}
            />
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', marginTop: 4 }}>
        <div className="patients-avatar-row">
          {AVATARS.map((av) => (
            <div key={av} className="patients-mini-avatar">
              {av}
            </div>
          ))}
        </div>
        <span className="patients-more-text">+{totalThisMonth - 5} active patients</span>
      </div>
    </div>
  );
}
