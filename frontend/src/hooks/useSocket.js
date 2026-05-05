import { useEffect } from 'react';
import { getSocket } from '../services/socket.js';
import { useHospitalStore } from '../store/useHospitalStore.js';

const events = ['bed:updated', 'patient:admitted', 'patient:discharged', 'staff:status_changed', 'equipment:assigned', 'alert:new', 'alert:resolved', 'dashboard:stats'];

export function useSocket() {
  const applyEvent = useHospitalStore((state) => state.applyEvent);
  useEffect(() => {
    const socket = getSocket();
    events.forEach((event) => socket.on(event, (payload) => applyEvent(event, payload)));
    return () => events.forEach((event) => socket.off(event));
  }, [applyEvent]);
}
