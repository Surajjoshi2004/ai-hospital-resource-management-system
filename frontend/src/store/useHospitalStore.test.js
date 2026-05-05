import { describe, expect, it } from 'vitest';
import { useHospitalStore } from './useHospitalStore.js';

describe('hospital store socket events', () => {
  it('merges bed updates by id', () => {
    useHospitalStore.setState({ beds: [{ id: 'b1', status: 'available' }] });
    useHospitalStore.getState().applyEvent('bed:updated', { id: 'b1', status: 'occupied' });
    expect(useHospitalStore.getState().beds[0].status).toBe('occupied');
  });
});
