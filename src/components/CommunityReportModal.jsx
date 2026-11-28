import { Modal } from './Modal';
import { reportTypes } from '../data/community';

function ReportLocationFields({ city, form, formError, onFormChange }) {
  return (
    <>
      <div className="form-row-2">
        <div className="form-field">
          <label className="form-label" htmlFor="rep-type">
            Issue type
          </label>
          <select
            id="rep-type"
            className="form-select"
            value={form.typeId}
            onChange={(e) => onFormChange({ ...form, typeId: e.target.value })}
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
            placeholder={city}
            value={form.zoneName}
            onChange={(e) => onFormChange({ ...form, zoneName: e.target.value })}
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
          onChange={(e) => onFormChange({ ...form, locationDetail: e.target.value })}
        />
      </div>
    </>
  );
}

/**
 * Accessible modal form for submitting local pollution field observations.
 * @param {object} props
 */
export function CommunityReportModal({
  isOpen,
  onClose,
  city,
  form,
  formError,
  onFormChange,
  onSubmit,
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Submit a community report"
      subtitle={`Alert residents in ${city} to localized smoke, dust, or traffic hotspots.`}
    >
      <form className="form-grid" onSubmit={onSubmit}>
        <ReportLocationFields city={city} form={form} formError={formError} onFormChange={onFormChange} />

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
            onChange={(e) => onFormChange({ ...form, note: e.target.value })}
          />
        </div>

        {formError && (
          <div id="rep-form-error" role="alert" className="form-error-msg">
            {formError}
          </div>
        )}

        <div className="flex-end-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            Post report
          </button>
        </div>
      </form>
    </Modal>
  );
}
