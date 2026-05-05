import React from 'react';
import { AlertTriangle, BedDouble, Minus, Plus, TrendingDown, TrendingUp, Users } from 'lucide-react';
import { useHospitalStore } from '../store/useHospitalStore.js';

function TrendIcon({ trend }) {
  if (trend === 'up') return <TrendingUp size={13} className="trend-icon trend-icon--up" />;
  if (trend === 'down') return <TrendingDown size={13} className="trend-icon trend-icon--down" />;
  return <Minus size={13} className="trend-icon trend-icon--flat" />;
}

function occupancyColor(pct) {
  if (pct >= 90) return '#dc2626';
  if (pct >= 75) return '#f97316';
  return '#0f766e';
}

function formatTime(value) {
  if (!value) return 'Live';
  return new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function Dashboard({ setActiveTab }) {
  const { stats, alerts, equipment } = useHospitalStore();
  const wards = stats?.wards || [];
  const criticalAlerts = alerts.filter((alert) => alert.severity === 'critical' && !alert.resolved_at).length;
  const lowEquipment = equipment.filter((item) => item.quantity < item.min_threshold).length;

  const kpis = [
    {
      label: 'Total Beds',
      value: stats?.totalBeds || 0,
      sub: `${wards.length || 0} wards reporting`,
      icon: BedDouble,
      color: 'blue',
    },
    {
      label: 'Occupancy Rate',
      value: `${stats?.occupancyPct || 0}%`,
      sub: 'Updated from live dashboard',
      icon: TrendingUp,
      color: 'teal',
      trend: 'up',
    },
    {
      label: 'Staff on Duty',
      value: stats?.staffOnDuty || 0,
      sub: 'Across active shifts',
      icon: Users,
      color: 'amber',
    },
    {
      label: 'Active Alerts',
      value: stats?.activeAlerts || alerts.length || 0,
      sub: `${criticalAlerts} critical`,
      icon: AlertTriangle,
      color: 'red',
      trend: criticalAlerts ? 'up' : 'down',
    },
  ];

  const recentAlerts = alerts.slice(0, 5);

  return (
    <div className="dashboard">
      <section className="kpi-grid">
        {kpis.map(({ label, value, sub, icon: Icon, color, trend }) => (
          <div key={label} className={`kpi-card kpi-card--${color}`}>
            <div className="kpi-card__top">
              <span className="kpi-card__label">{label}</span>
              <div className={`kpi-card__icon-wrap kpi-icon--${color}`}>
                <Icon size={16} />
              </div>
            </div>
            <div className="kpi-card__value">{value}</div>
            <div className="kpi-card__sub">
              {trend && <TrendIcon trend={trend} />}
              {sub}
            </div>
          </div>
        ))}
      </section>

      <div className="dashboard__body">
        <section className="card ward-summary">
          <div className="card__header">
            <h2 className="card__title">Ward Occupancy</h2>
            <span className="badge badge--info">Live</span>
          </div>
          <div className="ward-list">
            {wards.length === 0 && <p className="empty-state">Ward data is loading.</p>}
            {wards.map((ward) => {
              const pct = ward.capacity ? Math.round((ward.current_occupancy / ward.capacity) * 100) : 0;
              return (
                <div key={ward.id || ward.name} className="ward-row">
                  <div className="ward-row__meta">
                    <span className="ward-row__name">{ward.name}</span>
                    <span className="ward-row__count">{ward.current_occupancy}/{ward.capacity}</span>
                  </div>
                  <div className="ward-bar">
                    <div className="ward-bar__fill" style={{ width: `${pct}%`, background: occupancyColor(pct) }} />
                  </div>
                  <span className="ward-row__pct" style={{ color: occupancyColor(pct) }}>{pct}%</span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="card activity-feed">
          <div className="card__header">
            <h2 className="card__title">Recent Activity</h2>
          </div>
          <div className="activity-list">
            {recentAlerts.length === 0 && <p className="empty-state">No recent activity yet.</p>}
            {recentAlerts.map((alert) => (
              <div key={alert.id} className="activity-item">
                <span className={`activity-dot activity-dot--${alert.severity === 'critical' ? 'red' : alert.severity === 'warning' ? 'amber' : 'blue'}`} />
                <div className="activity-item__body">
                  <p className="activity-item__msg">{alert.message}</p>
                  <span className="activity-item__time">{formatTime(alert.created_at)}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="card quick-actions">
          <div className="card__header">
            <h2 className="card__title">Quick Actions</h2>
            {lowEquipment > 0 && <span className="badge badge--warning">{lowEquipment} low stock</span>}
          </div>
          <div className="qa-grid">
            {[
              { label: 'Admit Patient', color: 'teal', tab: 'beds' },
              { label: 'Discharge', color: 'blue', tab: 'beds' },
              { label: 'Assign Equipment', color: 'amber', tab: 'equipment' },
              { label: 'Resolve Alert', color: 'red', tab: 'alerts' },
            ].map(({ label, color, tab }) => (
              <button key={label} className={`qa-btn qa-btn--${color}`} onClick={() => setActiveTab(tab)}>
                <Plus size={14} />
                {label}
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
