/**
 * Pure builder for structured environmental and household context passed to AI endpoints.
 * Keeps provider details and ungrounded numbers out of client requests.
 *
 * @param {object} params
 * @param {object} params.currentLocation
 * @param {object|null} params.airQuality
 * @param {object|null} params.weather
 * @param {Array<object>} params.familyMembers
 * @returns {object}
 */
export function buildAirWiseContext({ currentLocation, airQuality, weather, familyMembers }) {
  const ctx = {
    location: {
      name: currentLocation.city,
      region: currentLocation.region || undefined,
      latitude: currentLocation.latitude,
      longitude: currentLocation.longitude,
    },
    currentTime: new Date().toLocaleString(undefined, {
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }),
  };

  if (airQuality) {
    ctx.airQuality = {
      aqi: airQuality.aqi,
      aqiScale: airQuality.aqiScale,
      category: airQuality.category,
      mainPollutant: airQuality.mainPollutant,
      pm25: airQuality.pm25,
      pm10: airQuality.pm10,
      bestWindow: airQuality.bestWindow?.timeRange || undefined,
      timestamp: airQuality.timestamp,
    };
  }

  if (weather) {
    ctx.weather = {
      temperature: weather.temperature,
      humidity: weather.humidity,
      windSpeed: weather.windSpeed,
      timestamp: weather.timestamp,
    };
  }

  if (Array.isArray(familyMembers) && familyMembers.length > 0) {
    ctx.family = familyMembers.map((m) => ({
      name: m.name,
      age: m.age,
      occupation: m.occupation,
      commute: m.commute,
      outdoorActivity: m.outdoorActivity || undefined,
      preferences: m.preferences || undefined,
    }));
  }

  return ctx;
}
