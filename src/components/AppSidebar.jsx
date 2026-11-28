import { NavLink } from 'react-router-dom';
import { Sparkles, Wind, X } from 'lucide-react';

/**
 * Primary navigation sidebar and responsive mobile bottom tab bar.
 * @param {{ navItems: object[], isOpen: boolean, onClose: () => void, familyCount: number }} props
 */
export function AppSidebar({ navItems, isOpen, onClose, familyCount }) {
  return (
    <>
      <aside className={`sidebar ${isOpen ? 'open' : ''}`} aria-label="Sidebar">
        <div>
          <div className="brand-block" style={{ justifyContent: 'space-between' }}>
            <div className="flex-row-center gap-11">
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
              onClick={onClose}
              aria-label="Close navigation menu"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>

          <nav className="nav-list" aria-label="Primary navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={onClose}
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
            <Sparkles size={15} color="var(--brand-primary)" aria-hidden="true" />
            <span>AI-powered pollution guidance</span>
          </div>

          <div className="sidebar-profile-card">
            <div className="avatar-circle" aria-hidden="true">
              H
            </div>
            <div className="profile-meta">
              <div className="profile-meta-name">My Household</div>
              <div className="profile-meta-sub">
                {familyCount > 0
                  ? `${familyCount} member${familyCount > 1 ? 's' : ''}`
                  : 'No profiles yet'}
              </div>
            </div>
          </div>
        </div>
      </aside>

      <nav className="mobile-bottom-nav" aria-label="Mobile quick navigation">
        {navItems.map((item) => {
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
    </>
  );
}
