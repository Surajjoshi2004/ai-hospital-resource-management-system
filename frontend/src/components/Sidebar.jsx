import React from 'react';
import { Activity, BarChart2, BedDouble, Bell, ChevronLeft, ChevronRight, LayoutDashboard, LogOut, Package, Users } from 'lucide-react';
import { useHospitalStore } from '../store/useHospitalStore.js';

const NAV = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'beds', label: 'Bed Management', icon: BedDouble },
  { id: 'staff', label: 'Staff', icon: Users },
  { id: 'equipment', label: 'Equipment', icon: Package },
  { id: 'alerts', label: 'Alerts', icon: Bell },
  { id: 'analytics', label: 'Analytics', icon: BarChart2 },
];

export default function Sidebar({ activeTab, setActiveTab, open, setOpen }) {
  const { alerts, logout } = useHospitalStore();
  const activeAlerts = alerts.filter((alert) => !alert.resolved_at).length;

  return (
    <aside className={`sidebar ${open ? 'sidebar--open' : 'sidebar--collapsed'}`}>
      <div className="sidebar__brand">
        <div className="sidebar__logo">
          <Activity size={20} />
        </div>
        {open && (
          <div className="sidebar__brand-text">
            <span className="sidebar__brand-name">MedOps</span>
            <span className="sidebar__brand-sub">Command Center</span>
          </div>
        )}
        <button className="sidebar__toggle" onClick={() => setOpen(!open)} aria-label="Toggle sidebar">
          {open ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
        </button>
      </div>

      <nav className="sidebar__nav">
        {NAV.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            className={`sidebar__item ${activeTab === id ? 'sidebar__item--active' : ''}`}
            onClick={() => setActiveTab(id)}
            title={!open ? label : undefined}
          >
            <span className="sidebar__item-icon">
              <Icon size={18} />
              {id === 'alerts' && activeAlerts > 0 && <span className="sidebar__badge">{activeAlerts}</span>}
            </span>
            {open && <span className="sidebar__item-label">{label}</span>}
          </button>
        ))}
      </nav>

      <div className="sidebar__footer">
        <button className="sidebar__item sidebar__item--logout" onClick={logout} title={!open ? 'Logout' : undefined}>
          <span className="sidebar__item-icon"><LogOut size={18} /></span>
          {open && <span className="sidebar__item-label">Logout</span>}
        </button>
      </div>
    </aside>
  );
}
