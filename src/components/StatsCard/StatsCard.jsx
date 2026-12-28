import {
  FiUsers,
  FiCalendar,
  FiDollarSign,
  FiCreditCard,
  FiTrendingUp,
  FiTrendingDown,
} from 'react-icons/fi';
import { statsData } from '../../data/dashboardData';
import { initialInvoices, reconcileInvoicesWithPayments } from '../../data/invoicesData';
import { initialPayments } from '../../data/paymentsData';
import { readStoredData } from '../../utils/storage';
import './StatsCard.css';

const iconMap = {
  patients: <FiUsers />,
  calendar: <FiCalendar />,
  revenue:  <FiDollarSign />,
  payments: <FiCreditCard />,
};

export default function StatsCards() {
  const rawInvoices = readStoredData('dentacare_invoices_v1', initialInvoices);
  const payments = readStoredData('dentacare_payments_v1', initialPayments);
  const invoices = reconcileInvoicesWithPayments(rawInvoices, payments);

  const collectedTotal = payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
  const pendingBalance = invoices.reduce((sum, i) => sum + Number(i.balance || 0), 0);
  const openInvoiceCount = invoices.filter((i) => i.balance > 0).length;

  const displayStats = statsData.map((stat) => {
    if (stat.icon === 'revenue') {
      return { ...stat, value: `$${collectedTotal.toLocaleString()}` };
    }
    if (stat.icon === 'payments') {
      return {
        ...stat,
        value: `$${pendingBalance.toLocaleString()}`,
        comparison: `${openInvoiceCount} open invoices`,
      };
    }
    return stat;
  });

  return (
    <div className="stats-grid">
      {displayStats.map((stat) => (
        <div key={stat.id} className="card stats-card">
          <div className="stats-card-top">
            <div
              className="stats-card-icon"
              style={{ background: `${stat.color}14`, color: stat.color }}
            >
              {iconMap[stat.icon]}
            </div>
            <div className={`stats-card-trend ${stat.trend >= 0 ? 'up' : 'down'}`}>
              {stat.trend >= 0 ? <FiTrendingUp size={12} /> : <FiTrendingDown size={12} />}
              {stat.trend >= 0 ? '+' : ''}
              {stat.trend}%
            </div>
          </div>

          <div className="stats-card-body">
            <div className="stats-card-title">{stat.title}</div>
            <div className="stats-card-value">{stat.value}</div>
            <div className="stats-card-compare">{stat.comparison}</div>
          </div>
        </div>
      ))}
    </div>
  );
}
