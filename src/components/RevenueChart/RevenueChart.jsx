import { useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { revenueData } from '../../data/dashboardData';
import './RevenueChart.css';

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div
        style={{
          background: '#0F2920',
          color: '#FFFFFF',
          borderRadius: 8,
          padding: '8px 12px',
          fontSize: 12,
          lineHeight: 1.65,
          boxShadow: '0 4px 16px rgba(15, 41, 32, 0.2)',
        }}
      >
        <div style={{ color: '#A7C4B9', marginBottom: 3 }}>{label}</div>
        {payload.map((p) => (
          <div key={p.name} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: 2,
                background: p.fill,
                display: 'inline-block',
              }}
            />
            <span style={{ color: '#D1E7DD' }}>
              {p.name === 'current' ? 'This Period' : 'Last Period'}:
            </span>
            <span style={{ fontWeight: 700 }}>${p.value.toLocaleString()}</span>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

export default function RevenueChart() {
  const [filter, setFilter] = useState('6m');

  const sliceCount = filter === '1m' ? 1 : filter === '3m' ? 3 : 6;
  const visibleData = revenueData.slice(-sliceCount);

  return (
    <div className="card revenue-card">
      <div className="revenue-card-header">
        <div className="revenue-card-title">Revenue Comparison</div>
        <select
          className="revenue-card-filter"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          aria-label="Select revenue comparison period"
        >
          <option value="6m">Last 6 months</option>
          <option value="3m">Last 3 months</option>
          <option value="1m">This month</option>
        </select>
      </div>

      <div className="revenue-legend">
        <div className="revenue-legend-item">
          <div className="revenue-legend-dot" style={{ background: '#1B6B50' }} />
          This Period
        </div>
        <div className="revenue-legend-item">
          <div className="revenue-legend-dot" style={{ background: '#DCE5E1' }} />
          Last Period
        </div>
      </div>

      <ResponsiveContainer width="100%" height={190}>
        <BarChart
          data={visibleData}
          barCategoryGap="32%"
          margin={{ top: 4, right: 4, bottom: 0, left: -16 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#EFF3F1" vertical={false} />
          <XAxis
            dataKey="month"
            tick={{ fontSize: 11.5, fill: '#7D8F88' }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 11.5, fill: '#7D8F88' }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
          />
          <Tooltip
            content={<CustomTooltip />}
            cursor={{ fill: 'rgba(27, 107, 80, 0.05)' }}
          />
          <Bar dataKey="last" fill="#DCE5E1" radius={[4, 4, 0, 0]} />
          <Bar dataKey="current" fill="#1B6B50" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
