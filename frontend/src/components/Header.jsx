import React, { useState } from 'react';
import { Bell, LogIn, Menu, Moon, Search, Sun, User } from 'lucide-react';
import { useHospitalStore } from '../store/useHospitalStore.js';

const PAGE_TITLES = {
  dashboard: { title: 'Dashboard', sub: 'Live operations overview' },
  beds: { title: 'Bed Management', sub: 'Real-time ward status' },
  staff: { title: 'Staff', sub: 'Shift roster and duty status' },
  equipment: { title: 'Equipment', sub: 'Inventory and assignments' },
  alerts: { title: 'Alerts', sub: 'Active notifications' },
  analytics: { title: 'Analytics', sub: 'Occupancy and utilization trends' },
};

export default function Header({ activeTab, setActiveTab, setSidebarOpen, sidebarOpen }) {
  const { title, sub } = PAGE_TITLES[activeTab] || PAGE_TITLES.dashboard;
  const { user, login, theme, setTheme, alerts } = useHospitalStore();
  const [email, setEmail] = useState('admin@hospital.local');
  const [password, setPassword] = useState('Admin123!');
  const [error, setError] = useState('');
  const activeAlerts = alerts.filter((alert) => !alert.resolved_at).length;

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    try {
      await login(email, password);
    } catch {
      setError('Sign-in failed');
    }
  };

  return (
    <header className="top-header">
      <div className="top-header__left">
        <button className="icon-btn" onClick={() => setSidebarOpen(!sidebarOpen)} aria-label="Toggle menu">
          <Menu size={20} />
        </button>
        <div>
          <h1 className="top-header__title">{title}</h1>
          <p className="top-header__sub">{sub}</p>
        </div>
      </div>

      <div className="top-header__right">
        <div className="search-box top-header__search">
          <Search size={15} />
          <input placeholder="Search operations" className="search-input" />
        </div>

        {!user && (
          <form className="login-form" onSubmit={submit}>
            <input className="login-input" value={email} onChange={(event) => setEmail(event.target.value)} aria-label="Email" />
            <input className="login-input login-input--password" value={password} onChange={(event) => setPassword(event.target.value)} type="password" aria-label="Password" />
            <button className="icon-btn icon-btn--primary" aria-label="Sign in">
              <LogIn size={18} />
            </button>
            {error && <span className="login-error">{error}</span>}
          </form>
        )}

        <button className="icon-btn alert-btn" aria-label="Alerts" onClick={() => setActiveTab('alerts')}>
          <Bell size={20} />
          {activeAlerts > 0 && <span className="alert-dot" />}
        </button>

        <button className="icon-btn" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label="Toggle theme">
          {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
        </button>

        <div className="user-chip">
          <div className="user-chip__avatar">
            <User size={14} />
          </div>
          <span className="user-chip__name">{user?.name || 'Admin'}</span>
        </div>
      </div>
    </header>
  );
}
