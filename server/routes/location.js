import { Router } from 'express';
import {
  fetchGeocodeMatches,
  fetchMapTile,
  fetchReverseLocation,
  parseTileCoordinates,
} from '../services/locationService.js';
import { parseCoordinates } from '../utils/aqi.js';
import { sanitizeErrorMessage } from '../utils/sanitize.js';

/**
 * Express router for forward geocoding, reverse geocoding, and raster map-tile proxying.
 * @module server/routes/location
 */

/**
 * Creates Express router for location geocoding, reverse geocoding, and map tiles.
 * @param {{
 *   cachedDedupe: (key: string, ttlMs: number, loader: () => Promise<unknown>) => Promise<unknown>,
 *   getKeys: () => { GEOAPIFY_API_KEY: string }
 * }} deps
 * @returns {import('express').Router} Configured location Express router.
 */
export function createLocationRouter({ cachedDedupe, getKeys }) {
  const router = Router();

  router.get('/geocode', async (req, res) => {
    const rawQ = req.query.q;
    if (typeof rawQ !== 'string') {
      return res.status(400).json({ error: 'Valid search query q (1-120 chars) is required' });
    }
    const q = rawQ.trim().replace(/\s+/g, ' ');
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
      console.error('Geocode error:', sanitizeErrorMessage(err));
      return res.status(500).json({ error: 'Unable to search locations right now' });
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
      console.error('Reverse geocode error:', sanitizeErrorMessage(err));
      const status = err?.statusCode >= 400 && err.statusCode < 500 ? err.statusCode : 500;
      const message =
        status < 500 ? 'Location could not be resolved' : 'Unable to resolve location right now';
      return res.status(status).json({ error: message });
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
      const tile = await fetchMapTile(parsed, GEOAPIFY_API_KEY);
      if (!tile.ok) return res.status(tile.status).send('Tile upstream error');

      res.setHeader('Content-Type', 'image/png');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      return res.send(tile.buffer);
    } catch (err) {
      console.error('Map tile proxy error:', sanitizeErrorMessage(err));
      return res.status(500).send('Unable to load map tile');
    }
  });

  return router;
}
