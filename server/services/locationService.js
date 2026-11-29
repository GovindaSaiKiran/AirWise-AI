import { fetchWithTimeout } from '../utils/sanitize.js';

/**
 * Geoapify geocoding, reverse-geocoding, and raster map-tile proxy service.
 * @module server/services/locationService
 */

function firstPresent(candidates, fallback) {
  return candidates.find(Boolean) ?? fallback;
}

function formatGeoapifyFeature(feature, fallbackQuery) {
  const p = feature.properties;
  const city = firstPresent([p.city, p.town, p.municipality, p.county, p.state, p.name], fallbackQuery);
  const region = [p.suburb || p.district, p.state, p.country].filter(Boolean).slice(0, 2).join(', ');
  return {
    id: p.place_id || `${p.lat}-${p.lon}`,
    city,
    region: region || p.formatted,
    formatted: p.formatted,
    lat: Number(p.lat),
    lon: Number(p.lon),
    result_type: p.result_type || 'location',
  };
}

function deduplicateLocations(items) {
  const seen = new Set();
  return items.filter((item) => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
}

/**
 * Searches Geoapify for city-level matches and falls back to general non-amenity locations.
 * @param {string} query - Normalized location search string.
 * @param {string} apiKey - Geoapify API key.
 * @returns {Promise<Array<object>>} Deduplicated array of normalized location results.
 */
export async function fetchGeocodeMatches(query, apiKey) {
  const encoded = encodeURIComponent(query);
  const cityUrl = `https://api.geoapify.com/v1/geocode/search?text=${encoded}&type=city&limit=8&apiKey=${apiKey}`;
  const resp = await fetchWithTimeout(cityUrl, {}, 10000, 1);
  const data = resp.ok ? await resp.json() : null;
  let features = data?.features || [];

  if (features.length === 0) {
    const fallbackUrl = `https://api.geoapify.com/v1/geocode/search?text=${encoded}&limit=8&apiKey=${apiKey}`;
    const fbResp = await fetchWithTimeout(fallbackUrl, {}, 10000, 1);
    if (fbResp.ok) {
      const fbData = await fbResp.json();
      const all = fbData?.features || [];
      const nonAmenities = all.filter((f) => f.properties?.result_type !== 'amenity');
      features = nonAmenities.length > 0 ? nonAmenities : all;
    }
  }

  const mapped = features
    .filter((f) => typeof f.properties?.lat === 'number' && typeof f.properties?.lon === 'number')
    .map((f) => formatGeoapifyFeature(f, query));
  return deduplicateLocations(mapped);
}

/**
 * Resolves coordinates into a human-readable city and region name via Geoapify reverse geocoding.
 * @param {{ lat: number, lon: number }} coords - Validated latitude and longitude.
 * @param {string} apiKey - Geoapify API key.
 * @returns {Promise<{ city: string, region: string, formatted: string, lat: number, lon: number }>} Location summary.
 */
export async function fetchReverseLocation(coords, apiKey) {
  const url = `https://api.geoapify.com/v1/geocode/reverse?lat=${coords.lat}&lon=${coords.lon}&apiKey=${apiKey}`;
  const resp = await fetchWithTimeout(url);
  if (!resp.ok) {
    const error = new Error('Reverse geocode failed');
    error.statusCode = resp.status;
    throw error;
  }
  const p = (await resp.json()).features?.[0]?.properties;
  if (!p) {
    return {
      city: 'Detected Location',
      region: `${coords.lat.toFixed(3)}, ${coords.lon.toFixed(3)}`,
      formatted: `${coords.lat.toFixed(4)}, ${coords.lon.toFixed(4)}`,
      lat: coords.lat,
      lon: coords.lon,
    };
  }
  const city = firstPresent([p.city, p.town, p.municipality, p.county, p.state], 'Detected Location');
  const region = [p.suburb || p.district, p.state, p.country].filter(Boolean).slice(0, 2).join(', ');
  return { city, region: region || p.formatted, formatted: p.formatted, lat: coords.lat, lon: coords.lon };
}

/**
 * Strictly parses and bounds-checks XYZ map tile route parameters.
 * @param {{ z?: unknown, x?: unknown, y?: unknown }} params - Express route parameters.
 * @returns {{ z: number, x: number, y: number } | { error: string }} Validated integer tile indices or error object.
 */
export function parseTileCoordinates({ z: rawZ, x: rawX, y: rawY }) {
  const rawParts = [rawZ, rawX, rawY];
  if (rawParts.some((part) => typeof part !== 'string' || !/^\d+$/.test(part))) {
    return { error: 'Invalid tile coordinates' };
  }
  const [z, x, y] = rawParts.map(Number);
  const maxCoord = 2 ** z;
  const inBounds = z >= 0 && z <= 20 && x >= 0 && x < maxCoord && y >= 0 && y < maxCoord;
  return inBounds ? { z, x, y } : { error: 'Tile coordinates out of range' };
}

/**
 * Proxies a PNG map tile buffer from Geoapify for validated XYZ coordinates.
 * @param {{ z: number, x: number, y: number }} coords - Validated XYZ tile coordinates.
 * @param {string} apiKey - Geoapify API key.
 * @returns {Promise<{ ok: true, buffer: Buffer } | { ok: false, status: number }>} Tile binary result or upstream HTTP status.
 */
export async function fetchMapTile({ z, x, y }, apiKey) {
  const tileUrl = `https://maps.geoapify.com/v1/tile/osm-bright/${z}/${x}/${y}.png?apiKey=${apiKey}`;
  const tileResp = await fetchWithTimeout(tileUrl, {}, 8000);
  if (!tileResp.ok) {
    return { ok: false, status: tileResp.status };
  }
  return { ok: true, buffer: Buffer.from(await tileResp.arrayBuffer()) };
}
