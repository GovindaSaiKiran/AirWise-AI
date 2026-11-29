import { Router } from 'express';
import {
  fetchCommunityZonesData,
  fetchLiveConditionsData,
} from '../services/conditionsService.js';
import { parseCoordinates } from '../utils/aqi.js';
import { sanitizeErrorMessage } from '../utils/sanitize.js';

/**
 * Express router for live environmental conditions and neighborhood monitoring zones.
 * @module server/routes/conditions
 */

const LIVE_CACHE_HEADER = 'public, s-maxage=300, stale-while-revalidate=60';

function sanitizeOptionalQueryText(raw, maxLen) {
  return typeof raw === 'string' ? raw.trim().slice(0, maxLen) : '';
}

/**
 * Creates Express router for live conditions and neighborhood monitoring zones.
 * @param {{
 *   cachedDedupe: (key: string, ttlMs: number, loader: () => Promise<unknown>) => Promise<unknown>,
 *   getKeys: () => { OPENWEATHER_API_KEY: string, GEOAPIFY_API_KEY: string }
 * }} deps
 * @returns {import('express').Router} Configured conditions Express router.
 */
export function createConditionsRouter({ cachedDedupe, getKeys }) {
  const router = Router();

  router.get('/conditions', async (req, res) => {
    const coords = parseCoordinates(req.query.lat, req.query.lon);
    if (!coords) {
      return res.status(400).json({ error: 'Valid lat and lon parameters are required' });
    }

    const { lat, lon } = coords;
    const city = sanitizeOptionalQueryText(req.query.city, 100);
    const region = sanitizeOptionalQueryText(req.query.region, 140);
    const { OPENWEATHER_API_KEY } = getKeys();

    try {
      const cacheKey = `cond:${lat.toFixed(2)},${lon.toFixed(2)}`;
      const baseData = await cachedDedupe(cacheKey, 5 * 60_000, () =>
        fetchLiveConditionsData(lat, lon, OPENWEATHER_API_KEY)
      );
      res.setHeader('Cache-Control', LIVE_CACHE_HEADER);
      return res.json({
        city: city || undefined,
        region: region || undefined,
        ...baseData,
      });
    } catch (err) {
      console.error('Conditions route error:', sanitizeErrorMessage(err));
      return res.status(500).json({
        error: 'Live environmental conditions are temporarily unavailable',
      });
    }
  });

  router.get('/community-zones', async (req, res) => {
    const coords = parseCoordinates(req.query.lat, req.query.lon);
    if (!coords) {
      return res.status(400).json({ error: 'Valid lat and lon parameters are required' });
    }

    const { lat, lon } = coords;
    const { GEOAPIFY_API_KEY } = getKeys();

    try {
      const cacheKey = `zones:${lat.toFixed(2)},${lon.toFixed(2)}`;
      const zones = await cachedDedupe(cacheKey, 5 * 60_000, () =>
        fetchCommunityZonesData(lat, lon, GEOAPIFY_API_KEY)
      );
      res.setHeader('Cache-Control', LIVE_CACHE_HEADER);
      return res.json({ zones });
    } catch (err) {
      console.error('Community zones route error:', sanitizeErrorMessage(err));
      return res.status(500).json({
        error: 'Neighborhood monitoring data is temporarily unavailable',
      });
    }
  });

  return router;
}
