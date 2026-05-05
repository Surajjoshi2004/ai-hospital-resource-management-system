import React from 'react';
import { render, screen } from '@testing-library/react';
import Dashboard from './Dashboard.jsx';
import { useHospitalStore } from '../store/useHospitalStore.js';

it('renders overview cards from Zustand state', () => {
  useHospitalStore.setState({ stats: { totalBeds: 10, occupancyPct: 70, staffOnDuty: 4, activeAlerts: 2 } });
  render(<Dashboard />);
  expect(screen.getByText('Total beds')).toBeInTheDocument();
  expect(screen.getByText('70%')).toBeInTheDocument();
});
