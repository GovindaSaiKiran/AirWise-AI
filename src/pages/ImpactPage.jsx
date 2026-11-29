import { useMemo, useState } from 'react';
import { CheckCircle2, Info, Leaf } from 'lucide-react';
import { impactCategories } from '../data/impact';
import { useAirWiseStore } from '../hooks/useAirWiseStore';
import { ImpactActionCard } from '../components/ImpactActionCard';

function ImpactSummaryBanner({ adoptedCount, totalCount, progressPct, uniqueBadges }) {
  return (
    <section className="card mb-20" aria-label="Daily Impact Summary">
      <div className="flex-row-between flex-row-wrap gap-14 items-start">
        <div className="flex-row-center gap-12 items-start">
          <div className="summary-icon-good" aria-hidden="true">
            <Leaf size={20} />
          </div>
          <div>
            <h2 className="card-title-xl">Impact Summary</h2>
            <p className="text-secondary-lg mt-3">
              Your household has selected{' '}
              <strong className="text-primary-strong">
                {adoptedCount} of {totalCount}
              </strong>{' '}
              low-emission & lower-exposure swaps for today.
            </p>
            <div
              className="progress-track progress-track-bounded"
              role="progressbar"
              aria-valuenow={progressPct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`${adoptedCount} of ${totalCount} impact swaps selected`}
            >
              <div className="progress-fill" style={{ width: `${progressPct}%` }} />
            </div>
          </div>
        </div>

        <span className="badge badge-neutral">
          <Info size={12} aria-hidden="true" />
          <span>Estimated impact · Qualitative assumptions</span>
        </span>
      </div>

      <div className="impact-summary-footer">
        <div className="flex-row-wrap gap-8">
          {uniqueBadges.length > 0 ? (
            uniqueBadges.map((badge) => (
              <span key={badge} className="badge badge-good-outline">
                <CheckCircle2 size={13} aria-hidden="true" />
                <span>{badge}</span>
              </span>
            ))
          ) : (
            <span className="text-muted-md">
              Toggle any routine swap below to preview household impact.
            </span>
          )}
        </div>

        <span className="text-muted-sm">
          Evaluated on real-world emissions and route exposures.
        </span>
      </div>
    </section>
  );
}

/**
 * Household Impact page highlighting lower-emission routine swaps and qualitative exposure outcomes.
 */
export function ImpactPage() {
  const { impactActions, adoptedImpactIds, toggleImpactAdopted } = useAirWiseStore();
  const [selectedCategory, setSelectedCategory] = useState('All');

  const adoptedActions = useMemo(
    () => impactActions.filter((a) => adoptedImpactIds.includes(a.id)),
    [impactActions, adoptedImpactIds]
  );
  const filteredActions = useMemo(
    () =>
      selectedCategory === 'All'
        ? impactActions
        : impactActions.filter((a) => a.category === selectedCategory),
    [impactActions, selectedCategory]
  );

  const uniqueBadges = useMemo(
    () => Array.from(new Set(adoptedActions.flatMap((a) => a.badges))),
    [adoptedActions]
  );
  const progressPct = Math.round((adoptedActions.length / Math.max(1, impactActions.length)) * 100);

  return (
    <div className="page-enter">
      <ImpactSummaryBanner
        adoptedCount={adoptedActions.length}
        totalCount={impactActions.length}
        progressPct={progressPct}
        uniqueBadges={uniqueBadges}
      />

      <div className="section-header">
        <div>
          <h2 className="section-title">Routine Comparisons</h2>
          <p className="section-subtitle">
            Toggle the alternatives your family plans to follow today.
          </p>
        </div>

        <div className="filter-pills" role="group" aria-label="Filter impact swaps by category">
          {impactCategories.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`filter-pill ${selectedCategory === cat ? 'active' : ''}`}
              aria-pressed={selectedCategory === cat}
              onClick={() => setSelectedCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-col-stack gap-14">
        {filteredActions.map((action) => (
          <ImpactActionCard
            key={action.id}
            action={action}
            isAdopted={adoptedImpactIds.includes(action.id)}
            onToggle={toggleImpactAdopted}
          />
        ))}
      </div>
    </div>
  );
}
