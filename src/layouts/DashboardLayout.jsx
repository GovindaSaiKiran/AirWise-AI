import { useCallback, useEffect, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { CalendarClock, Home, Leaf, Lightbulb, Users, UserCheck } from 'lucide-react';
import { useAirWiseStore } from '../hooks/useAirWiseStore';
import { useLocationSearch } from '../hooks/useLocationSearch';
import { AiAssistantPanel } from '../components/AiAssistantPanel';
import { AppSidebar } from '../components/AppSidebar';
import { LocationModal } from '../components/LocationModal';
import { TopbarHeader } from '../components/TopbarHeader';

const NAV_ITEMS = [
  { to: '/', label: 'Home', mobileLabel: 'Home', icon: Home, end: true },
  { to: '/family', label: 'Family', mobileLabel: 'Family', icon: Users },
  { to: '/daily-plan', label: 'Daily Plan', mobileLabel: 'Plan', icon: CalendarClock },
  { to: '/indoor-hacks', label: 'Indoor Hacks', mobileLabel: 'Hacks', icon: Lightbulb },
  { to: '/impact', label: 'Impact', mobileLabel: 'Impact', icon: Leaf },
  { to: '/community', label: 'Community', mobileLabel: 'Local', icon: UserCheck },
];

function useDismissListeners(actionsRef, dismissAll) {
  useEffect(() => {
    const handleOutside = (e) => {
      if (actionsRef.current && !actionsRef.current.contains(e.target)) {
        dismissAll({ includeDrawers: false });
      }
    };
    const handleEscape = (e) => {
      if (e.key === 'Escape') dismissAll({ includeDrawers: true });
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [actionsRef, dismissAll]);
}

/**
 * Main three-column responsive application shell with sidebar, live topbar, and AI drawer.
 */
export function DashboardLayout() {
  const { currentLocation, notifications, markAllNotificationsRead, familyMembers, selectLocation } =
    useAirWiseStore();
  const { pathname } = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [aiDrawerOpen, setAiDrawerOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [cityModalOpen, setCityModalOpen] = useState(false);
  const actionsRef = useRef(null);

  const locationSearch = useLocationSearch({
    isOpen: cityModalOpen,
    selectLocation,
    onClose: () => setCityModalOpen(false),
  });

  const dismissAll = useCallback(({ includeDrawers }) => {
    setNotifOpen(false);
    setProfileOpen(false);
    if (includeDrawers) {
      setSidebarOpen(false);
      setAiDrawerOpen(false);
    }
  }, []);

  useDismissListeners(actionsRef, dismissAll);

  const closeAll = () => {
    setSidebarOpen(false);
    setAiDrawerOpen(false);
  };

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {(sidebarOpen || aiDrawerOpen) && (
        <div className="drawer-scrim visible" aria-hidden="true" onClick={closeAll} />
      )}

      <AppSidebar navItems={NAV_ITEMS} isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} familyCount={familyMembers.length} />

      <main id="main-content" className="main-column" tabIndex={-1}>
        <TopbarHeader
          pathname={pathname}
          sidebarOpen={sidebarOpen}
          aiDrawerOpen={aiDrawerOpen}
          currentLocation={currentLocation}
          familyCount={familyMembers.length}
          notifications={notifications}
          unreadCount={notifications.filter((n) => n.unread).length}
          notifOpen={notifOpen}
          profileOpen={profileOpen}
          actionsRef={actionsRef}
          onOpenSidebar={() => setSidebarOpen(true)}
          onOpenCityModal={() => setCityModalOpen(true)}
          onOpenAiDrawer={() => setAiDrawerOpen(true)}
          onToggleNotif={() => {
            setNotifOpen((o) => !o);
            setProfileOpen(false);
          }}
          onToggleProfile={() => {
            setProfileOpen((o) => !o);
            setNotifOpen(false);
          }}
          onCloseMenus={() => {
            setProfileOpen(false);
            setNotifOpen(false);
          }}
          onMarkAllRead={markAllNotificationsRead}
        />

        <Outlet />
      </main>

      <AiAssistantPanel isOpen={aiDrawerOpen} onClose={() => setAiDrawerOpen(false)} />

      <LocationModal
        isOpen={cityModalOpen}
        onClose={() => setCityModalOpen(false)}
        cityQuery={locationSearch.cityQuery}
        onCityQueryChange={locationSearch.setCityQuery}
        onSearchSubmit={locationSearch.handleCitySearch}
        onUseBrowserLocation={locationSearch.handleBrowserLocation}
        onPickLocation={locationSearch.handlePickLocation}
        searchingCity={locationSearch.searchingCity}
        geolocating={locationSearch.geolocating}
        searchError={locationSearch.searchError}
        cityResults={locationSearch.cityResults}
      />
    </div>
  );
}
