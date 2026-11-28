import { Clock, SunMedium } from 'lucide-react';

function BestWindowHeading() {
  return (
    <div className="flex-row-center gap-8">
      <span className="best-window-icon-box" aria-hidden="true">
        <SunMedium size={17} />
      </span>
      <h2 className="best-window-heading">Best Time Outdoors</h2>
    </div>
  );
}

/**
 * Highlights the optimal 3-hour daytime atmospheric dispersion window.
 * @param {{ bestWindow: object | null, isLoading: boolean }} props
 */
export function BestWindowCard({ bestWindow, isLoading }) {
  if (isLoading || !bestWindow) {
    return (
      <section className="card best-window-card" aria-label="Best Time Outdoors">
        <div className="best-window-header">
          <BestWindowHeading />
        </div>
        <p className="best-window-note mt-6">
          {isLoading
            ? 'Calculating optimal dispersion window from hourly forecasts…'
            : 'Window calculation currently unavailable.'}
        </p>
      </section>
    );
  }

  return (
    <section className="card best-window-card" aria-label="Best Time Outdoors">
      <div className="best-window-header">
        <BestWindowHeading />
        <span className="badge best-window-badge">Recommended window</span>
      </div>

      <div className="flex-row-center gap-8 mt-2">
        <Clock size={18} color="#15803D" aria-hidden="true" />
        <div className="best-window-time">{bestWindow.timeRange}</div>
      </div>

      <p className="best-window-note">{bestWindow.headline}</p>

      {Array.isArray(bestWindow.suggestedUses) && bestWindow.suggestedUses.length > 0 && (
        <div className="flex-row-wrap gap-6 mt-4">
          {bestWindow.suggestedUses.map((use) => (
            <span key={use} className="best-window-use-chip">
              {use}
            </span>
          ))}
        </div>
      )}
    </section>
  );
}
