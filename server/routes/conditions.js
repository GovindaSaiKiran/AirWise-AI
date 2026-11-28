import { Router } from 'express';
import { parseCoordinates } from '../utils/aqi.js';
import { sanitizeErrorMessage } from '../utils/sanitize.js';
import {
  fetchCommunityZonesData,
  fetchLiveConditionsData,
} from '../services/conditionsService.js';

/**
 * Creates Express router for live conditions and neighborhood monitoring zones.
 */
export function createConditionsRouter({ cachedDedupe, getKeys }) {
  const router = Router();

  router.get('/conditions', async (req, res) => {
    const coords = parseCoordinates(req.query.lat, req.query.lon);
    if (!coords) {
      return res.status(400).json({ error: 'Valid lat and lon parameters are required' });
    }

    const { lat, lon } = coords;
    const city = String(req.query.city || '').trim().slice(0, 100);
    const region = String(req.query.region || '').trim().slice(0, 140);
    const { OPENWEATHER_API_KEY } = getKeys();

    try {
      const cacheKey = `cond:${lat.toFixed(2)},${lon.toFixed(2)}`;
      const baseData = await cachedDedupe(cacheKey, 5 * 60_000, () =>
        fetchLiveConditionsData(lat, lon, OPENWEATHER_API_KEY)
      );
      return res.json({
        city: city || undefined,
        region: region || undefined,
        ...baseData,
      });
    } catch (err) {
      return res.status(500).json({ error: sanitizeErrorMessage(err) });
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
      return res.json({ zones });
    } catch (err) {
      return res.status(500).json({ error: sanitizeErrorMessage(err) });
    }
  });

  return router;
}
