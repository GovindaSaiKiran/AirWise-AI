import { getConditions } from './airQualityService';

/**
 * Weather Service
 * Fetches live temperature, wind speed, and relative humidity via /api/conditions.
 */
export async function getWeather(latitude, longitude, signal) {
  const { weather } = await getConditions(latitude, longitude, signal);
  return weather;
}
