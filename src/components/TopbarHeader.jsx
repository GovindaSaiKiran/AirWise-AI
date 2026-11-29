import { ChevronDown, MapPin, Menu, Sparkles } from 'lucide-react';
import { TopbarMenus } from './TopbarMenus';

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
 * Sticky topbar displaying current route title, city selector, AI drawer trigger, and menus.
 * @param {object} props
 */
export function TopbarHeader({
  pathname,
  sidebarOpen,
  aiDrawerOpen,
  currentLocation,
  familyCount,
  notifications,
  unreadCount,
  notifOpen,
  profileOpen,
  actionsRef,
  onOpenSidebar,
  onOpenCityModal,
  onOpenAiDrawer,
  onToggleNotif,
  onToggleProfile,
  onCloseMenus,
  onMarkAllRead,
}) {
  const headerCopy = ROUTE_HEADERS[pathname] || ROUTE_HEADERS['/'];

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="mobile-menu-btn"
          onClick={onOpenSidebar}
          aria-label="Open navigation menu"
          aria-controls="primary-sidebar"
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
          onClick={onOpenCityModal}
          title="Change location"
          aria-label={`Change location, currently ${currentLocation.city}`}
        >
          <MapPin size={14} color="var(--brand-primary)" aria-hidden="true" />
          <span>{currentLocation.city}</span>
          <ChevronDown size={13} color="var(--text-secondary)" aria-hidden="true" />
        </button>

        <button
          type="button"
          className="ai-toggle-btn"
          onClick={onOpenAiDrawer}
          aria-controls="ai-assistant-panel"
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
          onToggleNotif={onToggleNotif}
          onToggleProfile={onToggleProfile}
          onCloseAll={onCloseMenus}
          onMarkAllRead={onMarkAllRead}
          currentLocation={currentLocation}
          familyCount={familyCount}
        />
      </div>
    </header>
  );
}
