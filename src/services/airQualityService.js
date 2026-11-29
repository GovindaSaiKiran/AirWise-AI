import { requestJson } from './api';

/**
 * Fetches real-time AQI, component pollutants, and weather telemetry in a single request.
 * @param {number} latitude - Geographic latitude.
 * @param {number} longitude - Geographic longitude.
 * @param {AbortSignal} [signal] - Optional cancellation signal.
 * @returns {Promise<{ airQuality: object, weather: object }>} Normalized air quality and weather payloads.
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
 * Fetches real-time air quality metrics and hourly dispersion timeline via /api/conditions.
 * Preserved as a dedicated adapter export for consumers and service tests.
 * @param {number} latitude - Geographic latitude.
 * @param {number} longitude - Geographic longitude.
 * @param {AbortSignal} [signal] - Optional cancellation signal.
 * @returns {Promise<object>} Normalized air quality object.
 */
export async function getAirQuality(latitude, longitude, signal) {
  const { airQuality } = await getConditions(latitude, longitude, signal);
  return airQuality;
}
