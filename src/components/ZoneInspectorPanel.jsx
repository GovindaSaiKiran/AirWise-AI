import { getAqiMeta } from '../utils/aqiHelpers';
import { LoadingState } from './StatusState';

/**
 * Accessible side panel showing active monitoring zone metrics and sector selector grid.
 * @param {{ selectedZone: object | null, communityZones: object[], isLoadingZones: boolean, onSelectZone: (id: string) => void }} props
 */
export function ZoneInspectorPanel({
  selectedZone,
  communityZones,
  isLoadingZones,
  onSelectZone,
}) {
  if (!selectedZone) {
    return (
      <div className="zone-inspector-card zone-inspector-empty">
        {isLoadingZones ? (
          <LoadingState message="Loading monitoring zones…" />
        ) : (
          <div>No monitoring sectors found for this area.</div>
        )}
      </div>
    );
  }

  const zoneMeta = getAqiMeta(selectedZone.aqi);

  return (
    <div className="zone-inspector-card">
      <div>
        <div className="flex-row-between gap-8">
          <span
            className="badge"
            style={{
              backgroundColor: zoneMeta.bg,
              color: zoneMeta.text,
              border: `1px solid ${zoneMeta.border}`,
            }}
          >
            AQI {selectedZone.aqi} · {selectedZone.status}
          </span>
          <span className="text-muted-sm">Monitoring point</span>
        </div>

        <h3 className="card-title-xl mt-10">{selectedZone.name}</h3>
        <p className="text-muted-md">{selectedZone.subtitle}</p>

        <div className="expand-drawer mt-12" style={{ backgroundColor: 'var(--bg-surface)' }}>
          <div>
            <strong>What’s happening:</strong> {selectedZone.dominantFactor}
          </div>
          <div>
            <strong>What to do:</strong> {selectedZone.guidance}
          </div>
        </div>
      </div>

      <div className="zone-grid">
        {communityZones.map((zone) => {
          const zMeta = getAqiMeta(zone.aqi);
          const isSel = zone.id === selectedZone.id;
          return (
            <button
              key={zone.id}
              type="button"
              aria-pressed={isSel}
              onClick={() => onSelectZone(zone.id)}
              className={`zone-selector-btn ${isSel ? 'selected' : ''}`}
            >
              <div className="flex-row-between gap-4">
                <strong className="text-primary-strong">{zone.name}</strong>
                <span className="legend-dot" style={{ backgroundColor: zMeta.color }} aria-hidden="true" />
              </div>
              <div className="text-muted-sm mt-2">
                AQI {zone.aqi} · {zone.subtitle}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
