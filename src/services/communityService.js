import { requestJson } from './api';

/**
 * Fetches hyperlocal neighborhood monitoring zones for the specified coordinates.
 * @param {number} latitude - Geographic latitude.
 * @param {number} longitude - Geographic longitude.
 * @param {AbortSignal} [signal] - Optional cancellation signal.
 * @returns {Promise<Array<object>>} Array of neighborhood monitoring sector objects.
 */
export async function getCommunityZones(latitude, longitude, signal) {
  if (latitude == null || longitude == null) {
    throw new Error('Latitude and Longitude are required to fetch community zones.');
  }

  const query = new URLSearchParams({
    lat: String(latitude),
    lon: String(longitude),
  });

  const data = await requestJson(`/api/community-zones?${query.toString()}`, { signal });
  return data.zones || [];
}
