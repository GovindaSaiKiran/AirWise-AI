import { useNavigate } from 'react-router-dom';
import { Bell, ChevronDown, Leaf, Shield, Users } from 'lucide-react';

function NotificationsDropdown({ notifications, unreadCount, isOpen, onToggle, onMarkAllRead }) {
  return (
    <div className="dropdown-anchor">
      <button
        type="button"
        className="icon-btn"
        onClick={onToggle}
        aria-label={`Notifications (${unreadCount} unread)`}
        aria-expanded={isOpen}
      >
        <Bell size={17} aria-hidden="true" />
        {unreadCount > 0 && <span className="notif-dot" aria-hidden="true" />}
      </button>

      {isOpen && (
        <div className="dropdown-panel" role="region" aria-label="Alerts and updates">
          <div className="dropdown-header">
            <span>Alerts & Updates ({unreadCount} new)</span>
            {unreadCount > 0 && (
              <button type="button" className="text-link-btn" onClick={onMarkAllRead}>
                Mark all read
              </button>
            )}
          </div>
          <div className="dropdown-list">
            {notifications.length === 0 ? (
              <div className="status-state-panel" style={{ padding: '16px', fontSize: 13 }}>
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
  );
}

function HouseholdMenuDropdown({ isOpen, onToggle, onNavigate, currentLocation, familyCount }) {
  return (
    <div className="dropdown-anchor">
      <button
        type="button"
        className="profile-btn"
        onClick={onToggle}
        aria-label="Household profile menu"
        aria-expanded={isOpen}
      >
        <span className="avatar-circle avatar-circle-sm" aria-hidden="true">
          H
        </span>
        <ChevronDown size={14} color="var(--text-secondary)" aria-hidden="true" />
      </button>

      {isOpen && (
        <div className="dropdown-panel profile-menu" role="menu" aria-label="Household menu">
          <div className="dropdown-header flex-col-stack gap-2" style={{ alignItems: 'flex-start' }}>
            <span>My Household</span>
            <span className="text-muted-xs" style={{ fontWeight: 500 }}>
              {currentLocation.city} {currentLocation.region ? `· ${currentLocation.region}` : ''}
            </span>
          </div>
          <button type="button" role="menuitem" className="menu-link" onClick={() => onNavigate('/family')}>
            <Users size={15} aria-hidden="true" />
            <span>Manage family ({familyCount})</span>
          </button>
          <button type="button" role="menuitem" className="menu-link" onClick={() => onNavigate('/impact')}>
            <Leaf size={15} aria-hidden="true" />
            <span>View household impact</span>
          </button>
          <div className="menu-status-footer">
            <Shield size={13} aria-hidden="true" />
            <span>Live Environmental Service</span>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Topbar notification alerts and household quick-menu dropdowns.
 * @param {object} props
 */
export function TopbarMenus({
  notifications,
  unreadCount,
  notifOpen,
  profileOpen,
  onToggleNotif,
  onToggleProfile,
  onCloseAll,
  onMarkAllRead,
  currentLocation,
  familyCount,
}) {
  const navigate = useNavigate();

  const handleNavigate = (path) => {
    onCloseAll();
    navigate(path);
  };

  return (
    <>
      <NotificationsDropdown
        notifications={notifications}
        unreadCount={unreadCount}
        isOpen={notifOpen}
        onToggle={onToggleNotif}
        onMarkAllRead={onMarkAllRead}
      />
      <HouseholdMenuDropdown
        isOpen={profileOpen}
        onToggle={onToggleProfile}
        onNavigate={handleNavigate}
        currentLocation={currentLocation}
        familyCount={familyCount}
      />
    </>
  );
}
