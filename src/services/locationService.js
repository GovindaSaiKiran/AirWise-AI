import { requestJson } from './api';

/**
 * Searches forward geocoding matches for a city, neighborhood, or postal query.
 * @param {string} query - User location query string.
 * @param {AbortSignal} [signal] - Optional cancellation signal.
 * @returns {Promise<Array<{ id: string, city: string, region: string, formatted: string, latitude: number, longitude: number, result_type: string }>>} Matching location results.
 */
export async function searchLocations(query, signal) {
  const trimmed = (query || '').trim();
  if (!trimmed) return [];

  const data = await requestJson(`/api/geocode?q=${encodeURIComponent(trimmed)}`, { signal });
  return (data.results || []).map((r) => ({
    id: r.id || `${r.lat}-${r.lon}`,
    city: r.city,
    region: r.region,
    formatted: r.formatted,
    latitude: r.lat,
    longitude: r.lon,
    result_type: r.result_type,
  }));
}

/**
 * Reverse-geocodes coordinates into a human-readable city and region summary.
 * @param {number} latitude - Geographic latitude.
 * @param {number} longitude - Geographic longitude.
 * @returns {Promise<{ city?: string, region?: string }>} Resolved location metadata.
 */
export async function reverseGeocodeCoordinates(latitude, longitude) {
  const query = new URLSearchParams({
    lat: String(latitude),
    lon: String(longitude),
  });

  return requestJson(`/api/reverse-geocode?${query.toString()}`);
}

/**
 * Requests current GPS coordinates via the browser Geolocation API.
 * @returns {Promise<{ latitude: number, longitude: number }>} Current device coordinates.
 */
export function getBrowserCoordinates() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Browser geolocation is not supported on this device.'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        });
      },
      (err) => {
        reject(new Error(err.message || 'Location permission denied'));
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  });
}
