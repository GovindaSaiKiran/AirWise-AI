import { useContext } from 'react';
import { AirWiseContext } from './airWiseContext';

/**
 * Accesses the shared AirWise environmental and household context.
 * @returns {object}
 */
export function useAirWiseStore() {
  const ctx = useContext(AirWiseContext);
  if (!ctx) {
    throw new Error('useAirWiseStore must be used inside AirWiseProvider');
  }
  return ctx;
}
