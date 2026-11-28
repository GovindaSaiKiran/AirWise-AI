import { Modal } from './Modal';

/**
 * Accessible modal form for creating or editing a household family member profile.
 */
export function FamilyMemberModal({
  isOpen,
  onClose,
  form,
  formError,
  onFormChange,
  onSubmit,
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={form.id ? `Edit ${form.name}` : 'Add family member'}
      subtitle="AirWise personalizes daily guidance to this person’s routine."
    >
      <form className="form-grid" onSubmit={onSubmit}>
        <div className="form-row-2">
          <div className="form-field">
            <label className="form-label" htmlFor="fam-name">
              Name *
            </label>
            <input
              id="fam-name"
              type="text"
              className="form-input"
              placeholder="e.g. Sarah"
              value={form.name}
              aria-required="true"
              aria-invalid={Boolean(formError)}
              aria-describedby={formError ? 'fam-form-error' : undefined}
              onChange={(e) => onFormChange({ ...form, name: e.target.value })}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="fam-age">
              Age
            </label>
            <input
              id="fam-age"
              type="number"
              min="1"
              max="110"
              className="form-input"
              placeholder="e.g. 35"
              value={form.age}
              onChange={(e) => onFormChange({ ...form, age: e.target.value })}
            />
          </div>
        </div>

        <div className="form-row-2">
          <div className="form-field">
            <label className="form-label" htmlFor="fam-occupation">
              Occupation / Role
            </label>
            <input
              id="fam-occupation"
              type="text"
              className="form-input"
              placeholder="e.g. Software Engineer / Student"
              value={form.occupation}
              onChange={(e) => onFormChange({ ...form, occupation: e.target.value })}
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="fam-commute">
              Commute
            </label>
            <select
              id="fam-commute"
              className="form-select"
              value={form.commute}
              onChange={(e) => onFormChange({ ...form, commute: e.target.value })}
            >
              <option value="Bike">Bike / Two-wheeler</option>
              <option value="Public transport">Public transport / Bus</option>
              <option value="Metro">Metro train</option>
              <option value="Car">Car</option>
              <option value="School bus">School bus</option>
              <option value="Walk">Walk</option>
              <option value="None">None (Work from home)</option>
            </select>
          </div>
        </div>

        <div className="form-field">
          <label className="form-label" htmlFor="fam-activity">
            Outdoor activity
          </label>
          <input
            id="fam-activity"
            type="text"
            className="form-input"
            placeholder="e.g. Morning 5km jog, evening walk, playground"
            value={form.outdoorActivity}
            onChange={(e) => onFormChange({ ...form, outdoorActivity: e.target.value })}
          />
        </div>

        <div className="form-field">
          <label className="form-label" htmlFor="fam-pref">
            Preferences & health notes
          </label>
          <textarea
            id="fam-pref"
            rows={2}
            className="form-textarea"
            placeholder="e.g. Mild winter asthma, sensitive to roadside dust, open to metro"
            value={form.preferences}
            onChange={(e) => onFormChange({ ...form, preferences: e.target.value })}
          />
        </div>

        {formError && (
          <div
            id="fam-form-error"
            role="alert"
            style={{ fontSize: 12.5, color: 'var(--status-unhealthy)', fontWeight: 600 }}
          >
            {formError}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 4 }}>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            {form.id ? 'Save changes' : 'Save & generate guidance'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
