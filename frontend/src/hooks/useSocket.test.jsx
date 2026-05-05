import React from 'react';
import { render } from '@testing-library/react';
import { vi, expect, it } from 'vitest';
import { useSocket } from './useSocket.js';
import { useHospitalStore } from '../store/useHospitalStore.js';

const handlers = {};
vi.mock('../services/socket.js', () => ({
  getSocket: () => ({
    on: (event, handler) => { handlers[event] = handler; },
    off: vi.fn()
  })
}));

function Probe() {
  useSocket();
  return null;
}

it('applies socket events to the store', () => {
  render(<Probe />);
  handlers['alert:new']({ id: 'a1', severity: 'warning', message: 'Low stock' });
  expect(useHospitalStore.getState().alerts[0].message).toBe('Low stock');
});
