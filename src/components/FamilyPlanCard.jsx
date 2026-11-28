import { useState } from 'react';
import { CheckCircle2, ChevronDown, ChevronUp, Circle } from 'lucide-react';
import { CategoryIcon } from './IconResolver';

export function FamilyPlanCard({ member, onToggleAdopted }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <article className={`card family-card ${member.adopted ? 'adopted' : ''}`}>
      <div className="family-card-head">
        <div className="family-person">
          <div
            className="family-avatar"
            style={{
              backgroundColor: member.avatarBg,
              color: member.avatarColor,
            }}
          >
            {member.name.slice(0, 1).toUpperCase()}
          </div>
          <div style={{ minWidth: 0 }}>
            <div className="family-name">{member.name}</div>
            <div className="family-profile-line">
              Age {member.age} ·{' '}
              {member.commute && member.commute !== 'None' && member.commute !== 'None (Home office)'
                ? `Commute: ${member.commute}`
                : member.occupation}
            </div>
            {member.outdoorActivity && (
              <div className="family-profile-line">{member.outdoorActivity}</div>
            )}
          </div>
        </div>

        <div className="category-icon-chip" title={member.category}>
          <CategoryIcon category={member.category} size={15} />
        </div>
      </div>

      <p className="family-rec-text">{member.recommendation}</p>

      {expanded && (
        <div className="expand-drawer">
          <div>
            <strong>Why:</strong> {member.why}
          </div>
          <div>
            <strong>Impact:</strong> {member.impactNote}
          </div>
        </div>
      )}

      <div className="family-card-actions">
        <button
          type="button"
          className="btn btn-ghost"
          style={{ fontSize: 12.5, padding: '4px 8px' }}
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
        >
          <span>{expanded ? 'Hide reasoning' : 'Why this helps'}</span>
          {expanded ? <ChevronUp size={14} aria-hidden="true" /> : <ChevronDown size={14} aria-hidden="true" />}
        </button>

        <button
          type="button"
          onClick={() => onToggleAdopted(member.id)}
          aria-pressed={Boolean(member.adopted)}
          className={`status-pill-btn ${member.adopted ? 'active-good' : ''}`}
        >
          {member.adopted ? <CheckCircle2 size={14} aria-hidden="true" /> : <Circle size={14} aria-hidden="true" />}
          <span>{member.adopted ? 'Planned today' : 'Mark planned'}</span>
        </button>
      </div>
    </article>
  );
}
