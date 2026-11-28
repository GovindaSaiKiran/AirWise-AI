import { useMemo, useState } from 'react';
import 'leaflet/dist/leaflet.css';
import { AlertCircle, MapPin, Plus, ThumbsUp } from 'lucide-react';
import { reportTypes } from '../data/community';
import { useAirWiseStore } from '../hooks/useAirWiseStore';
import { ReportTypeIcon } from '../components/IconResolver';
import { CommunityMap } from '../components/CommunityMap';
import { CommunityReportModal } from '../components/CommunityReportModal';

/**
 * Community Air Watch page displaying hyperlocal monitoring zones and browser-local field notes.
 */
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

  const filteredReports = useMemo(() => {
    return selectedTypeFilter === 'all'
      ? communityReports
      : communityReports.filter((r) => r.typeId === selectedTypeFilter);
  }, [communityReports, selectedTypeFilter]);

  const openReportModal = (coords = null) => {
    const baseZone = selectedZone || {};
    const lat = coords ? coords.lat : baseZone.lat ?? currentLocation.latitude;
    const lon = coords ? coords.lng : baseZone.lon ?? currentLocation.longitude;
    setForm({
      typeId: reportTypes[0].id,
      zoneName: baseZone.subtitle || currentLocation.city,
      locationDetail: coords ? `Pinned spot (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)})` : '',
      note: '',
      latitude: lat,
      longitude: lon,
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
          <CommunityMap
            currentLocation={currentLocation}
            communityZones={communityZones}
            communityReports={communityReports}
            selectedZone={selectedZone}
            isLoadingZones={isLoadingZones}
            onSelectZone={setSelectedZoneId}
            onMapClick={openReportModal}
          />
        )}
      </section>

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

      <CommunityReportModal
        isOpen={reportModalOpen}
        onClose={() => setReportModalOpen(false)}
        city={currentLocation.city}
        form={form}
        formError={formError}
        onFormChange={setForm}
        onSubmit={handleReportSubmit}
      />
    </div>
  );
}
