import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getConditions } from '../services/airQualityService';
import { getCommunityZones } from '../services/communityService';

/**
 * Hook managing live air quality, weather, and neighborhood zone telemetry with AbortController cleanup.
 * @param {{ city: string, region?: string, latitude: number, longitude: number }} currentLocation - Active location coordinates.
 * @returns {{
 *   airQuality: object | null,
 *   weather: object | null,
 *   isLoadingConditions: boolean,
 *   conditionsError: string | null,
 *   communityZones: Array<object>,
 *   isLoadingZones: boolean,
 *   zonesError: string | null,
 *   refreshConditions: () => Promise<void>
 * }} Live environmental feed state and refresh action.
 */
export function useEnvironmentFeed(currentLocation) {
  const [airQuality, setAirQuality] = useState(null);
  const [weather, setWeather] = useState(null);
  const [isLoadingConditions, setIsLoadingConditions] = useState(true);
  const [conditionsError, setConditionsError] = useState(null);
  const [communityZones, setCommunityZones] = useState([]);
  const [isLoadingZones, setIsLoadingZones] = useState(false);
  const [zonesError, setZonesError] = useState(null);
  const envAbortRef = useRef(null);

  const loadConditions = useCallback(async (loc, signal) => {
    try {
      const data = await getConditions(loc.latitude, loc.longitude, signal);
      if (!signal.aborted) {
        setAirQuality(data.airQuality);
        setWeather(data.weather);
      }
    } catch (err) {
      if (err?.name === 'AbortError') return;
      setConditionsError(err.message || 'Unable to load real-time air quality data.');
      setAirQuality(null);
      setWeather(null);
    } finally {
      if (!signal.aborted) setIsLoadingConditions(false);
    }
  }, []);

  const loadZones = useCallback(async (loc, signal) => {
    try {
      const zones = await getCommunityZones(loc.latitude, loc.longitude, signal);
      if (!signal.aborted) setCommunityZones(zones);
    } catch (err) {
      if (err?.name === 'AbortError') return;
      setZonesError(err.message || 'Unable to load neighborhood monitoring zones.');
      setCommunityZones([]);
    } finally {
      if (!signal.aborted) setIsLoadingZones(false);
    }
  }, []);

  const fetchLiveEnvironment = useCallback(
    async (loc) => {
      if (envAbortRef.current) envAbortRef.current.abort();
      const controller = new AbortController();
      envAbortRef.current = controller;
      setIsLoadingConditions(true);
      setConditionsError(null);
      setIsLoadingZones(true);
      setZonesError(null);
      await Promise.all([loadConditions(loc, controller.signal), loadZones(loc, controller.signal)]);
    },
    [loadConditions, loadZones]
  );

  useEffect(() => {
    if (currentLocation?.latitude == null || currentLocation?.longitude == null) return undefined;
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) fetchLiveEnvironment(currentLocation);
    });
    return () => {
      cancelled = true;
      if (envAbortRef.current) envAbortRef.current.abort();
    };
  }, [currentLocation, fetchLiveEnvironment]);

  const refreshConditions = useCallback(
    () => fetchLiveEnvironment(currentLocation),
    [fetchLiveEnvironment, currentLocation]
  );

  return useMemo(
    () => ({
      airQuality, weather, isLoadingConditions, conditionsError,
      communityZones, isLoadingZones, zonesError, refreshConditions,
    }),
    [airQuality, weather, isLoadingConditions, conditionsError, communityZones, isLoadingZones, zonesError, refreshConditions]
  );
}
