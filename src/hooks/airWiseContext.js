import { createContext } from 'react';

/**
 * React context holding the shared AirWise environmental, household, and AI assistant store.
 * @type {import('react').Context<object | null>}
 */
export const AirWiseContext = createContext(null);
