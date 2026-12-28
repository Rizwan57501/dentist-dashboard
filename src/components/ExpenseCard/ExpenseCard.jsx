import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { expenseData, totalExpense } from '../../data/dashboardData';
import './ExpenseCard.css';

const CustomTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    return (
      <div
        style={{
          background: '#0F2920',
          color: '#FFFFFF',
          borderRadius: 8,
          padding: '8px 12px',
          fontSize: 12,
          boxShadow: '0 4px 16px rgba(15, 41, 32, 0.2)',
        }}
      >
        <div style={{ color: '#A7C4B9', marginBottom: 2 }}>{payload[0].name}</div>
        <div style={{ fontWeight: 700, fontSize: 13.5 }}>{payload[0].value}%</div>
      </div>
    );
  }
  return null;
};

export default function ExpenseCard() {
  return (
    <div className="card expense-card">
      <div className="expense-card-title">Expense Breakdown</div>

      <div className="expense-donut-wrap">
        <ResponsiveContainer width="100%" height={180}>
          <PieChart>
            <Pie
              data={expenseData}
              cx="50%"
              cy="50%"
              innerRadius={55}
              outerRadius={80}
              paddingAngle={3}
              dataKey="value"
              startAngle={90}
              endAngle={-270}
            >
              {expenseData.map((entry) => (
                <Cell key={entry.name} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="expense-donut-center">
          <div className="expense-donut-total">{totalExpense}</div>
          <div className="expense-donut-label">Total</div>
        </div>
      </div>

      <div className="expense-legend">
        {expenseData.map((item) => (
          <div key={item.name} className="expense-legend-item">
            <div className="expense-legend-left">
              <div className="expense-legend-dot" style={{ background: item.color }} />
              <span className="expense-legend-name">{item.name}</span>
            </div>
            <span className="expense-legend-pct">{item.value}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}
