import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  getBrowserCoordinates,
  reverseGeocodeCoordinates,
  searchLocations,
} from '../services/locationService';

async function resolveLocationFromCoords(latitude, longitude) {
  let city = 'Current Location';
  let region = 'Detected via GPS';
  try {
    const rev = await reverseGeocodeCoordinates(latitude, longitude);
    if (rev?.city) {
      city = rev.city;
      region = rev.region || region;
    }
  } catch (revErr) {
    console.warn('Reverse geocode fallback to raw coordinates:', revErr?.message || revErr);
  }
  return { city, region, latitude, longitude };
}

function abortControllerRef(abortRef) {
  if (abortRef.current) {
    abortRef.current.abort();
    abortRef.current = null;
  }
}

/**
 * Manages debounced geocoding search, cancellation on close/unmount, and GPS location resolution.
 * @param {{ isOpen: boolean, selectLocation: (loc: object) => void, onClose: () => void }} options - Location search configuration.
 * @returns {{
 *   cityQuery: string,
 *   setCityQuery: import('react').Dispatch<import('react').SetStateAction<string>>,
 *   cityResults: Array<object>,
 *   searchingCity: boolean,
 *   geolocating: boolean,
 *   searchError: string,
 *   handleCitySearch: (e?: Event) => Promise<void>,
 *   handleBrowserLocation: () => Promise<void>,
 *   handlePickLocation: (loc: object) => void
 * }} Search state and handlers.
 */
export function useLocationSearch({ isOpen, selectLocation, onClose }) {
  const [cityQuery, setCityQuery] = useState('');
  const [cityResults, setCityResults] = useState([]);
  const [searchingCity, setSearchingCity] = useState(false);
  const [geolocating, setGeolocating] = useState(false);
  const [searchError, setSearchError] = useState('');
  const searchAbortRef = useRef(null);
  const latestSearchIdRef = useRef(0);

  const runLocationSearch = useCallback(async (rawQuery) => {
    const query = rawQuery.trim();
    if (!query) return;

    abortControllerRef(searchAbortRef);
    const controller = new AbortController();
    searchAbortRef.current = controller;

    const searchId = ++latestSearchIdRef.current;
    setCityResults([]);
    setSearchError('');
    setSearchingCity(true);

    try {
      const results = await searchLocations(query, controller.signal);
      if (searchId !== latestSearchIdRef.current) return;
      setCityResults(results);
      if (results.length === 0) {
        setSearchError(`No locations found matching "${query}". Please check spelling.`);
      }
    } catch (err) {
      if (err.name === 'AbortError' || searchId !== latestSearchIdRef.current) return;
      setSearchError(err.message || 'Unable to find this location. Please try another search.');
      setCityResults([]);
    } finally {
      if (searchId === latestSearchIdRef.current) setSearchingCity(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen || cityQuery.trim().length < 3) return undefined;
    const timer = setTimeout(() => runLocationSearch(cityQuery.trim()), 320);
    return () => clearTimeout(timer);
  }, [cityQuery, isOpen, runLocationSearch]);

  useEffect(() => {
    let cancelled = false;
    if (!isOpen) {
      abortControllerRef(searchAbortRef);
      Promise.resolve().then(() => {
        if (!cancelled) setSearchingCity(false);
      });
    }
    return () => {
      cancelled = true;
      abortControllerRef(searchAbortRef);
    };
  }, [isOpen]);

  const resetSearchState = useCallback(() => {
    abortControllerRef(searchAbortRef);
    setSearchingCity(false);
    onClose();
    setCityResults([]);
    setCityQuery('');
  }, [onClose]);

  const handleCitySearch = useCallback(async (e) => {
    if (e?.preventDefault) e.preventDefault();
    await runLocationSearch(cityQuery);
  }, [runLocationSearch, cityQuery]);

  const handleBrowserLocation = useCallback(async () => {
    setGeolocating(true);
    setSearchError('');
    try {
      const coords = await getBrowserCoordinates();
      const resolved = await resolveLocationFromCoords(coords.latitude, coords.longitude);
      selectLocation(resolved);
      resetSearchState();
    } catch (err) {
      setSearchError(err.message || 'Unable to retrieve your current location.');
    } finally {
      setGeolocating(false);
    }
  }, [selectLocation, resetSearchState]);

  const handlePickLocation = useCallback((loc) => {
    selectLocation(loc);
    resetSearchState();
  }, [selectLocation, resetSearchState]);

  return useMemo(
    () => ({
      cityQuery, setCityQuery, cityResults, searchingCity, geolocating, searchError,
      handleCitySearch, handleBrowserLocation, handlePickLocation,
    }),
    [cityQuery, cityResults, searchingCity, geolocating, searchError, handleCitySearch, handleBrowserLocation, handlePickLocation]
  );
}
