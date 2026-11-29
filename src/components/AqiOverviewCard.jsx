import { Info, MapPin, RefreshCw } from 'lucide-react';
import { formatMainPollutant, getAqiBarPercentage, getAqiMeta } from '../utils/aqiHelpers';
import { ErrorState, LoadingState } from './StatusState';

const SCALE_SEGMENTS = ['good', 'moderate', 'elevated', 'unhealthy', 'severe'];
const SCALE_TICKS = ['0 Good', '50', '100', '150', '200', '300+'];

function AqiFallbackCard({ badgeClass, badgeText, children }) {
  return (
    <section className="card aqi-card" aria-label="Today's Air Quality">
      <div className="flex-row-between">
        <h2 className="card-title-lg">Today’s Air Quality</h2>
        <span className={`badge ${badgeClass}`}>{badgeText}</span>
      </div>
      {children}
    </section>
  );
}

function AqiHeaderBar({ location, timestamp, onRefresh }) {
  return (
    <div className="aqi-card-top">
      <div>
        <div className="flex-row-wrap gap-8">
          <h2 className="card-title-lg">Today’s Air Quality</h2>
          <span className="badge badge-live-feed">Live Feed</span>
        </div>
        <div className="flex-row-center gap-5 mt-4 text-secondary-md">
          <MapPin size={13} color="var(--brand-primary)" aria-hidden="true" />
          <span>{location.city}</span>
          {location.region && <span>· {location.region}</span>}
        </div>
      </div>

      <div className="aqi-meta-row">
        <span className="badge badge-aqi-tone">
          <span className="live-dot" aria-hidden="true" />
          <span>Live</span>
        </span>
        <span className="text-muted-sm">{timestamp}</span>
        {onRefresh && (
          <button
            type="button"
            className="icon-btn icon-btn-sm"
            onClick={onRefresh}
            aria-label="Refresh air quality readings"
            title="Refresh live readings"
          >
            <RefreshCw size={14} aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}

function AqiScaleBar({ markerLeft }) {
  return (
    <div className="aqi-scale-wrapper">
      <div className="aqi-scale-track" aria-hidden="true">
        {SCALE_SEGMENTS.map((seg) => (
          <div key={seg} className={`aqi-scale-seg aqi-seg-${seg}`} />
        ))}
        <div className="aqi-scale-marker" style={{ left: `${markerLeft}%` }} />
      </div>
      <div className="aqi-scale-labels" aria-hidden="true">
        {SCALE_TICKS.map((label) => (
          <span key={label}>{label}</span>
        ))}
      </div>
    </div>
  );
}

/**
 * Primary live US AQI overview card with scale indicator and dispersion summary.
 * @param {{ airQuality: object | null, location?: object, isLoading: boolean, error: string, onRefresh?: () => void }} props - Overview card props.
 * @returns {import('react').ReactElement} AQI overview card.
 */
export function AqiOverviewCard({ airQuality, location = {}, isLoading, error, onRefresh }) {
  if (isLoading) {
    return (
      <AqiFallbackCard badgeClass="badge-muted" badgeText="Loading…">
        <LoadingState message={`Connecting to live monitoring stations for ${location?.city}…`} />
      </AqiFallbackCard>
    );
  }
  if (error || !airQuality) {
    return (
      <AqiFallbackCard badgeClass="badge-unhealthy" badgeText="Unavailable">
        <ErrorState
          message={error || 'Air quality data unavailable for this location.'}
          onRetry={onRefresh}
        />
      </AqiFallbackCard>
    );
  }

  const meta = getAqiMeta(airQuality.aqi);
  const markerLeft = getAqiBarPercentage(airQuality.aqi);
  const mainPollutant = formatMainPollutant(airQuality);

  return (
    <section className={`card aqi-card aqi-tone-${meta.tone}`} aria-label="Today's Air Quality">
      <AqiHeaderBar location={location} timestamp={airQuality.timestamp} onRefresh={onRefresh} />

      <div className="aqi-main-row">
        <div className="aqi-number-group">
          <div className="aqi-value">{airQuality.aqi}</div>
          <div className="aqi-status-stack">
            <span className="aqi-status-label">{airQuality.category}</span>
            <span className="text-muted-sm">{airQuality.aqiScale}</span>
          </div>
        </div>
        <div className="aqi-pollutant-pill">
          <span>Main pollutant:</span>
          <strong className="text-primary-strong">{mainPollutant}</strong>
        </div>
      </div>

      <AqiScaleBar markerLeft={markerLeft} />

      <div className="aqi-explanation">
        <div>{airQuality.summary}</div>
        {airQuality.sourceNote && (
          <div className="flex-row-center gap-5 mt-6 text-xs-inherit aqi-source-note">
            <Info size={12} aria-hidden="true" />
            <span>{airQuality.sourceNote}</span>
          </div>
        )}
      </div>
    </section>
  );
}
