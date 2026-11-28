import { AlertCircle, Info, MapPin, RefreshCw } from 'lucide-react';
import { getAqiBarPercentage, getAqiMeta } from '../utils/aqiHelpers';

export function AqiOverviewCard({ airQuality, location, isLoading, error, onRefresh }) {
  if (isLoading) {
    return (
      <section className="card aqi-card" aria-label="Today's Air Quality">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h2 style={{ fontSize: 17, fontWeight: 700 }}>Today’s Air Quality</h2>
          <span className="badge" style={{ backgroundColor: 'var(--bg-surface-muted)', color: 'var(--text-muted)' }}>
            Loading…
          </span>
        </div>
        <div style={{ padding: '36px 0', textAlign: 'center', color: 'var(--text-muted)' }}>
          <RefreshCw size={24} className="spin-icon" style={{ margin: '0 auto 12px' }} />
          <div>Connecting to live monitoring stations for {location?.city}…</div>
        </div>
      </section>
    );
  }

  if (error || !airQuality) {
    return (
      <section className="card aqi-card" aria-label="Today's Air Quality">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h2 style={{ fontSize: 17, fontWeight: 700 }}>Today’s Air Quality</h2>
          <span className="badge" style={{ backgroundColor: 'var(--status-unhealthy-bg)', color: 'var(--status-unhealthy)' }}>
            Unavailable
          </span>
        </div>
        <div style={{ padding: '24px 0', textAlign: 'center', color: 'var(--status-unhealthy)' }}>
          <AlertCircle size={28} style={{ margin: '0 auto 8px' }} />
          <div style={{ fontWeight: 600, fontSize: 14 }}>{error || 'Air quality data unavailable for this location.'}</div>
          {onRefresh && (
            <button
              type="button"
              className="btn btn-secondary"
              style={{ marginTop: 12, fontSize: 13 }}
              onClick={onRefresh}
            >
              <RefreshCw size={14} />
              <span>Retry</span>
            </button>
          )}
        </div>
      </section>
    );
  }

  const meta = getAqiMeta(airQuality.aqi);
  const markerLeft = getAqiBarPercentage(airQuality.aqi);

  return (
    <section className="card aqi-card" aria-label="Today's Air Quality">
      <div className="aqi-card-top">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <h2 style={{ fontSize: 17, fontWeight: 700 }}>Today’s Air Quality</h2>
            <span
              className="badge"
              style={{
                backgroundColor: '#E6F4F1',
                color: '#134E4A',
                fontSize: 11,
              }}
            >
              Live Feed
            </span>
          </div>
          <div
            style={{
              marginTop: 4,
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              fontSize: 13,
              color: 'var(--text-secondary)',
            }}
          >
            <MapPin size={13} color="#0F766E" />
            <span>{location?.city}</span>
            {location?.region && (
              <>
                <span>·</span>
                <span>{location.region}</span>
              </>
            )}
          </div>
        </div>

        <div className="aqi-meta-row">
          <span
            className="badge"
            style={{
              backgroundColor: meta.bg,
              color: meta.text,
              border: `1px solid ${meta.border}`,
            }}
          >
            <span className="live-dot" />
            <span>Live</span>
          </span>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            {airQuality.timestamp}
          </span>
          {onRefresh && (
            <button
              type="button"
              className="icon-btn"
              style={{ width: 36, height: 36 }}
              onClick={onRefresh}
              disabled={isLoading}
              aria-label="Refresh air quality readings"
              title="Refresh live readings"
            >
              <RefreshCw size={14} className={isLoading ? 'spin-icon' : ''} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <div className="aqi-main-row">
        <div className="aqi-number-group">
          <div className="aqi-value" style={{ color: meta.color }}>
            {airQuality.aqi}
          </div>
          <div className="aqi-status-stack">
            <span className="aqi-status-label" style={{ color: meta.text }}>
              {airQuality.category}
            </span>
            <span style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
              {airQuality.aqiScale}
            </span>
          </div>
        </div>

        <div className="aqi-pollutant-pill">
          <span>Main pollutant:</span>
          <strong style={{ color: 'var(--text-primary)' }}>
            {airQuality.mainPollutant || (airQuality.pm25 ? 'PM2.5' : 'N/A')}
          </strong>
        </div>
      </div>

      <div className="aqi-scale-wrapper">
        <div className="aqi-scale-track" aria-hidden="true">
          <div className="aqi-scale-seg" style={{ backgroundColor: '#22C55E' }} />
          <div className="aqi-scale-seg" style={{ backgroundColor: '#EAB308' }} />
          <div className="aqi-scale-seg" style={{ backgroundColor: '#F97316' }} />
          <div className="aqi-scale-seg" style={{ backgroundColor: '#EF4444' }} />
          <div className="aqi-scale-seg" style={{ backgroundColor: '#9333EA' }} />
          <div className="aqi-scale-marker" style={{ left: `${markerLeft}%` }} />
        </div>
        <div className="aqi-scale-labels">
          <span>0 Good</span>
          <span>50</span>
          <span>100</span>
          <span>150</span>
          <span>200</span>
          <span>300+</span>
        </div>
      </div>

      <div
        className="aqi-explanation"
        style={{
          backgroundColor: meta.bg,
          borderColor: meta.border,
          color: meta.text,
        }}
      >
        <div>{airQuality.summary}</div>
        {airQuality.sourceNote && (
          <div
            style={{
              marginTop: 6,
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              fontSize: 11.5,
              opacity: 0.85,
            }}
          >
            <Info size={12} aria-hidden="true" />
            <span>{airQuality.sourceNote}</span>
          </div>
        )}
      </div>
    </section>
  );
}
