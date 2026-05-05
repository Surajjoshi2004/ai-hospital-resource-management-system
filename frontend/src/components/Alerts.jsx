import React, { useState } from 'react';
import { AlertTriangle, CheckCircle, Info, X } from 'lucide-react';
import { useAlerts } from '../hooks/useAlerts.js';

const SEVERITY = {
  critical: { label: 'Critical', icon: AlertTriangle, cls: 'alert--critical', badge: 'badge--danger' },
  warning: { label: 'Warning', icon: AlertTriangle, cls: 'alert--warning', badge: 'badge--warning' },
  info: { label: 'Info', icon: Info, cls: 'alert--info', badge: 'badge--info' },
};

function alertTime(value) {
  if (!value) return 'Live';
  return new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export default function Alerts() {
  const { all } = useAlerts();
  const [filter, setFilter] = useState('all');
  const [resolvedLocal, setResolvedLocal] = useState([]);

  const activeAlerts = all.filter((alert) => !resolvedLocal.includes(alert.id));
  const filtered = activeAlerts.filter((alert) => filter === 'all' || alert.severity === filter);

  return (
    <div className="alerts-page">
      <div className="filter-bar">
        <div className="status-filters">
          {['all', 'critical', 'warning', 'info'].map((severity) => (
            <button key={severity} className={`status-pill ${filter === severity ? 'status-pill--active' : ''}`} onClick={() => setFilter(severity)}>
              {severity === 'all'
                ? `All (${activeAlerts.length})`
                : `${SEVERITY[severity].label} (${activeAlerts.filter((alert) => alert.severity === severity).length})`}
            </button>
          ))}
        </div>
      </div>

      <div className="alert-list">
        {filtered.length === 0 && (
          <div className="empty-state-card">
            <CheckCircle size={32} />
            <p>No active alerts</p>
          </div>
        )}
        {filtered.map((alert) => {
          const severity = SEVERITY[alert.severity] || SEVERITY.info;
          const Icon = severity.icon;
          return (
            <div key={alert.id} className={`alert-card ${severity.cls}`}>
              <div className="alert-card__icon"><Icon size={18} /></div>
              <div className="alert-card__body">
                <p className="alert-card__msg">{alert.message}</p>
                <div className="alert-card__meta">
                  <span className={`badge ${severity.badge}`}>{severity.label}</span>
                  <span className="text-muted">{alert.ward_name || alert.type || 'Operations'}</span>
                  <span className="text-muted">{alertTime(alert.created_at)}</span>
                </div>
              </div>
              <button className="icon-btn alert-card__resolve" title="Resolve alert" onClick={() => setResolvedLocal([...resolvedLocal, alert.id])}>
                <X size={16} />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
