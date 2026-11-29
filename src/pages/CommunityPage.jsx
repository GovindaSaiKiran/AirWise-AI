import { useMemo, useState } from 'react';
import 'leaflet/dist/leaflet.css';
import { Plus } from 'lucide-react';
import { reportTypes } from '../data/community';
import { useAirWiseStore } from '../hooks/useAirWiseStore';
import { CommunityMap } from '../components/CommunityMap';
import { CommunityReportCard } from '../components/CommunityReportCard';
import { CommunityReportModal } from '../components/CommunityReportModal';
import { EmptyStateCard, ErrorState } from '../components/StatusState';

function FieldNotesBody({ communityReports, filteredReports, onSelectFilter, onOpenReport, onConfirm }) {
  if (communityReports.length === 0) {
    return (
      <EmptyStateCard
        icon={<Plus size={22} />}
        title="No community reports yet"
        description="Notice waste burning, heavy construction dust, or dense traffic plumes? Click anywhere on the map or use the button below to alert neighbors."
        action={
          <button type="button" className="btn btn-primary mt-6" onClick={() => onOpenReport(null)}>
            <Plus size={15} aria-hidden="true" />
            <span>Submit report</span>
          </button>
        }
      />
    );
  }
  if (filteredReports.length === 0) {
    return (
      <div className="card status-state-panel" role="status">
        <div>No community reports match this category filter.</div>
        <button type="button" className="btn btn-secondary btn-sm mt-12" onClick={() => onSelectFilter('all')}>
          Show all reports
        </button>
      </div>
    );
  }
  return (
    <div className="hacks-grid">
      {filteredReports.map((report) => (
        <CommunityReportCard key={report.id} report={report} onConfirm={onConfirm} />
      ))}
    </div>
  );
}

function FieldNotesSection({
  city, communityReports, filteredReports, selectedTypeFilter, onSelectFilter, onOpenReport, onConfirm,
}) {
  return (
    <section className="section-block" aria-labelledby="community-reports-heading">
      <div className="section-header">
        <div>
          <h2 id="community-reports-heading" className="section-title">Local Field Notes</h2>
          <p className="section-subtitle">
            Your browser-saved smoke, dust, and traffic observations for {city} (stored locally on this device).
          </p>
        </div>

        {communityReports.length > 0 && (
          <div className="filter-pills" role="group" aria-label="Filter community reports">
            <button
              type="button"
              className={`filter-pill ${selectedTypeFilter === 'all' ? 'active' : ''}`}
              aria-pressed={selectedTypeFilter === 'all'}
              onClick={() => onSelectFilter('all')}
            >
              All reports
            </button>
            {reportTypes.map((type) => (
              <button
                key={type.id}
                type="button"
                className={`filter-pill ${selectedTypeFilter === type.id ? 'active' : ''}`}
                aria-pressed={selectedTypeFilter === type.id}
                onClick={() => onSelectFilter(type.id)}
              >
                {type.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <FieldNotesBody
        communityReports={communityReports}
        filteredReports={filteredReports}
        onSelectFilter={onSelectFilter}
        onOpenReport={onOpenReport}
        onConfirm={onConfirm}
      />
    </section>
  );
}

function useReportModalForm({ currentLocation, selectedZone, addCommunityReport }) {
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [formError, setFormError] = useState('');
  const [form, setForm] = useState({
    typeId: reportTypes[0].id,
    zoneName: currentLocation.city,
    locationDetail: '',
    note: '',
    latitude: null,
    longitude: null,
  });

  const openReportModal = (coords = null) => {
    const baseZone = selectedZone || {};
    setForm({
      typeId: reportTypes[0].id,
      zoneName: baseZone.subtitle || currentLocation.city,
      locationDetail: coords ? `Pinned spot (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)})` : '',
      note: '',
      latitude: coords ? coords.lat : baseZone.lat ?? currentLocation.latitude,
      longitude: coords ? coords.lng : baseZone.lon ?? currentLocation.longitude,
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
      ...form,
      zoneName: form.zoneName || currentLocation.city,
      latitude: form.latitude || selectedZone?.lat || currentLocation.latitude,
      longitude: form.longitude || selectedZone?.lon || currentLocation.longitude,
    });
    setFormError('');
    setReportModalOpen(false);
  };

  return { reportModalOpen, setReportModalOpen, form, setForm, formError, openReportModal, handleReportSubmit };
}

/**
 * Community Air Watch page displaying hyperlocal monitoring zones and browser-local field notes.
 * @returns {import('react').ReactElement} Community air map and field notes page.
 */
export function CommunityPage() {
  const {
    currentLocation, communityZones, isLoadingZones, zonesError,
    communityReports, addCommunityReport, toggleConfirmReport, refreshConditions,
  } = useAirWiseStore();

  const [selectedZoneId, setSelectedZoneId] = useState(null);
  const [selectedTypeFilter, setSelectedTypeFilter] = useState('all');

  const selectedZone = communityZones.find((z) => z.id === selectedZoneId) || communityZones[0] || null;
  const filteredReports = useMemo(
    () => (selectedTypeFilter === 'all' ? communityReports : communityReports.filter((r) => r.typeId === selectedTypeFilter)),
    [communityReports, selectedTypeFilter]
  );

  const modal = useReportModalForm({ currentLocation, selectedZone, addCommunityReport });

  return (
    <div className="page-enter">
      <section className="card mb-22" aria-label="Air Quality Around You">
        <div className="section-header mb-14">
          <div>
            <h2 className="section-title">Air Quality Around You</h2>
            <p className="section-subtitle">
              Live monitoring zones in {currentLocation.city}. Click a zone to inspect or click anywhere on the map to pin a report.
            </p>
          </div>
          <button type="button" className="btn btn-primary" onClick={() => modal.openReportModal(null)}>
            <Plus size={16} aria-hidden="true" />
            <span>Submit local report</span>
          </button>
        </div>

        {zonesError ? (
          <ErrorState message={zonesError} onRetry={refreshConditions} />
        ) : (
          <CommunityMap
            currentLocation={currentLocation}
            communityZones={communityZones}
            communityReports={communityReports}
            selectedZone={selectedZone}
            isLoadingZones={isLoadingZones}
            onSelectZone={setSelectedZoneId}
            onMapClick={modal.openReportModal}
          />
        )}
      </section>

      <FieldNotesSection
        city={currentLocation.city}
        communityReports={communityReports}
        filteredReports={filteredReports}
        selectedTypeFilter={selectedTypeFilter}
        onSelectFilter={setSelectedTypeFilter}
        onOpenReport={modal.openReportModal}
        onConfirm={toggleConfirmReport}
      />

      <CommunityReportModal
        isOpen={modal.reportModalOpen}
        onClose={() => modal.setReportModalOpen(false)}
        city={currentLocation.city}
        form={modal.form}
        formError={modal.formError}
        onFormChange={modal.setForm}
        onSubmit={modal.handleReportSubmit}
      />
    </div>
  );
}
