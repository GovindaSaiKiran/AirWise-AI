import { Pencil, Trash2 } from 'lucide-react';
import { getMemberInitial } from '../data/family';
import { CategoryIcon } from './IconResolver';

/**
 * Editable family profile directory card showing routine metadata and AI guidance.
 * @param {{ member: object, isGeneratingPlan: boolean, onEdit: (m: object) => void, onRemove: (id: string) => void }} props - Card props.
 * @returns {import('react').ReactElement} Family directory card.
 */
export function FamilyDirectoryCard({ member, isGeneratingPlan, onEdit, onRemove }) {
  return (
    <article className="card flex-col-stack gap-14">
      <div className="family-card-head">
        <div className="family-person">
          <div
            className="family-avatar"
            style={{
              backgroundColor: member.avatarBg || '#CCFBF1',
              color: member.avatarColor || '#0F766E',
            }}
          >
            {getMemberInitial(member.name)}
          </div>
          <div>
            <h2 className="card-title-lg">{member.name}</h2>
            <div className="family-profile-line">
              Age {member.age} · {member.occupation}
            </div>
          </div>
        </div>

        <div className="flex-row-center gap-6">
          <div className="category-icon-chip" title={member.category || 'general'}>
            <CategoryIcon category={member.category || 'home'} size={15} />
          </div>
          <button
            type="button"
            className="icon-btn icon-btn-sm"
            onClick={() => onEdit(member)}
            aria-label={`Edit ${member.name}`}
          >
            <Pencil size={14} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="icon-btn icon-btn-sm"
            onClick={() => onRemove(member.id)}
            aria-label={`Remove ${member.name}`}
          >
            <Trash2 size={14} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="family-meta-grid">
        <div className="expand-drawer family-meta-box">
          <span className="family-meta-label">COMMUTE</span>
          <strong className="text-primary-strong">{member.commute || 'None'}</strong>
        </div>
        <div className="expand-drawer family-meta-box">
          <span className="family-meta-label">OUTDOOR ACTIVITY</span>
          <strong className="text-primary-strong">{member.outdoorActivity || 'General'}</strong>
        </div>
      </div>

      <div className="text-secondary-md">
        <strong className="text-primary-strong">Preferences:</strong>{' '}
        {member.preferences || 'Standard indoor and outdoor comfort'}
      </div>

      <div className="family-ai-guidance-box">
        <div className="family-ai-guidance-kicker">
          {isGeneratingPlan ? 'Updating guidance…' : 'Today’s AI Guidance'}
        </div>
        <div className="mt-3 text-primary-strong fw-600">
          {member.recommendation}
        </div>
      </div>
    </article>
  );
}
