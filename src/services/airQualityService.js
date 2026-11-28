import { requestJson } from './api';

/**
 * Consolidated Conditions Service
 * Fetches real-time AQI, component pollutants, and weather in a single network request.
 */
export async function getConditions(latitude, longitude, signal) {
  if (latitude == null || longitude == null) {
    throw new Error('Latitude and Longitude are required to fetch conditions.');
  }

  const query = new URLSearchParams({
    lat: String(latitude),
    lon: String(longitude),
  });

  const raw = await requestJson(`/api/conditions?${query.toString()}`, { signal });

  const airQuality = {
    aqi: raw.aqi,
    aqiScale: 'US AQI (Live telemetry)',
    category: raw.status,
    summary: raw.summary,
    mainPollutant: raw.mainPollutant,
    pm25: raw.pm25,
    pm10: raw.pm10,
    timestamp: raw.updatedText || new Date().toISOString(),
    sourceNote: raw.dataSourceNote,
    dispersionNote: raw.dispersionNote,
    bestWindow: raw.bestWindow || null,
    dailyTimeline: raw.dailyTimeline || [],
  };

  const weather = {
    temperature: raw.temperature,
    humidity: raw.humidity,
    windSpeed: raw.windSpeed,
    timestamp: raw.updatedText || new Date().toISOString(),
  };

  return { airQuality, weather };
}

/**
 * Air Quality Service
 * Fetches real-time AQI, component pollutants, and hourly forecasts via /api/conditions.
 */
export async function getAirQuality(latitude, longitude, signal) {
  const { airQuality } = await getConditions(latitude, longitude, signal);
  return airQuality;
}
