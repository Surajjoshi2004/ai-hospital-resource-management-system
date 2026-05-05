import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useHospitalStore } from '../store/useHospitalStore.js';

const STATUS_MAP = {
  on_duty: { label: 'On Duty', cls: 'badge--success' },
  on_break: { label: 'On Break', cls: 'badge--warning' },
  off_duty: { label: 'Off Duty', cls: 'badge--neutral' },
};

function initials(name) {
  return (name || 'NA').split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase();
}

function displayShift(shift) {
  return shift ? shift.replace('_', ' ') : 'Unassigned';
}

export default function Staff() {
  const staff = useHospitalStore((state) => state.staff);
  const [search, setSearch] = useState('');
  const [shiftFilter, setShiftFilter] = useState('all');
  const [wardFilter, setWardFilter] = useState('All Wards');

  const wards = useMemo(() => ['All Wards', ...new Set(staff.map((person) => person.ward_name || 'Unassigned'))], [staff]);
  const shifts = useMemo(() => ['all', ...new Set(staff.map((person) => person.shift).filter(Boolean))], [staff]);

  const filtered = staff.filter((person) => {
    const name = person.user_name || person.role || '';
    return name.toLowerCase().includes(search.toLowerCase()) &&
      (shiftFilter === 'all' || person.shift === shiftFilter) &&
      (wardFilter === 'All Wards' || (person.ward_name || 'Unassigned') === wardFilter);
  });

  return (
    <div className="staff-page">
      <div className="filter-bar">
        <div className="filter-bar__left">
          <div className="search-box">
            <Search size={15} />
            <input className="search-input" placeholder="Search staff" value={search} onChange={(event) => setSearch(event.target.value)} />
          </div>
          <select className="filter-select" value={wardFilter} onChange={(event) => setWardFilter(event.target.value)}>
            {wards.map((ward) => <option key={ward}>{ward}</option>)}
          </select>
        </div>
        <div className="status-filters">
          {shifts.map((shift) => (
            <button key={shift} className={`status-pill ${shiftFilter === shift ? 'status-pill--active' : ''}`} onClick={() => setShiftFilter(shift)}>
              {shift === 'all' ? 'All Shifts' : displayShift(shift)}
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        <div className="card__header">
          <h2 className="card__title">Staff Roster</h2>
          <span className="badge badge--info">{filtered.length} members</span>
        </div>
        {filtered.length === 0 ? (
          <p className="empty-state">No staff match your filters.</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Role</th>
                  <th>Ward</th>
                  <th>Shift</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((person) => {
                  const name = person.user_name || person.role || 'Staff member';
                  const status = STATUS_MAP[person.status] || STATUS_MAP.off_duty;
                  return (
                    <tr key={person.id}>
                      <td>
                        <div className="staff-name-cell">
                          <div className="avatar">{initials(name)}</div>
                          {name}
                        </div>
                      </td>
                      <td className="text-muted">{person.role}</td>
                      <td>{person.ward_name || 'Unassigned'}</td>
                      <td><span className={`shift-badge shift-badge--${person.shift || 'morning'}`}>{displayShift(person.shift)}</span></td>
                      <td><span className={`badge ${status.cls}`}>{status.label}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
