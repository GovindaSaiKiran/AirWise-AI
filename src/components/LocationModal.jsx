import { Compass, MapPin, RefreshCw, Search } from 'lucide-react';
import { Modal } from './Modal';

/**
 * Accessible modal for searching cities or triggering browser GPS geolocation.
 * @param {object} props
 */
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
        className="btn btn-secondary w-full mb-14"
        style={{ justifyContent: 'center' }}
        onClick={onUseBrowserLocation}
        disabled={geolocating}
      >
        {geolocating ? (
          <RefreshCw size={15} className="spin-icon" aria-hidden="true" />
        ) : (
          <Compass size={15} color="var(--brand-primary)" aria-hidden="true" />
        )}
        <span>{geolocating ? 'Detecting current GPS location…' : 'Use current location (GPS)'}</span>
      </button>

      <form onSubmit={onSearchSubmit} className="flex-row-center gap-8 mb-14">
        <div className="search-input-wrap">
          <label htmlFor="location-search-input" className="sr-only">
            Search any city, neighborhood, or postal code
          </label>
          <Search size={15} className="search-input-icon" aria-hidden="true" />
          <input
            id="location-search-input"
            data-autofocus="true"
            type="text"
            className="form-input form-input-with-icon"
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
        <div role="alert" className="form-error-msg mb-12" style={{ fontWeight: 500 }}>
          {searchError}
        </div>
      )}

      {cityResults.length > 0 && (
        <div className="mb-14">
          <div className="family-meta-label mb-6">MATCHING LOCATIONS</div>
          <div className="location-results-list">
            {cityResults.map((r, i) => (
              <button
                key={r.id || `${r.latitude}-${r.longitude}-${i}`}
                type="button"
                onClick={() => onPickLocation(r)}
                className="location-result-btn"
              >
                <div>
                  <div className="notif-title">{r.city}</div>
                  <div className="text-muted-sm">{r.formatted}</div>
                </div>
                <MapPin size={15} color="var(--brand-primary)" aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>
      )}
    </Modal>
  );
}
