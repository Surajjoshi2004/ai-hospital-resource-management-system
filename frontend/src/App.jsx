import React, { useEffect, useState } from 'react';
import Sidebar from './components/Sidebar.jsx';
import Header from './components/Header.jsx';
import Dashboard from './components/Dashboard.jsx';
import Beds from './components/Beds.jsx';
import Staff from './components/Staff.jsx';
import Equipment from './components/Equipment.jsx';
import Alerts from './components/Alerts.jsx';
import Analytics from './components/Analytics.jsx';
import { useSocket } from './hooks/useSocket.js';
import { useHospitalStore } from './store/useHospitalStore.js';
import './index.css';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const { bootstrap, theme } = useHospitalStore();
  useSocket();

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  const views = {
    dashboard: <Dashboard setActiveTab={setActiveTab} />,
    beds: <Beds />,
    staff: <Staff />,
    equipment: <Equipment />,
    alerts: <Alerts />,
    analytics: <Analytics />,
  };

  return (
    <div className="app-root">
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        open={sidebarOpen}
        setOpen={setSidebarOpen}
      />
      <div className={`main-content ${sidebarOpen ? 'sidebar-open' : 'sidebar-closed'}`}>
        <Header
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          setSidebarOpen={setSidebarOpen}
          sidebarOpen={sidebarOpen}
        />
        <main className="page-body">{views[activeTab]}</main>
      </div>
    </div>
  );
}
