import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { homeImpactComparison } from '../data/impact';
import { TransportIcon } from './IconResolver';

/**
 * Household daily commute swap comparison preview rendered on the Home dashboard.
 */
export function HomeImpactCard() {
  return (
    <section className="section-block" aria-labelledby="impact-today-heading">
      <div className="section-header">
        <div>
          <h2 id="impact-today-heading" className="section-title">
            Your Impact Today
          </h2>
          <p className="section-subtitle">
            Estimated qualitative impact based on routine &amp; transport assumptions.
          </p>
        </div>
        <Link to="/impact" className="btn btn-secondary btn-sm">
          <span>Explore all swaps</span>
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>

      <div className="card">
        <div className="impact-compare-grid">
          <div className="impact-side">
            <div className="impact-side-label">{homeImpactComparison.routine.label}</div>
            <div className="impact-side-main">
              <TransportIcon iconKey={homeImpactComparison.routine.iconKey} size={20} />
              <span>{homeImpactComparison.routine.mode}</span>
            </div>
            <div className="impact-side-sub">{homeImpactComparison.routine.detail}</div>
          </div>

          <div className="impact-arrow-wrap" aria-hidden="true">
            <div className="arrow-chip-soft">
              <ArrowRight size={18} />
            </div>
          </div>

          <div className="impact-side alternative">
            <div className="impact-side-label">{homeImpactComparison.alternative.label}</div>
            <div className="impact-side-main">
              <TransportIcon iconKey={homeImpactComparison.alternative.iconKey} size={20} />
              <span>{homeImpactComparison.alternative.mode}</span>
            </div>
            <div className="impact-side-sub">{homeImpactComparison.alternative.detail}</div>
          </div>
        </div>

        <div className="impact-outcomes-row">
          <div className="flex-row-wrap gap-8">
            {homeImpactComparison.outcomes.map((outcome) => (
              <span key={outcome} className="badge badge-good-outline">
                <CheckCircle2 size={13} aria-hidden="true" />
                <span>{outcome}</span>
              </span>
            ))}
          </div>
          <span className="text-muted-xs">{homeImpactComparison.disclaimer}</span>
        </div>
      </div>
    </section>
  );
}
