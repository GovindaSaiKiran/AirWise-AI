import { useState } from 'react';
import { Check, ChevronDown, ChevronUp } from 'lucide-react';
import { HackIcon } from './IconResolver';

function HackDetailsDrawer({ whyItHelps, steps }) {
  return (
    <div className="expand-drawer mt-12">
      <div>
        <strong>Why it helps:</strong> {whyItHelps}
      </div>
      {steps.length > 0 && (
        <ul className="hack-steps-list">
          {steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * Actionable indoor air quality habit card with expandable rationale and apply toggle.
 * @param {{ hack: object, isApplied: boolean, onToggleApplied: (id: string) => void, showDetailsToggle?: boolean }} props
 */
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
          <div className="flex-1-min">
            <div className="flex-row-between gap-8" style={{ alignItems: 'flex-start' }}>
              <h3 className="hack-title">{hack.title}</h3>
              <span className="badge badge-neutral-sm">{hack.costLabel}</span>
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
            className="btn btn-ghost btn-compact"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
          >
            <span>{expanded ? 'Less info' : 'Why it helps'}</span>
            <Chevron size={14} aria-hidden="true" />
          </button>
        ) : (
          <span className="text-muted-sm">{hack.category}</span>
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
