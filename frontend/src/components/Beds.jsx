import React, { useMemo, useState } from 'react';
import { Clock, MapPin, Tag, User, X } from 'lucide-react';
import { useHospitalStore } from '../store/useHospitalStore.js';

const STATUS = {
  available: { label: 'Available', color: '#0f766e', bg: '#e1f5ee' },
  occupied: { label: 'Occupied', color: '#1d4ed8', bg: '#dbeafe' },
  reserved: { label: 'Reserved', color: '#92400e', bg: '#fef3c7' },
  cleaning: { label: 'Cleaning', color: '#6b21a8', bg: '#f3e8ff' },
  maintenance: { label: 'Maintenance', color: '#dc2626', bg: '#fee2e2' },
};

export default function Beds() {
  const beds = useHospitalStore((state) => state.beds);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [wardFilter, setWardFilter] = useState('all');

  const wards = useMemo(() => beds.reduce((acc, bed) => {
    const key = bed.ward_name || bed.ward_id || 'Ward';
    acc[key] = [...(acc[key] || []), bed];
    return acc;
  }, {}), [beds]);
  const wardEntries = Object.entries(wards);

  return (
    <div className="beds-page">
      <div className="filter-bar">
        <div className="filter-bar__left">
          <input className="filter-input" placeholder="Search bed ID" value={search} onChange={(event) => setSearch(event.target.value)} />
          <select className="filter-select" value={wardFilter} onChange={(event) => setWardFilter(event.target.value)}>
            <option value="all">All wards</option>
            {wardEntries.map(([ward]) => <option key={ward} value={ward}>{ward}</option>)}
          </select>
        </div>
        <div className="status-filters">
          {['all', ...Object.keys(STATUS)].map((status) => (
            <button
              key={status}
              className={`status-pill ${filter === status ? 'status-pill--active' : ''}`}
              style={filter === status && status !== 'all' ? { background: STATUS[status].bg, color: STATUS[status].color, borderColor: STATUS[status].color } : {}}
              onClick={() => setFilter(status)}
            >
              {status === 'all' ? 'All' : STATUS[status].label}
            </button>
          ))}
        </div>
      </div>

      <div className="bed-legend">
        {Object.entries(STATUS).map(([key, { label, color }]) => (
          <span key={key} className="legend-item">
            <span className="legend-dot" style={{ background: color }} />
            {label}
          </span>
        ))}
      </div>

      {wardEntries.length === 0 && <div className="empty-state-card">Bed data is loading.</div>}
      {wardEntries
        .filter(([ward]) => wardFilter === 'all' || ward === wardFilter)
        .map(([ward, wardBeds]) => {
          const filtered = wardBeds.filter((bed) =>
            (filter === 'all' || bed.status === filter) &&
            (bed.bed_number || '').toLowerCase().includes(search.toLowerCase())
          );
          return (
            <section key={ward} className="card ward-section">
              <div className="card__header">
                <h2 className="card__title">{ward}</h2>
                <div className="ward-section__stats">
                  <span className="badge badge--success">{wardBeds.filter((bed) => bed.status === 'available').length} free</span>
                  <span className="badge badge--info">{wardBeds.filter((bed) => bed.status === 'occupied').length} occupied</span>
                </div>
              </div>
              <div className="bed-grid">
                {filtered.length === 0 && <p className="empty-state">No beds match the current filters.</p>}
                {filtered.map((bed) => (
                  <button
                    key={bed.id}
                    className="bed-cell"
                    style={{
                      background: STATUS[bed.status]?.bg || '#f8fafc',
                      borderColor: STATUS[bed.status]?.color || '#64748b',
                      color: STATUS[bed.status]?.color || '#64748b',
                    }}
                    onClick={() => setSelected({ ...bed, ward })}
                    title={`${bed.bed_number} - ${STATUS[bed.status]?.label || bed.status}`}
                  >
                    <span className="bed-cell__id">{bed.bed_number?.split('-').pop()}</span>
                    <span className="bed-cell__status">{STATUS[bed.status]?.label || bed.status}</span>
                  </button>
                ))}
              </div>
            </section>
          );
        })}

      {selected && (
        <div className="modal-overlay" onClick={() => setSelected(null)}>
          <div className="modal" onClick={(event) => event.stopPropagation()}>
            <div className="modal__header">
              <h2 className="modal__title">Bed {selected.bed_number}</h2>
              <button className="icon-btn" onClick={() => setSelected(null)} aria-label="Close"><X size={18} /></button>
            </div>
            <div className="modal__body">
              <div className="modal__detail"><MapPin size={15} /> <span>{selected.ward} Ward</span></div>
              <div className="modal__detail">
                <Tag size={15} />
                <span className="badge" style={{ background: STATUS[selected.status]?.bg, color: STATUS[selected.status]?.color }}>
                  {STATUS[selected.status]?.label || selected.status}
                </span>
              </div>
              {selected.patient_name && <div className="modal__detail"><User size={15} /> <span>{selected.patient_name}</span></div>}
              <div className="modal__detail">
                <Clock size={15} />
                <span>{selected.last_updated ? new Date(selected.last_updated).toLocaleString() : 'Updated now'}</span>
              </div>
            </div>
            <div className="modal__actions">
              {selected.status === 'available' && <button className="btn btn--primary">Admit Patient</button>}
              {selected.status === 'occupied' && <button className="btn btn--outline">Discharge</button>}
              <button className="btn btn--ghost" onClick={() => setSelected(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
