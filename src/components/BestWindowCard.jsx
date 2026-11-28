import { Clock, SunMedium } from 'lucide-react';

export function BestWindowCard({ bestWindow, isLoading }) {
  if (isLoading || !bestWindow) {
    return (
      <section className="card best-window-card" aria-label="Best Time Outdoors">
        <div className="best-window-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span
              style={{
                width: 30,
                height: 30,
                borderRadius: 8,
                backgroundColor: '#DCFCE7',
                color: '#15803D',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <SunMedium size={17} />
            </span>
            <h2 style={{ fontSize: 15.5, fontWeight: 700, color: '#14532D' }}>
              Best Time Outdoors
            </h2>
          </div>
        </div>
        <p className="best-window-note" style={{ marginTop: 6 }}>
          {isLoading ? 'Calculating optimal dispersion window from hourly forecasts…' : 'Window calculation currently unavailable.'}
        </p>
      </section>
    );
  }

  return (
    <section className="card best-window-card" aria-label="Best Time Outdoors">
      <div className="best-window-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span
            style={{
              width: 30,
              height: 30,
              borderRadius: 8,
              backgroundColor: '#DCFCE7',
              color: '#15803D',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <SunMedium size={17} />
          </span>
          <h2 style={{ fontSize: 15.5, fontWeight: 700, color: '#14532D' }}>
            Best Time Outdoors
          </h2>
        </div>
        <span
          className="badge"
          style={{
            backgroundColor: '#DCFCE7',
            color: '#15803D',
            border: '1px solid #BBF7D0',
          }}
        >
          Recommended window
        </span>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 2 }}>
        <Clock size={18} color="#15803D" />
        <div className="best-window-time">{bestWindow.timeRange}</div>
      </div>

      <p className="best-window-note">{bestWindow.headline}</p>

      {Array.isArray(bestWindow.suggestedUses) && bestWindow.suggestedUses.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
          {bestWindow.suggestedUses.map((use) => (
            <span
              key={use}
              style={{
                fontSize: 11.5,
                fontWeight: 600,
                padding: '3px 9px',
                borderRadius: 999,
                backgroundColor: 'rgba(255, 255, 255, 0.72)',
                border: '1px solid #BBF7D0',
                color: '#166534',
              }}
            >
              {use}
            </span>
          ))}
        </div>
      )}
    </section>
  );
}
