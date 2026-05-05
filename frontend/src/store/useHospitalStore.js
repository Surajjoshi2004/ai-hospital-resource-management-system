import { create } from 'zustand';
import api from '../services/api.js';

const mergeById = (items, item) => {
  const exists = items.some((existing) => existing.id === item.id);
  return exists ? items.map((existing) => (existing.id === item.id ? { ...existing, ...item } : existing)) : [item, ...items];
};

export const useHospitalStore = create((set, get) => ({
  beds: [],
  staff: [],
  equipment: [],
  alerts: [],
  stats: null,
  selectedBed: null,
  theme: localStorage.getItem('theme') || 'light',
  user: JSON.parse(localStorage.getItem('user') || 'null'),
  setSelectedBed: (bed) => set({ selectedBed: bed }),
  login: async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('accessToken', data.accessToken);
    localStorage.setItem('refreshToken', data.refreshToken);
    localStorage.setItem('user', JSON.stringify(data.user));
    set({ user: data.user });
    await get().bootstrap();
  },
  logout: () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    set({ user: null, beds: [], staff: [], equipment: [], alerts: [], stats: null });
  },
  setTheme: async (theme) => {
    localStorage.setItem('theme', theme);
    set({ theme });
    try {
      await api.put('/auth/theme', { theme });
    } catch {
      /* anonymous demo mode keeps local preference */
    }
  },
  bootstrap: async () => {
    const [beds, staff, equipment, alerts, stats] = await Promise.allSettled([
      api.get('/beds'),
      api.get('/staff'),
      api.get('/equipment'),
      api.get('/alerts'),
      api.get('/analytics/dashboard')
    ]);
    set({
      beds: beds.value?.data || [],
      staff: staff.value?.data || [],
      equipment: equipment.value?.data || [],
      alerts: alerts.value?.data || [],
      stats: stats.value?.data || get().stats
    });
  },
  applyEvent: (event, payload) => {
    if (event === 'bed:updated') set({ beds: mergeById(get().beds, payload) });
    if (event === 'patient:admitted') set({ alerts: get().alerts });
    if (event === 'staff:status_changed') set({ staff: mergeById(get().staff, payload) });
    if (event === 'equipment:assigned') set({ equipment: mergeById(get().equipment, payload) });
    if (event === 'alert:new') set({ alerts: mergeById(get().alerts, payload) });
    if (event === 'alert:resolved') set({ alerts: mergeById(get().alerts, payload) });
    if (event === 'dashboard:stats') set({ stats: payload });
  }
}));
