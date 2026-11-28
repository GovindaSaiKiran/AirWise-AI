import { Compass, MapPin, RefreshCw, Search } from 'lucide-react';
import { Modal } from './Modal';

export function LocationModal({
  isOpen,
  onClose,
  cityQuery,
  onCityQueryChange,
  onSearchSubmit,
  onUseBrowserLocation,
  onPickLocation,
  searchingCity,
  geolocating,
  searchError,
  cityResults,
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Select Location"
      subtitle="Search any city or address to stream real-time air quality & weather."
    >
      <button
        type="button"
        className="btn btn-secondary"
        style={{ width: '100%', marginBottom: 14, justifyContent: 'center' }}
        onClick={onUseBrowserLocation}
        disabled={geolocating}
      >
        {geolocating ? (
          <RefreshCw size={15} className="spin-icon" aria-hidden="true" />
        ) : (
          <Compass size={15} color="#0F766E" aria-hidden="true" />
        )}
        <span>{geolocating ? 'Detecting current GPS location…' : 'Use current location (GPS)'}</span>
      </button>

      <form onSubmit={onSearchSubmit} style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
        <div style={{ position: 'relative', flex: 1 }}>
          <label htmlFor="location-search-input" className="sr-only">
            Search any city, neighborhood, or postal code
          </label>
          <Search
            size={15}
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: 11,
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-muted)',
            }}
          />
          <input
            id="location-search-input"
            data-autofocus="true"
            type="text"
            className="form-input"
            style={{ paddingLeft: 34 }}
            placeholder="Search any city, neighborhood, or postal code"
            value={cityQuery}
            onChange={(e) => onCityQueryChange(e.target.value)}
          />
        </div>
        <button type="submit" className="btn btn-primary" disabled={searchingCity || !cityQuery.trim()}>
          {searchingCity ? 'Searching…' : 'Search'}
        </button>
      </form>

      {searchError && (
        <div role="alert" style={{ fontSize: 12.5, color: 'var(--status-unhealthy)', marginBottom: 12 }}>
          {searchError}
        </div>
      )}

      {cityResults.length > 0 && (
        <div style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 6 }}>
            MATCHING LOCATIONS
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 220, overflowY: 'auto' }}>
            {cityResults.map((r, i) => (
              <button
                key={r.id || `${r.latitude}-${r.longitude}-${i}`}
                type="button"
                onClick={() => onPickLocation(r)}
                style={{
                  textAlign: 'left',
                  padding: '9px 12px',
                  borderRadius: 10,
                  border: '1px solid var(--border-subtle)',
                  backgroundColor: 'var(--bg-surface-muted)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                }}
              >
                <div>
                  <div style={{ fontWeight: 600, fontSize: 13.5 }}>{r.city}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{r.formatted}</div>
                </div>
                <MapPin size={15} color="#0F766E" aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>
      )}
    </Modal>
  );
}
