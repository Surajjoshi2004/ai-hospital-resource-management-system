import React, { useMemo, useState } from 'react';
import { AlertTriangle, Search } from 'lucide-react';
import { useHospitalStore } from '../store/useHospitalStore.js';

export default function Equipment() {
  const equipment = useHospitalStore((state) => state.equipment);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [lowOnly, setLowOnly] = useState(false);
  const categories = useMemo(() => ['All', ...new Set(equipment.map((item) => item.category).filter(Boolean))], [equipment]);

  const filtered = equipment.filter((item) =>
    item.name.toLowerCase().includes(search.toLowerCase()) &&
    (category === 'All' || item.category === category) &&
    (!lowOnly || item.quantity < item.min_threshold)
  );
  const lowCount = equipment.filter((item) => item.quantity < item.min_threshold).length;

  return (
    <div className="equip-page">
      <div className="filter-bar">
        <div className="filter-bar__left">
          <div className="search-box">
            <Search size={15} />
            <input className="search-input" placeholder="Search equipment" value={search} onChange={(event) => setSearch(event.target.value)} />
          </div>
          <label className="toggle-label">
            <input type="checkbox" checked={lowOnly} onChange={(event) => setLowOnly(event.target.checked)} />
            Low stock only
          </label>
        </div>
        <div className="status-filters">
          {categories.map((itemCategory) => (
            <button key={itemCategory} className={`status-pill ${category === itemCategory ? 'status-pill--active' : ''}`} onClick={() => setCategory(itemCategory)}>
              {itemCategory}
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        <div className="card__header">
          <h2 className="card__title">Equipment Inventory</h2>
          <span className="badge badge--warning">{lowCount} low stock</span>
        </div>
        {filtered.length === 0 ? (
          <p className="empty-state">No equipment matches your filters.</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Equipment</th>
                  <th>Category</th>
                  <th>Ward</th>
                  <th>Quantity</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => {
                  const low = item.quantity < item.min_threshold;
                  return (
                    <tr key={item.id} className={low ? 'row--warning' : ''}>
                      <td>
                        <div className="equip-name-cell">
                          {low && <AlertTriangle size={14} className="low-stock-icon" />}
                          {item.name}
                        </div>
                      </td>
                      <td className="text-muted">{item.category}</td>
                      <td>{item.ward_name || 'Central'}</td>
                      <td>
                        <span className={low ? 'qty qty--low' : 'qty'}>{item.quantity}</span>
                        <span className="text-muted"> / min {item.min_threshold}</span>
                      </td>
                      <td>
                        <span className={`badge ${low ? 'badge--danger' : 'badge--success'}`}>{low ? 'Low Stock' : 'Adequate'}</span>
                      </td>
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
