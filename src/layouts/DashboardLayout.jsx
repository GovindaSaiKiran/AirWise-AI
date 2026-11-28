import { useCallback, useEffect, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import {
  CalendarClock,
  ChevronDown,
  Home,
  Leaf,
  Lightbulb,
  MapPin,
  Menu,
  Sparkles,
  Users,
  UserCheck,
} from 'lucide-react';
import { useAirWiseStore } from '../hooks/useAirWiseStore';
import { AiAssistantPanel } from '../components/AiAssistantPanel';
import { AppSidebar } from '../components/AppSidebar';
import { LocationModal } from '../components/LocationModal';
import { TopbarMenus } from '../components/TopbarMenus';
import {
  getBrowserCoordinates,
  reverseGeocodeCoordinates,
  searchLocations,
} from '../services/locationService';

const NAV_ITEMS = [
  { to: '/', label: 'Home', mobileLabel: 'Home', icon: Home, end: true },
  { to: '/family', label: 'Family', mobileLabel: 'Family', icon: Users },
  { to: '/daily-plan', label: 'Daily Plan', mobileLabel: 'Plan', icon: CalendarClock },
  { to: '/indoor-hacks', label: 'Indoor Hacks', mobileLabel: 'Hacks', icon: Lightbulb },
  { to: '/impact', label: 'Impact', mobileLabel: 'Impact', icon: Leaf },
  { to: '/community', label: 'Community', mobileLabel: 'Local', icon: UserCheck },
];

const ROUTE_HEADERS = {
  '/': {
    title: 'Your Family’s Pollution Copilot',
    subtitle: 'AI-powered guidance for healthier, low-emission living on high-pollution days.',
  },
  '/family': {
    title: 'Family Profiles',
    subtitle: 'Manage each member’s commute, routine, and sensitivity for tailored daily guidance.',
  },
  '/daily-plan': {
    title: 'Daily Pollution Plan',
    subtitle: 'Hour-by-hour timing guidance based on today’s live air-quality forecast.',
  },
  '/indoor-hacks': {
    title: 'Indoor Air Quality Hacks',
    subtitle: 'Practical, low-cost habits to keep indoor rooms calmer during pollution peaks.',
  },
  '/impact': {
    title: 'Household Impact',
    subtitle: 'See how daily travel, energy, and indoor swaps lower emissions and personal exposure.',
  },
  '/community': {
    title: 'Community Air Watch',
    subtitle: 'Hyperlocal monitoring points and community observations.',
  },
};

/**
 * Main three-column responsive application shell with sidebar, live topbar, and AI drawer.
 */
export function DashboardLayout() {
  const {
    currentLocation,
    notifications,
    markAllNotificationsRead,
    familyMembers,
    selectLocation,
  } = useAirWiseStore();
  const location = useLocation();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [aiDrawerOpen, setAiDrawerOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [cityModalOpen, setCityModalOpen] = useState(false);

  const [cityQuery, setCityQuery] = useState('');
  const [cityResults, setCityResults] = useState([]);
  const [searchingCity, setSearchingCity] = useState(false);
  const [geolocating, setGeolocating] = useState(false);
  const [searchError, setSearchError] = useState('');

  const actionsRef = useRef(null);
  const searchAbortRef = useRef(null);
  const latestSearchIdRef = useRef(0);

  const unreadCount = notifications.filter((n) => n.unread).length;
  const headerCopy = ROUTE_HEADERS[location.pathname] || ROUTE_HEADERS['/'];

  useEffect(() => {
    const handleOutside = (e) => {
      if (actionsRef.current && !actionsRef.current.contains(e.target)) {
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        setNotifOpen(false);
        setProfileOpen(false);
        setSidebarOpen(false);
        setAiDrawerOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const runLocationSearch = useCallback(async (rawQuery) => {
    const query = rawQuery.trim();
    if (!query) return;

    if (searchAbortRef.current) {
      searchAbortRef.current.abort();
    }
    const abortController = new AbortController();
    searchAbortRef.current = abortController;

    const currentSearchId = ++latestSearchIdRef.current;
    setCityResults([]);
    setSearchError('');
    setSearchingCity(true);

    try {
      const results = await searchLocations(query, abortController.signal);
      if (currentSearchId === latestSearchIdRef.current) {
        setCityResults(results);
        if (results.length === 0) {
          setSearchError(`No locations found matching "${query}". Please check spelling.`);
        }
      }
    } catch (err) {
      if (err.name === 'AbortError') return;
      if (currentSearchId === latestSearchIdRef.current) {
        setSearchError(err.message || 'Unable to find this location. Please try another search.');
        setCityResults([]);
      }
    } finally {
      if (currentSearchId === latestSearchIdRef.current) {
        setSearchingCity(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!cityModalOpen) return undefined;
    const trimmed = cityQuery.trim();
    if (trimmed.length < 3) return undefined;

    const timer = setTimeout(() => {
      runLocationSearch(trimmed);
    }, 320);

    return () => clearTimeout(timer);
  }, [cityQuery, cityModalOpen, runLocationSearch]);

  const handleCitySearch = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    await runLocationSearch(cityQuery);
  };

  const handleBrowserLocation = async () => {
    setGeolocating(true);
    setSearchError('');
    try {
      const coords = await getBrowserCoordinates();
      let locationName = 'Current Location';
      let regionName = 'Detected via GPS';

      try {
        const rev = await reverseGeocodeCoordinates(coords.latitude, coords.longitude);
        if (rev?.city) {
          locationName = rev.city;
          regionName = rev.region || regionName;
        }
      } catch (revErr) {
        console.warn('Reverse geocode fallback to raw coordinates:', revErr?.message || revErr);
      }

      selectLocation({
        city: locationName,
        region: regionName,
        latitude: coords.latitude,
        longitude: coords.longitude,
      });
      setCityModalOpen(false);
      setCityResults([]);
      setCityQuery('');
    } catch (err) {
      setSearchError(err.message || 'Unable to retrieve your current location.');
    } finally {
      setGeolocating(false);
    }
  };

  const handlePickLocation = (loc) => {
    selectLocation(loc);
    setCityModalOpen(false);
    setCityResults([]);
    setCityQuery('');
  };

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {(sidebarOpen || aiDrawerOpen) && (
        <div
          className="drawer-scrim visible"
          aria-hidden="true"
          onClick={() => {
            setSidebarOpen(false);
            setAiDrawerOpen(false);
          }}
        />
      )}

      <AppSidebar
        navItems={NAV_ITEMS}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        familyCount={familyMembers.length}
      />

      <main id="main-content" className="main-column" tabIndex={-1}>
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={sidebarOpen}
            >
              <Menu size={18} aria-hidden="true" />
            </button>
            <div>
              <h1 className="page-title">{headerCopy.title}</h1>
              <p className="page-subtitle">{headerCopy.subtitle}</p>
            </div>
          </div>

          <div className="topbar-actions" ref={actionsRef}>
            <button
              type="button"
              className="location-pill"
              onClick={() => setCityModalOpen(true)}
              title="Change location"
              aria-label={`Change location, currently ${currentLocation.city}`}
            >
              <MapPin size={14} color="#0F766E" aria-hidden="true" />
              <span>{currentLocation.city}</span>
              <ChevronDown size={13} color="#56635D" aria-hidden="true" />
            </button>

            <button
              type="button"
              className="ai-toggle-btn"
              onClick={() => setAiDrawerOpen(true)}
              aria-expanded={aiDrawerOpen}
              aria-label="Open AirWise AI assistant"
            >
              <Sparkles size={14} aria-hidden="true" />
              <span>Ask AI</span>
            </button>

            <TopbarMenus
              notifications={notifications}
              unreadCount={unreadCount}
              notifOpen={notifOpen}
              profileOpen={profileOpen}
              onToggleNotif={() => {
                setNotifOpen((o) => !o);
                setProfileOpen(false);
              }}
              onToggleProfile={() => {
                setProfileOpen((o) => !o);
                setNotifOpen(false);
              }}
              onCloseAll={() => {
                setProfileOpen(false);
                setNotifOpen(false);
              }}
              onMarkAllRead={markAllNotificationsRead}
              currentLocation={currentLocation}
              familyCount={familyMembers.length}
            />
          </div>
        </header>

        <Outlet />
      </main>

      <AiAssistantPanel isOpen={aiDrawerOpen} onClose={() => setAiDrawerOpen(false)} />

      <LocationModal
        isOpen={cityModalOpen}
        onClose={() => setCityModalOpen(false)}
        cityQuery={cityQuery}
        onCityQueryChange={setCityQuery}
        onSearchSubmit={handleCitySearch}
        onUseBrowserLocation={handleBrowserLocation}
        onPickLocation={handlePickLocation}
        searchingCity={searchingCity}
        geolocating={geolocating}
        searchError={searchError}
        cityResults={cityResults}
      />
    </div>
  );
}
