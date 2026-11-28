import { Droplets, Gauge, RefreshCw, Thermometer, Wind } from 'lucide-react';

function buildConditionItems(weather, airQuality) {
  const formatMetric = (val, unit) => (val != null ? `${val}${unit}` : 'N/A');
  return [
    { label: 'Temperature', value: formatMetric(weather.temperature, '°C'), icon: Thermometer },
    { label: 'Wind', value: formatMetric(weather.windSpeed, ' km/h'), icon: Wind },
    { label: 'Humidity', value: formatMetric(weather.humidity, '%'), icon: Droplets },
    { label: 'Main pollutant', value: airQuality?.mainPollutant || (airQuality?.pm25 ? 'PM2.5' : 'N/A'), icon: Gauge },
  ];
}

/**
 * Displays live weather dispersion telemetry alongside main pollutant context.
 */
export function ConditionsCard({ weather, airQuality, isLoading, error }) {
  if (isLoading) {
    return (
      <section className="card" aria-label="Conditions Now">
        <h2 style={{ fontSize: 16, fontWeight: 700 }}>Conditions Now</h2>
        <div style={{ padding: '24px 0', textAlign: 'center', color: 'var(--text-muted)' }}>
          <RefreshCw size={20} className="spin-icon" style={{ margin: '0 auto 8px' }} />
          <div style={{ fontSize: 13 }}>Loading live weather conditions…</div>
        </div>
      </section>
    );
  }

  if (error || !weather) {
    return (
      <section className="card" aria-label="Conditions Now">
        <h2 style={{ fontSize: 16, fontWeight: 700 }}>Conditions Now</h2>
        <div style={{ padding: '20px 0', textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
          Weather data currently unavailable.
        </div>
      </section>
    );
  }

  const items = buildConditionItems(weather, airQuality);

  return (
    <section className="card" aria-label="Conditions Now">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <h2 style={{ fontSize: 16, fontWeight: 700 }}>Conditions Now</h2>
        <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>Live weather</span>
      </div>

      <div className="conditions-grid">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="condition-tile">
              <div className="condition-icon">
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
        <p style={{ marginTop: 10, fontSize: 12.5, color: 'var(--text-secondary)' }}>
          {airQuality.dispersionNote}
        </p>
      )}
    </section>
  );
}
