import { useState } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { arrivalDataByPeriod, arrivalMetaByPeriod } from '../../data/dashboardData';
import './ChartCard.css';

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
          boxShadow: '0 4px 16px rgba(15, 41, 32, 0.2)',
        }}
      >
        <div style={{ marginBottom: 2, color: '#A7C4B9' }}>{label}</div>
        <div style={{ fontWeight: 700, fontSize: 13.5 }}>{payload[0].value} patients</div>
      </div>
    );
  }
  return null;
};

export default function ChartCard() {
  const [filter, setFilter] = useState('weekly');
  const data = arrivalDataByPeriod[filter];
  const meta = arrivalMetaByPeriod[filter];

  return (
    <div className="card chart-card">
      <div className="chart-card-header">
        <div className="chart-card-meta">
          <div className="chart-card-title">Patient Arrivals</div>
          <div className="chart-card-sub">
            {meta.subtitle}
            <span className="chart-card-growth">{meta.growth}</span>
          </div>
        </div>
        <select
          className="chart-card-filter"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          aria-label="Select patient arrivals period"
        >
          <option value="weekly">Weekly</option>
          <option value="monthly">Monthly</option>
          <option value="yearly">Yearly</option>
        </select>
      </div>

      <ResponsiveContainer width="100%" height={220}>
        <AreaChart data={data} margin={{ top: 6, right: 8, bottom: 0, left: -16 }}>
          <defs>
            <linearGradient id="arrivalGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1B6B50" stopOpacity={0.22} />
              <stop offset="100%" stopColor="#1B6B50" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#EFF3F1" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11.5, fill: '#7D8F88' }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 11.5, fill: '#7D8F88' }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            content={<CustomTooltip />}
            cursor={{ stroke: '#1B6B50', strokeWidth: 1, strokeDasharray: '4 2' }}
          />
          <Area
            type="monotone"
            dataKey="patients"
            stroke="#1B6B50"
            strokeWidth={2.25}
            fill="url(#arrivalGrad)"
            dot={false}
            activeDot={{ r: 5, fill: '#1B6B50', stroke: '#FFFFFF', strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
