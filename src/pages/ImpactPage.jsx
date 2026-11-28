import { useState } from 'react';
import { ArrowRight, CheckCircle2, Info, Leaf } from 'lucide-react';
import { impactCategories } from '../data/impact';
import { useAirWiseStore } from '../hooks/useAirWiseStore';

export function ImpactPage() {
  const { impactActions, adoptedImpactIds, toggleImpactAdopted } = useAirWiseStore();
  const [selectedCategory, setSelectedCategory] = useState('All');

  const adoptedActions = impactActions.filter((a) => adoptedImpactIds.includes(a.id));
  const filteredActions =
    selectedCategory === 'All'
      ? impactActions
      : impactActions.filter((a) => a.category === selectedCategory);

  const uniqueBadges = Array.from(
    new Set(adoptedActions.flatMap((a) => a.badges))
  );

  const progressPct = Math.round((adoptedActions.length / Math.max(1, impactActions.length)) * 100);

  return (
    <div className="page-enter">
      {/* Impact Summary */}
      <section className="card" style={{ marginBottom: 20 }} aria-label="Daily Impact Summary">
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: 14,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
            <div
              style={{
                width: 42,
                height: 42,
                borderRadius: 12,
                backgroundColor: 'var(--status-good-bg)',
                border: '1px solid var(--status-good-border)',
                color: 'var(--status-good)',
                display: 'grid',
                placeItems: 'center',
                flexShrink: 0,
              }}
            >
              <Leaf size={20} />
            </div>
            <div>
              <h2 style={{ fontSize: 18, fontWeight: 700 }}>Impact Summary</h2>
              <p style={{ marginTop: 3, fontSize: 13.5, color: 'var(--text-secondary)' }}>
                Your household has selected{' '}
                <strong style={{ color: 'var(--text-primary)' }}>
                  {adoptedActions.length} of {impactActions.length}
                </strong>{' '}
                low-emission & lower-exposure swaps for today.
              </p>
              <div
                className="progress-track"
                style={{ maxWidth: 320 }}
                role="progressbar"
                aria-valuenow={progressPct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`${adoptedActions.length} of ${impactActions.length} impact swaps selected`}
              >
                <div className="progress-fill" style={{ width: `${progressPct}%` }} />
              </div>
            </div>
          </div>

          <span
            className="badge"
            style={{
              backgroundColor: '#F3F2EC',
              color: 'var(--text-secondary)',
              fontSize: 11.5,
            }}
          >
            <Info size={12} aria-hidden="true" />
            <span>Estimated impact · Qualitative assumptions</span>
          </span>
        </div>

        <div
          style={{
            marginTop: 14,
            padding: '12px 14px',
            borderRadius: 12,
            backgroundColor: 'var(--bg-surface-muted)',
            border: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {uniqueBadges.length > 0 ? (
              uniqueBadges.map((badge) => (
                <span
                  key={badge}
                  className="badge"
                  style={{
                    backgroundColor: 'var(--status-good-bg)',
                    color: '#14532D',
                    border: '1px solid var(--status-good-border)',
                  }}
                >
                  <CheckCircle2 size={13} />
                  <span>{badge}</span>
                </span>
              ))
            ) : (
              <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                Toggle any routine swap below to preview household impact.
              </span>
            )}
          </div>

          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            Evaluated on real-world emissions and route exposures.
          </span>
        </div>
      </section>

      {/* Category Filter */}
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

      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {filteredActions.map((action) => {
          const isAdopted = adoptedImpactIds.includes(action.id);
          return (
            <article
              key={action.id}
              className="card"
              style={{
                borderColor: isAdopted ? 'var(--status-good-border)' : 'var(--border-subtle)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  marginBottom: 12,
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span
                    className="badge"
                    style={{
                      backgroundColor: '#F3F2EC',
                      color: 'var(--text-secondary)',
                      fontSize: 11.5,
                    }}
                  >
                    {action.category}
                  </span>
                  <h3 style={{ fontSize: 16, fontWeight: 700 }}>{action.title}</h3>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                  <span style={{ fontSize: 12.5, fontWeight: 600, color: isAdopted ? 'var(--status-good)' : 'var(--text-muted)' }}>
                    {isAdopted ? 'Adopted today' : 'Switch routine'}
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isAdopted}
                    aria-label={`Toggle ${action.title}`}
                    className={`switch-btn ${isAdopted ? 'on' : ''}`}
                    onClick={() => toggleImpactAdopted(action.id)}
                  >
                    <span className="switch-thumb" />
                  </button>
                </div>
              </div>

              <div className="impact-compare-grid">
                <div className="impact-side" style={{ padding: '12px 14px' }}>
                  <div className="impact-side-label">Usual routine</div>
                  <div style={{ marginTop: 4, fontWeight: 600, fontSize: 14 }}>{action.fromLabel}</div>
                </div>

                <div className="impact-arrow-wrap" aria-hidden="true">
                  <ArrowRight size={17} color="var(--text-muted)" />
                </div>

                <div
                  className={`impact-side ${isAdopted ? 'alternative' : ''}`}
                  style={{ padding: '12px 14px' }}
                >
                  <div className="impact-side-label">Cleaner option</div>
                  <div
                    style={{
                      marginTop: 4,
                      fontWeight: 700,
                      fontSize: 14,
                      color: isAdopted ? '#14532D' : 'var(--text-primary)',
                    }}
                  >
                    {action.toLabel}
                  </div>
                </div>
              </div>

              <p style={{ marginTop: 12, fontSize: 13.5, color: 'var(--text-secondary)' }}>
                {action.description} <strong>Why:</strong> {action.whyItMatters}
              </p>

              <div style={{ marginTop: 10, display: 'flex', flexWrap: 'wrap', gap: 7 }}>
                {action.badges.map((badge) => (
                  <span
                    key={badge}
                    className="badge"
                    style={{
                      backgroundColor: isAdopted ? 'var(--status-good-bg)' : 'var(--bg-surface-muted)',
                      color: isAdopted ? '#14532D' : 'var(--text-secondary)',
                      border: `1px solid ${isAdopted ? 'var(--status-good-border)' : 'var(--border-subtle)'}`,
                      fontSize: 11.5,
                    }}
                  >
                    {badge}
                  </span>
                ))}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
