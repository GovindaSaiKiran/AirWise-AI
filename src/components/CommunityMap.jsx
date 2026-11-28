import { useEffect, useState } from 'react';
import {
  CircleMarker,
  MapContainer,
  TileLayer,
  Tooltip,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import L from 'leaflet';
import { Crosshair, RefreshCw } from 'lucide-react';
import { reportTypes } from '../data/community';
import { getAqiMeta } from '../utils/aqiHelpers';

function MapController({ zones, selectedZone, cityKey, onMapClick }) {
  const map = useMap();

  useEffect(() => {
    const container = map.getContainer();
    const timer = setTimeout(() => map.invalidateSize(), 120);
    let observer;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => {
        map.invalidateSize();
      });
      observer.observe(container);
    }
    return () => {
      clearTimeout(timer);
      if (observer) {
        observer.disconnect();
      }
    };
  }, [map]);

  useEffect(() => {
    if (zones && zones.length > 0) {
      const bounds = L.latLngBounds(zones.map((z) => [z.lat, z.lon]));
      map.fitBounds(bounds, { padding: [44, 44], maxZoom: 13, animate: false });
    }
  }, [cityKey, zones, map]);

  const selectedLat = selectedZone?.lat;
  const selectedLon = selectedZone?.lon;
  useEffect(() => {
    if (typeof selectedLat === 'number' && typeof selectedLon === 'number') {
      map.panTo([selectedLat, selectedLon], { animate: true, duration: 0.45 });
    }
  }, [selectedLat, selectedLon, map]);

  useMapEvents({
    click(e) {
      if (onMapClick) {
        onMapClick(e.latlng);
      }
    },
  });

  return null;
}

/**
 * Interactive Leaflet monitoring map paired with an accessible zone inspector panel.
 */
export function CommunityMap({
  currentLocation,
  communityZones,
  communityReports,
  selectedZone,
  isLoadingZones,
  onSelectZone,
  onMapClick,
}) {
  const [fitTrigger, setFitTrigger] = useState(0);
  const zoneMeta = selectedZone ? getAqiMeta(selectedZone.aqi) : null;
  const mapCenter = [
    selectedZone?.lat ?? currentLocation.latitude,
    selectedZone?.lon ?? currentLocation.longitude,
  ];

  return (
    <div className="community-layout">
      <div
        className="map-canvas"
        role="region"
        aria-label={`Interactive air quality map for ${currentLocation.city}. Use the zone selector buttons alongside the map for keyboard navigation or submit a local report directly.`}
      >
        <MapContainer
          center={mapCenter}
          zoom={12}
          scrollWheelZoom={true}
          style={{ width: '100%', height: '100%' }}
        >
          <TileLayer
            url="/api/map-tiles/{z}/{x}/{y}.png"
            attribution="&copy; OpenStreetMap &copy; Geoapify"
          />
          <MapController
            zones={communityZones}
            selectedZone={selectedZone}
            cityKey={`${currentLocation.latitude}-${currentLocation.longitude}-${fitTrigger}`}
            onMapClick={onMapClick}
          />

          {communityZones.map((zone) => {
            const meta = getAqiMeta(zone.aqi);
            const isSelected = zone.id === selectedZone?.id;
            return (
              <CircleMarker
                key={zone.id}
                center={[zone.lat, zone.lon]}
                radius={isSelected ? 16 : 11}
                pathOptions={{
                  color: isSelected ? '#134E4A' : '#FFFFFF',
                  weight: isSelected ? 3 : 2,
                  fillColor: meta.color,
                  fillOpacity: isSelected ? 0.92 : 0.78,
                }}
                eventHandlers={{
                  click: (e) => {
                    L.DomEvent.stopPropagation(e);
                    onSelectZone(zone.id);
                  },
                }}
              >
                <Tooltip direction="top" offset={[0, -10]}>
                  <div style={{ fontWeight: 700 }}>{zone.name}</div>
                  <div style={{ fontSize: 11.5 }}>
                    {zone.subtitle} · AQI {zone.aqi} ({zone.status})
                  </div>
                </Tooltip>
              </CircleMarker>
            );
          })}

          {communityReports.map((rep) => {
            if (typeof rep.latitude !== 'number' || typeof rep.longitude !== 'number') {
              return null;
            }
            const typeMeta = reportTypes.find((t) => t.id === rep.typeId) || reportTypes[0];
            return (
              <CircleMarker
                key={rep.id}
                center={[rep.latitude, rep.longitude]}
                radius={8}
                pathOptions={{
                  color: '#FFFFFF',
                  weight: 2,
                  fillColor: typeMeta.color,
                  fillOpacity: 0.95,
                }}
                eventHandlers={{
                  click: (e) => {
                    L.DomEvent.stopPropagation(e);
                  },
                }}
              >
                <Tooltip direction="top" offset={[0, -8]}>
                  <div style={{ fontWeight: 700 }}>{rep.typeLabel}</div>
                  <div style={{ fontSize: 11.5 }}>{rep.locationDetail}</div>
                </Tooltip>
              </CircleMarker>
            );
          })}
        </MapContainer>

        <button
          type="button"
          className="map-recenter-btn"
          onClick={() => setFitTrigger((c) => c + 1)}
          aria-label="Fit all monitoring zones within map view"
          title="Fit all monitoring zones"
        >
          <Crosshair size={14} aria-hidden="true" />
          <span>Fit zones</span>
        </button>

        <div className="map-legend" aria-label="AQI Map Legend">
          <span className="map-legend-item">
            <span className="legend-dot" style={{ backgroundColor: '#15803D' }} />
            Good
          </span>
          <span className="map-legend-item">
            <span className="legend-dot" style={{ backgroundColor: '#D97706' }} />
            Moderate
          </span>
          <span className="map-legend-item">
            <span className="legend-dot" style={{ backgroundColor: '#DC2626' }} />
            Unhealthy
          </span>
          <span className="map-legend-item">
            <span className="legend-dot" style={{ backgroundColor: '#7E22CE' }} />
            Severe
          </span>
        </div>
      </div>

      {selectedZone ? (
        <div className="zone-inspector-card">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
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
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Monitoring point</span>
            </div>

            <h3 style={{ marginTop: 10, fontSize: 18, fontWeight: 700 }}>{selectedZone.name}</h3>
            <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>{selectedZone.subtitle}</p>

            <div className="expand-drawer" style={{ marginTop: 12, backgroundColor: 'var(--bg-surface)' }}>
              <div>
                <strong>What’s happening:</strong> {selectedZone.dominantFactor}
              </div>
              <div>
                <strong>What to do:</strong> {selectedZone.guidance}
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
            {communityZones.map((zone) => {
              const zMeta = getAqiMeta(zone.aqi);
              const isSel = zone.id === selectedZone?.id;
              return (
                <button
                  key={zone.id}
                  type="button"
                  aria-pressed={isSel}
                  onClick={() => onSelectZone(zone.id)}
                  className={`zone-selector-btn ${isSel ? 'selected' : ''}`}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
                    <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{zone.name}</span>
                    <span className="legend-dot" style={{ backgroundColor: zMeta.color }} aria-hidden="true" />
                  </div>
                  <div style={{ color: 'var(--text-muted)', marginTop: 2 }}>
                    AQI {zone.aqi} · {zone.subtitle}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div
          className="zone-inspector-card"
          style={{ alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}
        >
          {isLoadingZones ? (
            <div style={{ textAlign: 'center' }}>
              <RefreshCw size={20} className="spin-icon" style={{ margin: '0 auto 8px' }} />
              <div>Loading monitoring zones…</div>
            </div>
          ) : (
            <div>No monitoring sectors found for this area.</div>
          )}
        </div>
      )}
    </div>
  );
}
