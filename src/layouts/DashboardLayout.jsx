import { useCallback, useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  CalendarClock,
  ChevronDown,
  Home,
  Leaf,
  Lightbulb,
  MapPin,
  Menu,
  Shield,
  Sparkles,
  Users,
  UserCheck,
  Wind,
  X,
} from 'lucide-react';
import { useAirWiseStore } from '../hooks/useAirWiseStore';
import { AiAssistantPanel } from '../components/AiAssistantPanel';
import { LocationModal } from '../components/LocationModal';
import { getBrowserCoordinates, reverseGeocodeCoordinates, searchLocations } from '../services/locationService';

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

export function DashboardLayout() {
  const {
    currentLocation,
    notifications,
    markAllNotificationsRead,
    familyMembers,
    selectLocation,
  } = useAirWiseStore();
  const location = useLocation();
  const navigate = useNavigate();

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

    // 1. Immediately abort previous in-flight search request to prevent race conditions
    if (searchAbortRef.current) {
      searchAbortRef.current.abort();
    }
    const abortController = new AbortController();
    searchAbortRef.current = abortController;

    // 2. Clear previous results immediately so stale data is never shown
    const currentSearchId = ++latestSearchIdRef.current;
    setCityResults([]);
    setSearchError('');
    setSearchingCity(true);

    try {
      const results = await searchLocations(query, abortController.signal);

      // Only apply if this request is still the latest one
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
      } catch {
        // Fall back to coordinate representation if reverse geocoding is unavailable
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

      {/* Left Navigation Sidebar */}
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`} aria-label="Sidebar">
        <div>
          <div className="brand-block" style={{ justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
              <div className="brand-mark" aria-hidden="true">
                <Wind size={19} />
              </div>
              <div>
                <div className="brand-name">AIRWISE</div>
                <div className="brand-tag">Pollution Copilot</div>
              </div>
            </div>
            <button
              type="button"
              className="assistant-close-btn"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close navigation menu"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>

          <nav className="nav-list" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                >
                  <Icon size={18} aria-hidden="true" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="sidebar-footer">
          <div className="sidebar-guidance-pill">
            <Sparkles size={15} color="#0F766E" aria-hidden="true" />
            <span>AI-powered pollution guidance</span>
          </div>

          <div className="sidebar-profile-card">
            <div className="avatar-circle" aria-hidden="true">
              H
            </div>
            <div className="profile-meta">
              <div className="profile-meta-name">My Household</div>
              <div className="profile-meta-sub">
                {familyMembers.length > 0
                  ? `${familyMembers.length} member${familyMembers.length > 1 ? 's' : ''}`
                  : 'No profiles yet'}
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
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

            <div className="dropdown-anchor">
              <button
                type="button"
                className="icon-btn"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setProfileOpen(false);
                }}
                aria-label={`Notifications (${unreadCount} unread)`}
                aria-expanded={notifOpen}
              >
                <Bell size={17} aria-hidden="true" />
                {unreadCount > 0 && <span className="notif-dot" aria-hidden="true" />}
              </button>

              {notifOpen && (
                <div className="dropdown-panel" role="region" aria-label="Alerts and updates">
                  <div className="dropdown-header">
                    <span>Alerts & Updates ({unreadCount} new)</span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        className="text-link-btn"
                        onClick={markAllNotificationsRead}
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="dropdown-list">
                    {notifications.length === 0 ? (
                      <div style={{ padding: '16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
                        No new notifications.
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <div key={n.id} className={`notif-item ${n.unread ? 'unread' : ''}`}>
                          <div className="notif-title">{n.title}</div>
                          <div className="notif-body">{n.message}</div>
                          <div className="notif-time">{n.time}</div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="dropdown-anchor">
              <button
                type="button"
                className="profile-btn"
                onClick={() => {
                  setProfileOpen((o) => !o);
                  setNotifOpen(false);
                }}
                aria-label="Household profile menu"
                aria-expanded={profileOpen}
              >
                <span className="avatar-circle" style={{ width: 30, height: 30, fontSize: 12 }} aria-hidden="true">
                  H
                </span>
                <ChevronDown size={14} color="#56635D" aria-hidden="true" />
              </button>

              {profileOpen && (
                <div className="dropdown-panel profile-menu" role="menu" aria-label="Household menu">
                  <div className="dropdown-header" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 2 }}>
                    <span>My Household</span>
                    <span style={{ fontSize: 11.5, fontWeight: 500, color: 'var(--text-muted)' }}>
                      {currentLocation.city} {currentLocation.region ? `· ${currentLocation.region}` : ''}
                    </span>
                  </div>
                  <button
                    type="button"
                    role="menuitem"
                    className="menu-link"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('/family');
                    }}
                  >
                    <Users size={15} aria-hidden="true" />
                    <span>Manage family ({familyMembers.length})</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className="menu-link"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('/impact');
                    }}
                  >
                    <Leaf size={15} aria-hidden="true" />
                    <span>View household impact</span>
                  </button>
                  <div
                    style={{
                      padding: '9px 14px',
                      borderTop: '1px solid var(--border-subtle)',
                      fontSize: 11.5,
                      color: 'var(--text-muted)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    <Shield size={13} aria-hidden="true" />
                    <span>Live Environmental Service</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <Outlet />
      </main>

      {/* Right AI Assistant Panel */}
      <AiAssistantPanel isOpen={aiDrawerOpen} onClose={() => setAiDrawerOpen(false)} />

      {/* Mobile Bottom Nav */}
      <nav className="mobile-bottom-nav" aria-label="Mobile quick navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `mobile-bottom-link ${isActive ? 'active' : ''}`}
            >
              <Icon size={17} aria-hidden="true" />
              <span>{item.mobileLabel}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Location Switcher Modal */}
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
