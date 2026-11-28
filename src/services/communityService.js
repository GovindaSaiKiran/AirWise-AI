import { requestJson } from './api';

/**
 * Community Zones Service
 * Fetches real monitoring sectors for the active coordinates.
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
