import { useContext } from 'react';
import { AirWiseContext } from './airWiseContext';

export function useAirWiseStore() {
  const ctx = useContext(AirWiseContext);
  if (!ctx) {
    throw new Error('useAirWiseStore must be used inside AirWiseProvider');
  }
  return ctx;
}
