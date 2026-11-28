import { useState } from 'react';
import { Check, ChevronDown, ChevronUp } from 'lucide-react';
import { HackIcon } from './IconResolver';

function HackDetailsDrawer({ whyItHelps, steps }) {
  return (
    <div className="expand-drawer" style={{ marginTop: 12 }}>
      <div>
        <strong>Why it helps:</strong> {whyItHelps}
      </div>
      {steps.length > 0 && (
        <ul style={{ margin: '4px 0 0 16px', padding: 0 }}>
          {steps.map((step) => (
            <li key={step} style={{ marginBottom: 2 }}>
              {step}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function HackCard({ hack, isApplied, onToggleApplied, showDetailsToggle = true }) {
  const [expanded, setExpanded] = useState(false);
  const Chevron = expanded ? ChevronUp : ChevronDown;
  const steps = hack.actionSteps || [];

  return (
    <article className="card hack-card">
      <div>
        <div className="hack-card-top">
          <div className="hack-icon-box">
            <HackIcon iconKey={hack.iconKey} size={18} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }}>
              <h3 className="hack-title">{hack.title}</h3>
              <span
                className="badge"
                style={{
                  backgroundColor: '#F3F2EC',
                  color: 'var(--text-secondary)',
                  fontSize: 11,
                  flexShrink: 0,
                }}
              >
                {hack.costLabel}
              </span>
            </div>
            <p className="hack-desc">{hack.shortExplanation}</p>
          </div>
        </div>

        {expanded && <HackDetailsDrawer whyItHelps={hack.whyItHelps} steps={steps} />}
      </div>

      <div className="family-card-actions">
        {showDetailsToggle ? (
          <button
            type="button"
            className="btn btn-ghost"
            style={{ fontSize: 12.5, padding: '4px 8px' }}
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
          >
            <span>{expanded ? 'Less info' : 'Why it helps'}</span>
            <Chevron size={14} aria-hidden="true" />
          </button>
        ) : (
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{hack.category}</span>
        )}

        <button
          type="button"
          onClick={() => onToggleApplied(hack.id)}
          aria-pressed={Boolean(isApplied)}
          className={`status-pill-btn ${isApplied ? 'active-good' : ''}`}
        >
          {isApplied && <Check size={13} aria-hidden="true" />}
          <span>{isApplied ? 'Active at home' : 'Apply today'}</span>
        </button>
      </div>
    </article>
  );
}
