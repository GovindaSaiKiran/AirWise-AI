import { Router } from 'express';
import { parseCoordinates } from '../utils/aqi.js';
import { fetchWithTimeout, sanitizeErrorMessage } from '../utils/sanitize.js';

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
      const cacheKey = `geocode:${q.toLowerCase()}`;
      const results = await cachedDedupe(cacheKey, 30 * 60_000, async () => {
        const cityUrl = `https://api.geoapify.com/v1/geocode/search?text=${encodeURIComponent(
          q
        )}&type=city&limit=8&apiKey=${GEOAPIFY_API_KEY}`;

        let resp = await fetchWithTimeout(cityUrl, {}, 10000, 1);
        let data = resp.ok ? await resp.json() : null;
        let features = data?.features || [];

        if (features.length === 0) {
          const fallbackUrl = `https://api.geoapify.com/v1/geocode/search?text=${encodeURIComponent(
            q
          )}&limit=8&apiKey=${GEOAPIFY_API_KEY}`;
          resp = await fetchWithTimeout(fallbackUrl, {}, 10000, 1);
          if (resp.ok) {
            data = await resp.json();
            const all = data?.features || [];
            const nonAmenities = all.filter((f) => f.properties?.result_type !== 'amenity');
            features = nonAmenities.length > 0 ? nonAmenities : all;
          }
        }

        const seen = new Set();
        return features
          .filter(
            (f) =>
              f.properties &&
              typeof f.properties.lat === 'number' &&
              typeof f.properties.lon === 'number'
          )
          .map((f) => {
            const p = f.properties;
            const cityName = p.city || p.town || p.municipality || p.county || p.state || p.name || q;
            const regionParts = [p.suburb || p.district, p.state, p.country].filter(Boolean);

            return {
              id: p.place_id || `${p.lat}-${p.lon}`,
              city: cityName,
              region: regionParts.slice(0, 2).join(', ') || p.formatted,
              formatted: p.formatted,
              lat: Number(p.lat),
              lon: Number(p.lon),
              result_type: p.result_type || 'location',
            };
          })
          .filter((item) => {
            if (seen.has(item.id)) return false;
            seen.add(item.id);
            return true;
          });
      });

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
      const payload = await cachedDedupe(cacheKey, 30 * 60_000, async () => {
        const url = `https://api.geoapify.com/v1/geocode/reverse?lat=${coords.lat}&lon=${coords.lon}&apiKey=${GEOAPIFY_API_KEY}`;
        const resp = await fetchWithTimeout(url);
        if (!resp.ok) {
          const error = new Error('Reverse geocode failed');
          error.statusCode = resp.status;
          throw error;
        }
        const data = await resp.json();
        const p = data.features?.[0]?.properties;
        if (!p) {
          return {
            city: 'Detected Location',
            region: `${coords.lat.toFixed(3)}, ${coords.lon.toFixed(3)}`,
            formatted: `${coords.lat.toFixed(4)}, ${coords.lon.toFixed(4)}`,
            lat: coords.lat,
            lon: coords.lon,
          };
        }

        const cityName = p.city || p.town || p.municipality || p.county || p.state || 'Detected Location';
        const region = [p.suburb || p.district, p.state, p.country].filter(Boolean).slice(0, 2).join(', ');

        return {
          city: cityName,
          region: region || p.formatted,
          formatted: p.formatted,
          lat: coords.lat,
          lon: coords.lon,
        };
      });

      return res.json(payload);
    } catch (err) {
      return res.status(err.statusCode || 500).json({ error: sanitizeErrorMessage(err) });
    }
  });

  router.get('/map-tiles/:z/:x/:y.png', async (req, res) => {
    const { z: rawZ, x: rawX, y: rawY } = req.params;
    if (!/^\d+$/.test(rawZ) || !/^\d+$/.test(rawX) || !/^\d+$/.test(rawY)) {
      return res.status(400).send('Invalid tile coordinates');
    }
    const z = Number(rawZ);
    const x = Number(rawX);
    const y = Number(rawY);
    const maxCoord = 2 ** z;
    if (z < 0 || z > 20 || x < 0 || x >= maxCoord || y < 0 || y >= maxCoord) {
      return res.status(400).send('Tile coordinates out of range');
    }

    const { GEOAPIFY_API_KEY } = getKeys();
    if (!GEOAPIFY_API_KEY) {
      return res.status(500).send('Map tile service is not configured');
    }

    try {
      const tileUrl = `https://maps.geoapify.com/v1/tile/osm-bright/${z}/${x}/${y}.png?apiKey=${GEOAPIFY_API_KEY}`;
      const tileResp = await fetchWithTimeout(tileUrl, {}, 8000);
      if (!tileResp.ok) {
        return res.status(tileResp.status).send('Tile upstream error');
      }
      const contentType = tileResp.headers.get('content-type') || 'image/png';
      const buffer = Buffer.from(await tileResp.arrayBuffer());
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      return res.send(buffer);
    } catch (err) {
      return res.status(500).send(sanitizeErrorMessage(err));
    }
  });

  return router;
}
