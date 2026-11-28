import { useNavigate } from 'react-router-dom';
import { Bell, ChevronDown, Leaf, Shield, Users } from 'lucide-react';

/**
 * Topbar notification alerts and household quick-menu dropdowns.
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

  return (
    <>
      <div className="dropdown-anchor">
        <button
          type="button"
          className="icon-btn"
          onClick={onToggleNotif}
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
                <button type="button" className="text-link-btn" onClick={onMarkAllRead}>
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
          onClick={onToggleProfile}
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
                onCloseAll();
                navigate('/family');
              }}
            >
              <Users size={15} aria-hidden="true" />
              <span>Manage family ({familyCount})</span>
            </button>
            <button
              type="button"
              role="menuitem"
              className="menu-link"
              onClick={() => {
                onCloseAll();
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
    </>
  );
}
