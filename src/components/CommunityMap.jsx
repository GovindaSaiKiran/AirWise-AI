import { useEffect, useState } from 'react';
import {
  CircleMarker,
  MapContainer,
  Popup,
  TileLayer,
  Tooltip,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import L from 'leaflet';
import { Crosshair } from 'lucide-react';
import { reportTypes } from '../data/community';
import { getAqiMeta } from '../utils/aqiHelpers';
import { ZoneInspectorPanel } from './ZoneInspectorPanel';

const LEGEND_TIERS = [
  { label: 'Good', dotClass: 'legend-dot-good' },
  { label: 'Moderate', dotClass: 'legend-dot-moderate' },
  { label: 'Unhealthy', dotClass: 'legend-dot-unhealthy' },
  { label: 'Severe', dotClass: 'legend-dot-severe' },
];

function MapController({ zones, selectedZone, cityKey, onMapClick }) {
  const map = useMap();

  useEffect(() => {
    const container = map.getContainer();
    const timer = setTimeout(() => map.invalidateSize(), 120);
    let resizeTimer = null;
    let observer;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => {
        if (resizeTimer) clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => map.invalidateSize(), 100);
      });
      observer.observe(container);
    }
    return () => {
      clearTimeout(timer);
      if (resizeTimer) clearTimeout(resizeTimer);
      if (observer) observer.disconnect();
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
      if (onMapClick) onMapClick(e.latlng);
    },
  });

  return null;
}

function CommunityMarkersLayer({ communityZones, communityReports, selectedZone, onSelectZone }) {
  return (
    <>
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
              <strong>{zone.name}</strong>
              <div className="text-xs-inherit">
                {zone.subtitle} · AQI {zone.aqi} ({zone.status})
              </div>
            </Tooltip>
            <Popup>
              <div className="flex-col-stack gap-6">
                <strong>{zone.name}</strong>
                <div className="text-xs-inherit">
                  {zone.subtitle} · AQI {zone.aqi} ({zone.status})
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-compact"
                  onClick={() => onSelectZone(zone.id)}
                >
                  Inspect {zone.name}
                </button>
              </div>
            </Popup>
          </CircleMarker>
        );
      })}

      {communityReports.map((rep) => {
        if (typeof rep.latitude !== 'number' || typeof rep.longitude !== 'number') return null;
        const typeMeta = reportTypes.find((t) => t.id === rep.typeId) || reportTypes[0];
        return (
          <CircleMarker
            key={rep.id}
            center={[rep.latitude, rep.longitude]}
            radius={8}
            pathOptions={{ color: '#FFFFFF', weight: 2, fillColor: typeMeta.color, fillOpacity: 0.95 }}
            eventHandlers={{ click: (e) => L.DomEvent.stopPropagation(e) }}
          >
            <Tooltip direction="top" offset={[0, -8]}>
              <strong>{rep.typeLabel}</strong>
              <div className="text-xs-inherit">{rep.locationDetail}</div>
            </Tooltip>
          </CircleMarker>
        );
      })}
    </>
  );
}

/**
 * Interactive Leaflet monitoring map paired with an accessible zone inspector panel.
 * @param {object} props - CommunityMap component props.
 * @returns {import('react').ReactElement} Interactive map and inspector grid.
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
  const mapCenter = [
    selectedZone?.lat ?? currentLocation.latitude,
    selectedZone?.lon ?? currentLocation.longitude,
  ];
  const zoneAnnouncement = selectedZone
    ? `Selected zone: ${selectedZone.name}, ${selectedZone.subtitle}, AQI ${selectedZone.aqi} (${selectedZone.status}).`
    : '';

  return (
    <div className="community-layout">
      <div
        className="map-canvas"
        role="region"
        aria-label={`Interactive air quality map for ${currentLocation.city}. Use the zone selector buttons alongside the map for keyboard navigation or submit a local report directly.`}
      >
        <div className="sr-only" aria-live="polite">
          {zoneAnnouncement}
        </div>

        <MapContainer center={mapCenter} zoom={12} scrollWheelZoom className="leaflet-map-fill">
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
          <CommunityMarkersLayer
            communityZones={communityZones}
            communityReports={communityReports}
            selectedZone={selectedZone}
            onSelectZone={onSelectZone}
          />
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

        <div className="map-legend" role="region" aria-label="AQI Map Legend">
          {LEGEND_TIERS.map((tier) => (
            <span key={tier.label} className="map-legend-item">
              <span className={`legend-dot ${tier.dotClass}`} aria-hidden="true" />
              {tier.label}
            </span>
          ))}
        </div>
      </div>

      <ZoneInspectorPanel
        selectedZone={selectedZone}
        communityZones={communityZones}
        isLoadingZones={isLoadingZones}
        onSelectZone={onSelectZone}
      />
    </div>
  );
}
