import { Router } from 'express';
import {
  buildDailyTimeline,
  classifyAqi,
  computeBestWindow,
  parseCoordinates,
  pm25ToUsAqi,
} from '../utils/aqi.js';
import { fetchWithTimeout, sanitizeErrorMessage } from '../utils/sanitize.js';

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
      const baseData = await cachedDedupe(cacheKey, 5 * 60_000, async () => {
        const [omAqiRes, omWxRes] = await Promise.all([
          fetchWithTimeout(
            `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&current=us_aqi,pm2_5,pm10,nitrogen_dioxide&hourly=us_aqi,pm2_5&timezone=auto&forecast_days=2`,
            {},
            10000,
            1
          ),
          fetchWithTimeout(
            `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,wind_speed_10m&timezone=auto`,
            {},
            10000,
            1
          ),
        ]);

        if (!omAqiRes.ok || !omWxRes.ok) {
          throw new Error('Failed to fetch live environmental data');
        }

        const omAqi = await omAqiRes.json();
        const omWx = await omWxRes.json();

        const rawPm25 = omAqi?.current?.pm2_5;
        const rawAqi = omAqi?.current?.us_aqi;
        if (typeof rawAqi !== 'number' && typeof rawPm25 !== 'number') {
          throw new Error('Live air quality measurements are unavailable for these coordinates');
        }

        let pm25 = typeof rawPm25 === 'number' ? Math.round(rawPm25) : null;
        let pm10 = typeof omAqi?.current?.pm10 === 'number' ? Math.round(omAqi.current.pm10) : null;
        let aqi = typeof rawAqi === 'number' ? Math.round(rawAqi) : pm25ToUsAqi(rawPm25);
        let temperature =
          typeof omWx?.current?.temperature_2m === 'number'
            ? Math.round(omWx.current.temperature_2m)
            : null;
        let humidity =
          typeof omWx?.current?.relative_humidity_2m === 'number'
            ? Math.round(omWx.current.relative_humidity_2m)
            : null;
        let windSpeed =
          typeof omWx?.current?.wind_speed_10m === 'number'
            ? Math.round(omWx.current.wind_speed_10m)
            : null;
        let providerUsed = 'Open-Meteo Live';

        if (OPENWEATHER_API_KEY) {
          try {
            const [owWxRes, owAqiRes] = await Promise.all([
              fetchWithTimeout(
                `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=metric&appid=${OPENWEATHER_API_KEY}`,
                {},
                5000
              ),
              fetchWithTimeout(
                `https://api.openweathermap.org/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${OPENWEATHER_API_KEY}`,
                {},
                5000
              ),
            ]);
            if (owWxRes.ok && owAqiRes.ok) {
              const owWx = await owWxRes.json();
              const owAqi = await owAqiRes.json();
              const comp = owAqi?.list?.[0]?.components;
              if (comp && typeof comp.pm2_5 === 'number') {
                pm25 = Math.round(comp.pm2_5);
                if (typeof comp.pm10 === 'number') pm10 = Math.round(comp.pm10);
                aqi = pm25ToUsAqi(comp.pm2_5);
              }
              if (owWx?.main) {
                if (typeof owWx.main.temp === 'number') temperature = Math.round(owWx.main.temp);
                if (typeof owWx.main.humidity === 'number') humidity = Math.round(owWx.main.humidity);
                if (typeof owWx.wind?.speed === 'number') windSpeed = Math.round(owWx.wind.speed * 3.6);
              }
              providerUsed = 'OpenWeather + Open-Meteo Forecast';
            }
          } catch (err) {
            console.warn('Secondary weather enrichment unavailable:', sanitizeErrorMessage(err));
          }
        }

        const mainPollutant =
          pm10 !== null && pm25 !== null && pm10 > pm25 * 2.2
            ? 'PM10'
            : pm25 !== null
              ? 'PM2.5'
              : 'US AQI';
        const { status, summary } = classifyAqi(aqi);
        const hourlyTimes = omAqi?.hourly?.time || [];
        const hourlyAqi = omAqi?.hourly?.us_aqi || [];
        const bestWindow = computeBestWindow(hourlyTimes, hourlyAqi);
        const dailyTimeline = buildDailyTimeline(hourlyAqi, bestWindow?.timeRange, windSpeed);

        const dispersionNote =
          temperature !== null && windSpeed !== null
            ? windSpeed <= 8
              ? `${temperature}°C air and light ${windSpeed} km/h wind slow particulate dispersion near ground level.`
              : `${temperature}°C air with ${windSpeed} km/h wind helps disperse surface smoke gradually.`
            : 'Live dispersion conditions monitored from regional surface telemetry.';

        return {
          lat,
          lon,
          aqi,
          status,
          mainPollutant,
          pm25,
          pm10,
          temperature,
          humidity,
          windSpeed,
          statusBadge: 'Live',
          dataSourceNote: `Live environmental feed via ${providerUsed}`,
          updatedText: 'Updated just now',
          summary,
          dispersionNote,
          bestWindow,
          dailyTimeline,
          isLiveData: true,
        };
      });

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

    const offsets = [
      {
        id: 'zone-home',
        name: 'Your neighborhood',
        dLat: 0.015,
        dLon: -0.02,
        dominantFactor: 'Residential side-street dust & morning inversion',
        guidance: 'Keep road-facing windows closed during peak hours; damp-mop floors.',
      },
      {
        id: 'zone-school',
        name: 'School zone',
        dLat: 0.032,
        dLon: 0.025,
        dominantFactor: 'Morning drop-off vehicle idling',
        guidance: 'Prefer carpool or school bus; shift outdoor sports to the midday window.',
      },
      {
        id: 'zone-traffic',
        name: 'Traffic hotspot',
        dLat: -0.018,
        dLon: 0.018,
        dominantFactor: 'Heavy junction congestion & diesel exhaust',
        guidance: 'Avoid open two-wheeler rides here; prefer Metro or enclosed bus.',
      },
      {
        id: 'zone-industrial',
        name: 'Industrial corridor',
        dLat: 0.045,
        dLon: -0.035,
        dominantFactor: 'Freight corridors & industrial emissions',
        guidance: 'Limit non-essential visits; set car cabin air to recirculate when passing.',
      },
    ];

    try {
      const cacheKey = `zones:${lat.toFixed(2)},${lon.toFixed(2)}`;
      const zones = await cachedDedupe(cacheKey, 10 * 60_000, async () => {
        const lats = offsets.map((o) => Math.max(-90, Math.min(90, lat + o.dLat)).toFixed(4)).join(',');
        const lons = offsets.map((o) => Math.max(-180, Math.min(180, lon + o.dLon)).toFixed(4)).join(',');

        const aqiRes = await fetchWithTimeout(
          `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lats}&longitude=${lons}&current=us_aqi,pm2_5`,
          {},
          10000,
          1
        );
        if (!aqiRes.ok) {
          throw new Error('Failed to fetch neighborhood monitoring sectors');
        }
        const aqiData = await aqiRes.json();
        const list = Array.isArray(aqiData) ? aqiData : [aqiData];

        const revNames = await Promise.all(
          offsets.map(async (o) => {
            if (!GEOAPIFY_API_KEY) return null;
            try {
              const r = await fetchWithTimeout(
                `https://api.geoapify.com/v1/geocode/reverse?lat=${(lat + o.dLat).toFixed(
                  5
                )}&lon=${(lon + o.dLon).toFixed(5)}&apiKey=${GEOAPIFY_API_KEY}`,
                {},
                4000
              );
              if (!r.ok) return null;
              const j = await r.json();
              const p = j?.features?.[0]?.properties;
              return p?.suburb || p?.district || p?.street || p?.city || null;
            } catch (_err) {
              return null;
            }
          })
        );

        return offsets
          .map((o, idx) => {
            const reading = list[idx]?.current;
            const zoneAqi =
              typeof reading?.us_aqi === 'number'
                ? Math.round(reading.us_aqi)
                : typeof reading?.pm2_5 === 'number'
                  ? pm25ToUsAqi(reading.pm2_5)
                  : null;
            if (zoneAqi === null) return null;
            const meta = classifyAqi(zoneAqi);
            return {
              id: o.id,
              name: o.name,
              subtitle: revNames[idx] || 'Local monitoring sector',
              aqi: zoneAqi,
              status: meta.status,
              lat: Number((lat + o.dLat).toFixed(5)),
              lon: Number((lon + o.dLon).toFixed(5)),
              dominantFactor: o.dominantFactor,
              guidance: o.guidance,
            };
          })
          .filter(Boolean);
      });

      return res.json({ zones });
    } catch (err) {
      return res.status(500).json({ error: sanitizeErrorMessage(err) });
    }
  });

  return router;
}
