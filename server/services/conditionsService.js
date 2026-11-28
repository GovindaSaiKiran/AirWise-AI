import {
  buildDailyTimeline,
  classifyAqi,
  computeBestWindow,
  pm25ToUsAqi,
} from '../utils/aqi.js';
import { fetchWithTimeout, sanitizeErrorMessage } from '../utils/sanitize.js';

function roundOrNull(val) {
  return typeof val === 'number' ? Math.round(val) : null;
}

function firstValid(...values) {
  return values.find((v) => v !== null && v !== undefined);
}

function resolveMainPollutant(pm25, pm10) {
  if (pm10 !== null && pm25 !== null && pm10 > pm25 * 2.2) return 'PM10';
  return pm25 !== null ? 'PM2.5' : 'US AQI';
}

function buildDispersionNote(temperature, windSpeed) {
  if (temperature === null || windSpeed === null) {
    return 'Live dispersion conditions monitored from regional surface telemetry.';
  }
  const suffix =
    windSpeed <= 8
      ? `light ${windSpeed} km/h wind slow particulate dispersion near ground level.`
      : `${windSpeed} km/h wind helps disperse surface smoke gradually.`;
  return `${temperature}°C air with ${suffix}`;
}

function mergeOpenWeatherPayloads(metrics, owWx = {}, owAqi = {}) {
  const comp = owAqi.list?.[0]?.components || {};
  const main = owWx.main || {};
  const windMps = owWx.wind?.speed;
  return {
    ...metrics,
    pm25: firstValid(roundOrNull(comp.pm2_5), metrics.pm25),
    pm10: firstValid(roundOrNull(comp.pm10), metrics.pm10),
    aqi: typeof comp.pm2_5 === 'number' ? pm25ToUsAqi(comp.pm2_5) : metrics.aqi,
    temperature: firstValid(roundOrNull(main.temp), metrics.temperature),
    humidity: firstValid(roundOrNull(main.humidity), metrics.humidity),
    windSpeed: typeof windMps === 'number' ? Math.round(windMps * 3.6) : metrics.windSpeed,
    providerUsed: 'OpenWeather + Open-Meteo Forecast',
  };
}

async function applyOpenWeatherEnrichment(metrics, lat, lon, apiKey) {
  if (!apiKey) return metrics;
  try {
    const [owWxRes, owAqiRes] = await Promise.all([
      fetchWithTimeout(
        `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=metric&appid=${apiKey}`,
        {},
        5000
      ),
      fetchWithTimeout(
        `https://api.openweathermap.org/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${apiKey}`,
        {},
        5000
      ),
    ]);
    if (!owWxRes.ok || !owAqiRes.ok) return metrics;
    const [owWx, owAqi] = await Promise.all([owWxRes.json(), owAqiRes.json()]);
    return mergeOpenWeatherPayloads(metrics, owWx, owAqi);
  } catch (err) {
    console.warn('Secondary weather enrichment unavailable:', sanitizeErrorMessage(err));
    return metrics;
  }
}

function extractOpenMeteoMetrics(omAqi, omWx) {
  const curAqi = omAqi?.current || {};
  const curWx = omWx?.current || {};
  const hasAqi = typeof curAqi.us_aqi === 'number';
  const hasPm25 = typeof curAqi.pm2_5 === 'number';
  if (!hasAqi && !hasPm25) {
    throw new Error('Live air quality measurements are unavailable for these coordinates');
  }
  return {
    pm25: roundOrNull(curAqi.pm2_5),
    pm10: roundOrNull(curAqi.pm10),
    aqi: hasAqi ? Math.round(curAqi.us_aqi) : pm25ToUsAqi(curAqi.pm2_5),
    temperature: roundOrNull(curWx.temperature_2m),
    humidity: roundOrNull(curWx.relative_humidity_2m),
    windSpeed: roundOrNull(curWx.wind_speed_10m),
    providerUsed: 'Open-Meteo Live',
  };
}

/**
 * Fetches live environmental telemetry from Open-Meteo and optional OpenWeather enrichment.
 * @param {number} lat
 * @param {number} lon
 * @param {string} openWeatherKey
 * @returns {Promise<object>}
 */
export async function fetchLiveConditionsData(lat, lon, openWeatherKey) {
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

  const [omAqi, omWx] = await Promise.all([omAqiRes.json(), omWxRes.json()]);
  const baseMetrics = extractOpenMeteoMetrics(omAqi, omWx);
  const metrics = await applyOpenWeatherEnrichment(baseMetrics, lat, lon, openWeatherKey);
  const { status, summary } = classifyAqi(metrics.aqi);
  const hourlyAqi = omAqi?.hourly?.us_aqi || [];
  const bestWindow = computeBestWindow(omAqi?.hourly?.time || [], hourlyAqi);

  return {
    lat,
    lon,
    ...metrics,
    status,
    mainPollutant: resolveMainPollutant(metrics.pm25, metrics.pm10),
    statusBadge: 'Live',
    dataSourceNote: `Live environmental feed via ${metrics.providerUsed}`,
    updatedText: 'Updated just now',
    summary,
    dispersionNote: buildDispersionNote(metrics.temperature, metrics.windSpeed),
    bestWindow,
    dailyTimeline: buildDailyTimeline(hourlyAqi, bestWindow?.timeRange, metrics.windSpeed),
    isLiveData: true,
  };
}

const ZONE_OFFSETS = [
  { id: 'zone-home', name: 'Your Area', subtitle: 'Your Area', dLat: 0.0, dLon: 0.0 },
  { id: 'zone-north', name: 'North Sector', subtitle: 'North Sector', dLat: 0.045, dLon: 0.01 },
  { id: 'zone-east', name: 'East Corridor', subtitle: 'East Corridor', dLat: -0.01, dLon: 0.048 },
  { id: 'zone-south', name: 'South Sector', subtitle: 'South Sector', dLat: -0.045, dLon: -0.015 },
];

async function resolveZoneLabels(lat, lon, geoapifyKey) {
  if (!geoapifyKey) return ZONE_OFFSETS.map(() => null);
  return Promise.all(
    ZONE_OFFSETS.map(async (offset) => {
      try {
        const url = `https://api.geoapify.com/v1/geocode/reverse?lat=${(lat + offset.dLat).toFixed(5)}&lon=${(lon + offset.dLon).toFixed(5)}&apiKey=${geoapifyKey}`;
        const r = await fetchWithTimeout(url, {}, 4000);
        if (!r.ok) return null;
        const p = (await r.json())?.features?.[0]?.properties;
        return firstValid(p?.suburb, p?.district, p?.street, p?.city, null);
      } catch (_err) {
        return null;
      }
    })
  );
}

function buildZoneRecord({ offset, reading, label, lat, lon }) {
  const pm25 = roundOrNull(reading?.pm2_5);
  const rawAqi = roundOrNull(reading?.us_aqi);
  const zoneAqi = rawAqi ?? (pm25 !== null ? pm25ToUsAqi(reading.pm2_5) : 0);
  const { status, summary } = classifyAqi(zoneAqi);
  return {
    id: offset.id,
    name: offset.name,
    subtitle: label || offset.subtitle,
    lat: Number((lat + offset.dLat).toFixed(4)),
    lon: Number((lon + offset.dLon).toFixed(4)),
    aqi: zoneAqi,
    pm25,
    status,
    dominantFactor: pm25 !== null ? `Live PM2.5: ${pm25} ug/m3` : 'Live air quality telemetry',
    guidance: summary,
  };
}

/**
 * Fetches live multi-point neighborhood monitoring zones around given coordinates.
 * @param {number} lat
 * @param {number} lon
 * @param {string} geoapifyKey
 * @returns {Promise<Array<object>>}
 */
export async function fetchCommunityZonesData(lat, lon, geoapifyKey) {
  const lats = ZONE_OFFSETS.map((o) => (lat + o.dLat).toFixed(4)).join(',');
  const lons = ZONE_OFFSETS.map((o) => (lon + o.dLon).toFixed(4)).join(',');
  const aqiResp = await fetchWithTimeout(
    `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lats}&longitude=${lons}&current=us_aqi,pm2_5,pm10`,
    {},
    10000,
    1
  );
  if (!aqiResp.ok) {
    throw new Error('Failed to fetch neighborhood monitoring data');
  }

  const rawJson = await aqiResp.json();
  const list = Array.isArray(rawJson) ? rawJson : [rawJson];
  const labels = await resolveZoneLabels(lat, lon, geoapifyKey);
  return ZONE_OFFSETS.map((offset, idx) =>
    buildZoneRecord({ offset, reading: list[idx]?.current, label: labels[idx], lat, lon })
  );
}
