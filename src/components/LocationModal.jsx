import { Compass, MapPin, RefreshCw, Search } from 'lucide-react';
import { Modal } from './Modal';

function getResultsAnnouncement(searchingCity, count) {
  if (searchingCity) return 'Searching locations…';
  if (count === 0) return '';
  return `${count} matching location${count === 1 ? '' : 's'} found.`;
}

/**
 * Accessible modal for searching cities or triggering browser GPS geolocation.
 * @param {object} props - LocationModal component props.
 * @returns {import('react').ReactElement} Location picker modal.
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
  const announcement = getResultsAnnouncement(searchingCity, cityResults.length);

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

      <div className="sr-only" aria-live="polite">
        {announcement}
      </div>

      {searchError && (
        <div role="alert" className="form-error-msg fw-500 mb-12">
          {searchError}
        </div>
      )}

      {cityResults.length > 0 && (
        <div className="mb-14">
          <div className="family-meta-label mb-6">MATCHING LOCATIONS</div>
          <ul className="location-results-list" aria-label="Matching locations">
            {cityResults.map((r, i) => (
              <li key={r.id || `${r.latitude}-${r.longitude}-${i}`}>
                <button
                  type="button"
                  onClick={() => onPickLocation(r)}
                  className="location-result-btn w-full"
                >
                  <div>
                    <div className="notif-title">{r.city}</div>
                    <div className="text-muted-sm">{r.formatted}</div>
                  </div>
                  <MapPin size={15} color="var(--brand-primary)" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Modal>
  );
}
