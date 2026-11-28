import { Router } from 'express';
import { parseCoordinates } from '../utils/aqi.js';
import { fetchWithTimeout, sanitizeErrorMessage } from '../utils/sanitize.js';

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

async function fetchGeocodeMatches(q, apiKey) {
  const cityUrl = `https://api.geoapify.com/v1/geocode/search?text=${encodeURIComponent(q)}&type=city&limit=8&apiKey=${apiKey}`;
  const resp = await fetchWithTimeout(cityUrl, {}, 10000, 1);
  const data = resp.ok ? await resp.json() : null;
  let features = data?.features || [];

  if (features.length === 0) {
    const fallbackUrl = `https://api.geoapify.com/v1/geocode/search?text=${encodeURIComponent(q)}&limit=8&apiKey=${apiKey}`;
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
    .map((f) => formatGeoapifyFeature(f, q));
  return deduplicateLocations(mapped);
}

async function fetchReverseLocation(coords, apiKey) {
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

function parseTileCoordinates({ z: rawZ, x: rawX, y: rawY }) {
  if (!/^\d+$/.test(rawZ) || !/^\d+$/.test(rawX) || !/^\d+$/.test(rawY)) {
    return { error: 'Invalid tile coordinates' };
  }
  const [z, x, y] = [Number(rawZ), Number(rawX), Number(rawY)];
  const maxCoord = 2 ** z;
  if (z < 0 || z > 20 || x < 0 || x >= maxCoord || y < 0 || y >= maxCoord) {
    return { error: 'Tile coordinates out of range' };
  }
  return { z, x, y };
}

/**
 * Creates Express router for location geocoding, reverse geocoding, and map tiles.
 */
export function createLocationRouter({ cachedDedupe, getKeys }) {
  const router = Router();

  router.get('/geocode', async (req, res) => {
    const q = String(req.query.q || '').trim();
    if (!q || q.length > 120) {
      return res.status(400).json({ error: 'Valid search query q (1-120 chars) is required' });
    }
    const { GEOAPIFY_API_KEY } = getKeys();
    if (!GEOAPIFY_API_KEY) {
      return res.status(500).json({ error: 'Geocoding service is not configured' });
    }

    try {
      const results = await cachedDedupe(`geocode:${q.toLowerCase()}`, 30 * 60_000, () =>
        fetchGeocodeMatches(q, GEOAPIFY_API_KEY)
      );
      return res.json({ results });
    } catch (err) {
      return res.status(500).json({ error: sanitizeErrorMessage(err) });
    }
  });

  router.get('/reverse-geocode', async (req, res) => {
    const coords = parseCoordinates(req.query.lat, req.query.lon);
    if (!coords) {
      return res.status(400).json({ error: 'Valid lat and lon are required' });
    }
    const { GEOAPIFY_API_KEY } = getKeys();
    if (!GEOAPIFY_API_KEY) {
      return res.status(500).json({ error: 'Geocoding service is not configured' });
    }

    try {
      const cacheKey = `rev:${coords.lat.toFixed(3)},${coords.lon.toFixed(3)}`;
      const payload = await cachedDedupe(cacheKey, 30 * 60_000, () =>
        fetchReverseLocation(coords, GEOAPIFY_API_KEY)
      );
      return res.json(payload);
    } catch (err) {
      return res.status(err.statusCode || 500).json({ error: sanitizeErrorMessage(err) });
    }
  });

  router.get('/map-tiles/:z/:x/:y.png', async (req, res) => {
    const parsed = parseTileCoordinates(req.params);
    if (parsed.error) return res.status(400).send(parsed.error);

    const { GEOAPIFY_API_KEY } = getKeys();
    if (!GEOAPIFY_API_KEY) {
      return res.status(500).send('Map tile service is not configured');
    }

    try {
      const tileUrl = `https://maps.geoapify.com/v1/tile/osm-bright/${parsed.z}/${parsed.x}/${parsed.y}.png?apiKey=${GEOAPIFY_API_KEY}`;
      const tileResp = await fetchWithTimeout(tileUrl, {}, 8000);
      if (!tileResp.ok) return res.status(tileResp.status).send('Tile upstream error');

      res.setHeader('Content-Type', tileResp.headers.get('content-type') || 'image/png');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      return res.send(Buffer.from(await tileResp.arrayBuffer()));
    } catch (err) {
      return res.status(500).send(sanitizeErrorMessage(err));
    }
  });

  return router;
}
