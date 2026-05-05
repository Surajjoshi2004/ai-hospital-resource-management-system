import { useMemo } from 'react';
import { useHospitalStore } from '../store/useHospitalStore.js';

export function useAlerts() {
  const alerts = useHospitalStore((state) => state.alerts);
  return useMemo(() => ({
    critical: alerts.filter((alert) => alert.severity === 'critical' && !alert.resolved_at),
    active: alerts.filter((alert) => !alert.resolved_at),
    all: alerts
  }), [alerts]);
}
