import { Droplets, Gauge, Thermometer, Wind } from 'lucide-react';
import { formatMainPollutant } from '../utils/aqiHelpers';
import { LoadingState } from './StatusState';

function buildConditionItems(weather, airQuality) {
  const formatMetric = (val, unit) => (val != null ? `${val}${unit}` : 'N/A');
  return [
    { label: 'Temperature', value: formatMetric(weather.temperature, '°C'), icon: Thermometer },
    { label: 'Wind', value: formatMetric(weather.windSpeed, ' km/h'), icon: Wind },
    { label: 'Humidity', value: formatMetric(weather.humidity, '%'), icon: Droplets },
    {
      label: 'Main pollutant',
      value: formatMainPollutant(airQuality),
      icon: Gauge,
    },
  ];
}

/**
 * Displays live weather dispersion telemetry alongside main pollutant context.
 * @param {{ weather: object | null, airQuality: object | null, isLoading: boolean, error: string }} props - Conditions card props.
 * @returns {import('react').ReactElement} Weather & dispersion telemetry card.
 */
export function ConditionsCard({ weather, airQuality, isLoading, error }) {
  if (isLoading) {
    return (
      <section className="card" aria-label="Conditions Now">
        <h2 className="card-title-md">Conditions Now</h2>
        <LoadingState message="Loading live weather conditions…" />
      </section>
    );
  }

  if (error || !weather) {
    return (
      <section className="card" aria-label="Conditions Now">
        <h2 className="card-title-md">Conditions Now</h2>
        <div className="status-state-panel">Weather data currently unavailable.</div>
      </section>
    );
  }

  const items = buildConditionItems(weather, airQuality);

  return (
    <section className="card" aria-label="Conditions Now">
      <div className="flex-row-between gap-8">
        <h2 className="card-title-md">Conditions Now</h2>
        <span className="text-muted-xs">Live weather</span>
      </div>

      <div className="conditions-grid">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="condition-tile">
              <div className="condition-icon" aria-hidden="true">
                <Icon size={16} />
              </div>
              <div>
                <div className="condition-label">{item.label}</div>
                <div className="condition-value">{item.value}</div>
              </div>
            </div>
          );
        })}
      </div>

      {airQuality?.dispersionNote && (
        <p className="text-secondary-sm mt-10">{airQuality.dispersionNote}</p>
      )}
    </section>
  );
}
