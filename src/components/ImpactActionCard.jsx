import { ArrowRight } from 'lucide-react';

/**
 * Interactive routine-swap comparison card allowing households to adopt cleaner alternatives.
 * @param {{ action: object, isAdopted: boolean, onToggle: (id: string) => void }} props
 */
export function ImpactActionCard({ action, isAdopted, onToggle }) {
  return (
    <article
      className="card"
      style={{
        borderColor: isAdopted ? 'var(--status-good-border)' : 'var(--border-subtle)',
      }}
    >
      <div className="flex-row-between flex-row-wrap gap-12 mb-12">
        <div className="flex-row-wrap gap-8">
          <span className="badge badge-neutral">{action.category}</span>
          <h3 className="card-title-md">{action.title}</h3>
        </div>

        <div className="flex-row-center gap-9">
          <span
            style={{
              fontSize: 12.5,
              fontWeight: 600,
              color: isAdopted ? 'var(--status-good)' : 'var(--text-muted)',
            }}
          >
            {isAdopted ? 'Adopted today' : 'Switch routine'}
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={isAdopted}
            aria-label={`Toggle ${action.title}`}
            className={`switch-btn ${isAdopted ? 'on' : ''}`}
            onClick={() => onToggle(action.id)}
          >
            <span className="switch-thumb" />
          </button>
        </div>
      </div>

      <div className="impact-compare-grid">
        <div className="impact-side impact-side-compact">
          <div className="impact-side-label">Usual routine</div>
          <div className="impact-side-value">{action.fromLabel}</div>
        </div>

        <div className="impact-arrow-wrap" aria-hidden="true">
          <ArrowRight size={17} color="var(--text-muted)" />
        </div>

        <div className={`impact-side impact-side-compact ${isAdopted ? 'alternative' : ''}`}>
          <div className="impact-side-label">Cleaner option</div>
          <div className="impact-side-value">{action.toLabel}</div>
        </div>
      </div>

      <p className="text-secondary-lg mt-12">
        {action.description} <strong>Why:</strong> {action.whyItMatters}
      </p>

      <div className="flex-row-wrap gap-7 mt-10">
        {action.badges.map((badge) => (
          <span
            key={badge}
            className={`badge ${isAdopted ? 'badge-good-outline' : 'badge-tag-sm'}`}
          >
            {badge}
          </span>
        ))}
      </div>
    </article>
  );
}
