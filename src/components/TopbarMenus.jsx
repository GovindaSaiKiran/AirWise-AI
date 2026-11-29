import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, ChevronDown, Leaf, Shield, Users } from 'lucide-react';

function handleMenuKeyNavigation(e, menuEl, onClose, triggerEl) {
  if (e.key === 'Escape') {
    e.preventDefault();
    e.stopPropagation();
    onClose();
    triggerEl?.focus();
    return;
  }
  const items = Array.from(menuEl?.querySelectorAll('[role="menuitem"]') || []);
  if (items.length === 0) return;
  const idx = items.indexOf(document.activeElement);
  const keyOffsets = { ArrowDown: 1, ArrowUp: -1 };
  if (keyOffsets[e.key] != null) {
    e.preventDefault();
    const nextIdx = (idx + keyOffsets[e.key] + items.length) % items.length;
    items[nextIdx].focus();
  } else if (e.key === 'Home') {
    e.preventDefault();
    items[0].focus();
  } else if (e.key === 'End') {
    e.preventDefault();
    items[items.length - 1].focus();
  }
}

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
              <div className="status-state-panel status-state-compact">No new notifications.</div>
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

function HouseholdMenuDropdown({
  isOpen,
  onToggle,
  onClose,
  onNavigate,
  currentLocation,
  familyCount,
}) {
  const triggerRef = useRef(null);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    const firstItem = menuRef.current?.querySelector('[role="menuitem"]');
    if (firstItem && typeof firstItem.focus === 'function') {
      firstItem.focus();
    }
  }, [isOpen]);

  const handleTriggerKeyDown = (e) => {
    if (e.key === 'ArrowDown' && !isOpen) {
      e.preventDefault();
      onToggle();
    }
  };

  return (
    <div className="dropdown-anchor">
      <button
        ref={triggerRef}
        type="button"
        className="profile-btn"
        onClick={onToggle}
        onKeyDown={handleTriggerKeyDown}
        aria-label="Household profile menu"
        aria-haspopup="menu"
        aria-expanded={isOpen}
      >
        <span className="avatar-circle avatar-circle-sm" aria-hidden="true">
          H
        </span>
        <ChevronDown size={14} color="var(--text-secondary)" aria-hidden="true" />
      </button>

      {isOpen && (
        <div
          ref={menuRef}
          className="dropdown-panel profile-menu"
          role="menu"
          aria-label="Household menu"
          onKeyDown={(e) => handleMenuKeyNavigation(e, menuRef.current, onClose, triggerRef.current)}
        >
          <div className="dropdown-header flex-col-stack gap-2 items-start">
            <span>My Household</span>
            <span className="text-muted-xs fw-500">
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
 * @param {object} props - TopbarMenus component props.
 * @returns {import('react').ReactElement} Notification and profile menu dropdowns.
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
        onClose={onCloseAll}
        onNavigate={handleNavigate}
        currentLocation={currentLocation}
        familyCount={familyCount}
      />
    </>
  );
}
