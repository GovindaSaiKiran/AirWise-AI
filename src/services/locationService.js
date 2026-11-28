import { requestJson } from './api';

/**
 * Location Service
 * Provides forward geocoding search and browser Geolocation resolution.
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

export async function reverseGeocodeCoordinates(latitude, longitude) {
  const query = new URLSearchParams({
    lat: String(latitude),
    lon: String(longitude),
  });

  return requestJson(`/api/reverse-geocode?${query.toString()}`);
}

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
