import React from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useHospitalStore } from '../store/useHospitalStore.js';

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      <p className="chart-tooltip__label">{label}</p>
      <p className="chart-tooltip__value">{payload[0].value}%</p>
    </div>
  );
};

function wardOccupancy(ward) {
  return ward.capacity ? Math.round((ward.current_occupancy / ward.capacity) * 100) : 0;
}

export default function Analytics() {
  const stats = useHospitalStore((state) => state.stats) || {};
  const wards = stats.wards || [];
  const peakWard = wards.reduce((peak, ward) => {
    const occupancy = wardOccupancy(ward);
    return occupancy > peak.occupancy ? { name: ward.name, occupancy } : peak;
  }, { name: 'None', occupancy: 0 });
  const wardChart = wards.map((ward) => ({ ward: ward.name, occupancy: wardOccupancy(ward), capacity: ward.capacity }));

  return (
    <div className="analytics-page">
      <div className="analytics-kpi">
        {[
          { label: 'Avg Stay', value: `${stats.averagePatientStay || 0} days` },
          { label: 'Current Occupancy', value: `${stats.occupancyPct || 0}%` },
          { label: 'Equipment Utilization', value: `${Math.round((stats.equipmentUtilizationRate || 0) * 100)}%` },
          { label: 'Peak Ward', value: `${peakWard.name} ${peakWard.occupancy}%` },
        ].map(({ label, value }) => (
          <div key={label} className="kpi-card kpi-card--neutral">
            <span className="kpi-card__label">{label}</span>
            <div className="kpi-card__value">{value}</div>
          </div>
        ))}
      </div>

      <div className="card chart-card">
        <div className="card__header">
          <h2 className="card__title">7-Day Occupancy Trend</h2>
        </div>
        <ResponsiveContainer width="100%" height={220}>
          <AreaChart data={stats.trends7 || []} margin={{ top: 10, right: 16, bottom: 0, left: -16 }}>
            <defs>
              <linearGradient id="occ" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#0f766e" stopOpacity={0.2} />
                <stop offset="95%" stopColor="#0f766e" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis dataKey="day" tick={{ fontSize: 12, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
            <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} tickFormatter={(value) => `${value}%`} />
            <Tooltip content={<CustomTooltip />} />
            <Area type="monotone" dataKey="occupancy" stroke="#0f766e" strokeWidth={2} fill="url(#occ)" dot={{ r: 4, fill: '#0f766e', strokeWidth: 0 }} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="card chart-card">
        <div className="card__header">
          <h2 className="card__title">Ward Occupancy Breakdown</h2>
        </div>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={wardChart} margin={{ top: 10, right: 16, bottom: 0, left: -16 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
            <XAxis dataKey="ward" tick={{ fontSize: 12, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
            <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} tickFormatter={(value) => `${value}%`} />
            <Tooltip content={<CustomTooltip />} />
            <Bar dataKey="occupancy" fill="#0f766e" radius={[4, 4, 0, 0]} maxBarSize={40} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="card chart-card">
        <div className="card__header">
          <h2 className="card__title">30-Day Occupancy</h2>
        </div>
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={stats.trends30 || []} margin={{ top: 10, right: 16, bottom: 0, left: -16 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
            <XAxis dataKey="day" tick={{ fontSize: 10, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} interval={4} />
            <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} tickFormatter={(value) => `${value}%`} />
            <Tooltip content={<CustomTooltip />} />
            <Bar dataKey="occupancy" fill="#f97316" radius={[2, 2, 0, 0]} maxBarSize={12} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
