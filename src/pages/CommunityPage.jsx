import { useEffect, useMemo, useState } from 'react';
import {
  CircleMarker,
  MapContainer,
  TileLayer,
  Tooltip,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { AlertCircle, Crosshair, MapPin, Plus, RefreshCw, ThumbsUp } from 'lucide-react';
import { reportTypes } from '../data/community';
import { useAirWiseStore } from '../hooks/useAirWiseStore';
import { getAqiMeta } from '../utils/aqiHelpers';
import { Modal } from '../components/Modal';
import { ReportTypeIcon } from '../components/IconResolver';

function MapController({ zones, selectedZone, cityKey, onMapClick }) {
  const map = useMap();

  // Fix Leaflet grey tiles inside responsive grid/flex containers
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

  // Fit bounds when city or zones set changes
  useEffect(() => {
    if (zones && zones.length > 0) {
      const bounds = L.latLngBounds(zones.map((z) => [z.lat, z.lon]));
      map.fitBounds(bounds, { padding: [44, 44], maxZoom: 13, animate: false });
    }
  }, [cityKey, zones, map]);

  // Gently pan to selected zone if it's outside current view or clicked from cards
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

export function CommunityPage() {
  const {
    currentLocation,
    communityZones,
    isLoadingZones,
    zonesError,
    communityReports,
    addCommunityReport,
    toggleConfirmReport,
  } = useAirWiseStore();

  const [selectedZoneId, setSelectedZoneId] = useState(null);
  const [selectedTypeFilter, setSelectedTypeFilter] = useState('all');
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [fitTrigger, setFitTrigger] = useState(0);

  const [form, setForm] = useState({
    typeId: reportTypes[0].id,
    zoneName: currentLocation.city,
    locationDetail: '',
    note: '',
    latitude: null,
    longitude: null,
  });
  const [formError, setFormError] = useState('');

  const selectedZone =
    communityZones.find((z) => z.id === selectedZoneId) || communityZones[0] || null;
  const zoneMeta = selectedZone ? getAqiMeta(selectedZone.aqi) : null;

  const filteredReports = useMemo(() => {
    return selectedTypeFilter === 'all'
      ? communityReports
      : communityReports.filter((r) => r.typeId === selectedTypeFilter);
  }, [communityReports, selectedTypeFilter]);

  const mapCenter = [
    selectedZone?.lat ?? currentLocation.latitude,
    selectedZone?.lon ?? currentLocation.longitude,
  ];

  const openReportModal = (coords = null) => {
    setForm({
      typeId: reportTypes[0].id,
      zoneName: selectedZone?.subtitle || currentLocation.city,
      locationDetail: coords
        ? `Pinned spot (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)})`
        : '',
      note: '',
      latitude: coords ? coords.lat : selectedZone?.lat ?? currentLocation.latitude,
      longitude: coords ? coords.lng : selectedZone?.lon ?? currentLocation.longitude,
    });
    setFormError('');
    setReportModalOpen(true);
  };

  const handleReportSubmit = (e) => {
    e.preventDefault();
    if (!form.locationDetail.trim() || !form.note.trim()) {
      setFormError('Please add a landmark/street name and description.');
      return;
    }

    addCommunityReport({
      typeId: form.typeId,
      zoneName: form.zoneName || currentLocation.city,
      locationDetail: form.locationDetail,
      note: form.note,
      latitude: form.latitude || selectedZone?.lat || currentLocation.latitude,
      longitude: form.longitude || selectedZone?.lon || currentLocation.longitude,
    });

    setFormError('');
    setReportModalOpen(false);
  };

  return (
    <div className="page-enter">
      {/* Air Quality Around You */}
      <section className="card" style={{ marginBottom: 22 }} aria-label="Air Quality Around You">
        <div className="section-header" style={{ marginBottom: 14 }}>
          <div>
            <h2 className="section-title">Air Quality Around You</h2>
            <p className="section-subtitle">
              Live monitoring zones in {currentLocation.city}. Click a zone to inspect or click anywhere on the map to pin a report.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => openReportModal(null)}
          >
            <Plus size={16} />
            <span>Submit local report</span>
          </button>
        </div>

        {zonesError ? (
          <div style={{ padding: '24px', textAlign: 'center', color: 'var(--status-unhealthy)' }}>
            <AlertCircle size={24} style={{ margin: '0 auto 8px' }} />
            <div>{zonesError}</div>
          </div>
        ) : (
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
                  onMapClick={(latlng) => openReportModal(latlng)}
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
                          setSelectedZoneId(zone.id);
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

              {/* Map Overlay Controls & Legend */}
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

            {/* Zone Detail Inspector */}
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
                        onClick={() => setSelectedZoneId(zone.id)}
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
        )}
      </section>

      {/* Community Reports Feed */}
      <section className="section-block" aria-labelledby="community-reports-heading">
        <div className="section-header">
          <div>
            <h2 id="community-reports-heading" className="section-title">
              Local Field Notes
            </h2>
            <p className="section-subtitle">
              Your browser-saved smoke, dust, and traffic observations for {currentLocation.city} (stored locally on this device).
            </p>
          </div>

          {communityReports.length > 0 && (
            <div className="filter-pills" role="group" aria-label="Filter community reports">
              <button
                type="button"
                className={`filter-pill ${selectedTypeFilter === 'all' ? 'active' : ''}`}
                aria-pressed={selectedTypeFilter === 'all'}
                onClick={() => setSelectedTypeFilter('all')}
              >
                All reports
              </button>
              {reportTypes.map((type) => (
                <button
                  key={type.id}
                  type="button"
                  className={`filter-pill ${selectedTypeFilter === type.id ? 'active' : ''}`}
                  aria-pressed={selectedTypeFilter === type.id}
                  onClick={() => setSelectedTypeFilter(type.id)}
                >
                  {type.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {communityReports.length === 0 ? (
          <div className="card empty-state-card">
            <div className="empty-state-icon">
              <Plus size={22} />
            </div>
            <h3 style={{ fontSize: 16.5, fontWeight: 700 }}>No community reports yet</h3>
            <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', maxWidth: 420 }}>
              Notice waste burning, heavy construction dust, or dense traffic plumes? Click anywhere on the map or use the button below to alert neighbors.
            </p>
            <button
              type="button"
              className="btn btn-primary"
              style={{ marginTop: 6 }}
              onClick={() => openReportModal(null)}
            >
              <Plus size={15} />
              <span>Submit report</span>
            </button>
          </div>
        ) : (
          <div className="hacks-grid">
            {filteredReports.map((report) => {
              const typeMeta = reportTypes.find((t) => t.id === report.typeId) || reportTypes[0];
              return (
                <article key={report.id} className="card hack-card">
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 10,
                        marginBottom: 8,
                      }}
                    >
                      <span
                        className="badge"
                        style={{
                          backgroundColor: '#F5F4EE',
                          color: typeMeta.color,
                          border: '1px solid var(--border-subtle)',
                        }}
                      >
                        <ReportTypeIcon typeId={report.typeId} size={14} />
                        <span>{report.typeLabel}</span>
                      </span>
                      <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{report.timeAgo}</span>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 5,
                        fontSize: 13.5,
                        fontWeight: 700,
                        color: 'var(--text-primary)',
                      }}
                    >
                      <MapPin size={14} color="#0F766E" />
                      <span>{report.zoneName}</span>
                      <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>
                        · {report.locationDetail}
                      </span>
                    </div>

                    <p style={{ marginTop: 6, fontSize: 13, color: 'var(--text-secondary)' }}>
                      {report.note}
                    </p>
                  </div>

                  <div className="family-card-actions">
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      Saved locally on this device
                    </span>
                    <button
                      type="button"
                      aria-pressed={Boolean(report.confirmedByMe)}
                      onClick={() => toggleConfirmReport(report.id)}
                      className={`status-pill-btn ${report.confirmedByMe ? 'active-brand' : ''}`}
                    >
                      <ThumbsUp size={13} aria-hidden="true" />
                      <span>Confirm active ({report.confirmations})</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <Modal
        isOpen={reportModalOpen}
        onClose={() => setReportModalOpen(false)}
        title="Submit a community report"
        subtitle={`Alert residents in ${currentLocation.city} to localized smoke, dust, or traffic hotspots.`}
      >
        <form className="form-grid" onSubmit={handleReportSubmit}>
          <div className="form-row-2">
            <div className="form-field">
              <label className="form-label" htmlFor="rep-type">
                Issue type
              </label>
              <select
                id="rep-type"
                className="form-select"
                value={form.typeId}
                onChange={(e) => setForm({ ...form, typeId: e.target.value })}
              >
                {reportTypes.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="rep-zone">
                Area
              </label>
              <input
                id="rep-zone"
                type="text"
                className="form-input"
                placeholder={currentLocation.city}
                value={form.zoneName}
                onChange={(e) => setForm({ ...form, zoneName: e.target.value })}
              />
            </div>
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="rep-location">
              Street or landmark *
            </label>
            <input
              id="rep-location"
              type="text"
              className="form-input"
              placeholder="e.g. Near Community Park South Gate"
              value={form.locationDetail}
              aria-required="true"
              aria-invalid={Boolean(formError)}
              aria-describedby={formError ? 'rep-form-error' : undefined}
              onChange={(e) => setForm({ ...form, locationDetail: e.target.value })}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="rep-note">
              What are you noticing? *
            </label>
            <textarea
              id="rep-note"
              rows={3}
              className="form-textarea"
              placeholder="e.g. Heavy dry leaf burning smoke drifting across the lane."
              value={form.note}
              aria-required="true"
              aria-invalid={Boolean(formError)}
              aria-describedby={formError ? 'rep-form-error' : undefined}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
            />
          </div>

          {formError && (
            <div
              id="rep-form-error"
              role="alert"
              style={{ fontSize: 12.5, color: 'var(--status-unhealthy)', fontWeight: 600 }}
            >
              {formError}
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setReportModalOpen(false)}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Post report
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
