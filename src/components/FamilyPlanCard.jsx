import { useState } from 'react';
import { CheckCircle2, ChevronDown, ChevronUp, Circle } from 'lucide-react';
import { getMemberInitial } from '../data/family';
import { CategoryIcon } from './IconResolver';

function formatProfileSummary(member) {
  const hasCommute = member.commute && member.commute !== 'None' && member.commute !== 'None (Home office)';
  const roleDetail = hasCommute ? `Commute: ${member.commute}` : member.occupation;
  return `Age ${member.age} · ${roleDetail}`;
}

function getAvatarStyle(member) {
  return {
    backgroundColor: member.avatarBg || '#CCFBF1',
    color: member.avatarColor || '#0F766E',
  };
}

/**
 * Household member card showing tailored pollution guidance and adoption toggle.
 * @param {{ member: object, onToggleAdopted: (id: string) => void }} props - Plan card props.
 * @returns {import('react').ReactElement} Family plan card.
 */
export function FamilyPlanCard({ member, onToggleAdopted }) {
  const [expanded, setExpanded] = useState(false);
  const Chevron = expanded ? ChevronUp : ChevronDown;
  const StatusIcon = member.adopted ? CheckCircle2 : Circle;

  return (
    <article className={`card family-card ${member.adopted ? 'adopted' : ''}`}>
      <div className="family-card-head">
        <div className="family-person">
          <div className="family-avatar" style={getAvatarStyle(member)}>
            {getMemberInitial(member.name)}
          </div>
          <div className="min-w-0">
            <div className="family-name">{member.name}</div>
            <div className="family-profile-line">{formatProfileSummary(member)}</div>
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
          className="btn btn-ghost btn-compact"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
        >
          <span>{expanded ? 'Hide reasoning' : 'Why this helps'}</span>
          <Chevron size={14} aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => onToggleAdopted(member.id)}
          aria-pressed={Boolean(member.adopted)}
          className={`status-pill-btn ${member.adopted ? 'active-good' : ''}`}
        >
          <StatusIcon size={14} aria-hidden="true" />
          <span>{member.adopted ? 'Planned today' : 'Mark planned'}</span>
        </button>
      </div>
    </article>
  );
}
