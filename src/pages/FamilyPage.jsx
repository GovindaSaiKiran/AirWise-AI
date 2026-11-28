import { useState } from 'react';
import { Pencil, Plus, Sparkles, Trash2, Users } from 'lucide-react';
import { useAirWiseStore } from '../hooks/useAirWiseStore';
import { Modal } from '../components/Modal';
import { CategoryIcon } from '../components/IconResolver';

const EMPTY_FORM = {
  id: null,
  name: '',
  age: '',
  occupation: '',
  commute: 'Public transport',
  outdoorActivity: '',
  preferences: '',
};

export function FamilyPage() {
  const {
    currentLocation,
    familyMembers,
    saveFamilyMember,
    removeFamilyMember,
    airQuality,
    isGeneratingPlan,
    planError,
    refreshAiFamilyPlan,
  } = useAirWiseStore();
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');

  const openCreateModal = () => {
    setForm(EMPTY_FORM);
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (member) => {
    setForm({
      id: member.id,
      name: member.name,
      age: String(member.age),
      occupation: member.occupation,
      commute: member.commute,
      outdoorActivity: member.outdoorActivity,
      preferences: member.preferences,
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setFormError('Please enter a name for this family member.');
      return;
    }
    await saveFamilyMember(form);
    setModalOpen(false);
  };

  return (
    <div className="page-enter">
      <div className="section-header" style={{ marginTop: 4 }}>
        <div>
          <span
            className="badge"
            style={{
              backgroundColor: 'var(--brand-soft)',
              color: 'var(--brand-primary)',
              marginBottom: 8,
            }}
          >
            <Sparkles size={13} aria-hidden="true" />
            <span>
              AI Copilot Active · {currentLocation?.city || 'Local'} ·{' '}
              {airQuality ? `AQI ${airQuality.aqi}` : 'Loading live AQI…'}
            </span>
          </span>
          <p className="section-subtitle">
            Add your family members below. AirWise AI analyzes today’s live pollution levels for their exact routines.
          </p>
        </div>

        <button type="button" className="btn btn-primary" onClick={openCreateModal}>
          <Plus size={16} aria-hidden="true" />
          <span>Add family member</span>
        </button>
      </div>

      {planError && (
        <div
          role="alert"
          className="card"
          style={{
            marginBottom: 14,
            padding: '10px 14px',
            backgroundColor: 'var(--status-unhealthy-bg)',
            borderColor: 'var(--status-unhealthy-border)',
            color: 'var(--status-unhealthy)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          <span>{planError}</span>
          <button
            type="button"
            className="btn btn-secondary"
            style={{ fontSize: 12.5, padding: '5px 10px' }}
            onClick={refreshAiFamilyPlan}
            disabled={isGeneratingPlan || !airQuality}
          >
            Retry
          </button>
        </div>
      )}

      {familyMembers.length === 0 ? (
        <div
          className="card"
          style={{
            padding: '48px 24px',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <div
            style={{
              width: 54,
              height: 54,
              borderRadius: 16,
              backgroundColor: 'var(--brand-soft)',
              color: 'var(--brand-primary)',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <Users size={28} />
          </div>
          <div>
            <h3 style={{ fontSize: 18, fontWeight: 700 }}>Your family directory is empty</h3>
            <p
              style={{
                fontSize: 13.5,
                color: 'var(--text-secondary)',
                maxWidth: 440,
                marginTop: 4,
                lineHeight: 1.45,
              }}
            >
              Add yourself, parents, children, or elderly family members. AirWise evaluates their age, daily travel method, and health preferences to deliver personalized guidance.
            </p>
          </div>
          <button type="button" className="btn btn-primary" onClick={openCreateModal} style={{ marginTop: 6 }}>
            <Plus size={16} />
            <span>Add family member</span>
          </button>
        </div>
      ) : (
        <div className="family-grid">
          {familyMembers.map((member) => (
            <article key={member.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="family-card-head">
                <div className="family-person">
                  <div
                    className="family-avatar"
                    style={{
                      backgroundColor: member.avatarBg || '#CCFBF1',
                      color: member.avatarColor || '#0F766E',
                    }}
                  >
                    {member.name.slice(0, 1).toUpperCase()}
                  </div>
                  <div>
                    <h2 style={{ fontSize: 16.5, fontWeight: 700 }}>{member.name}</h2>
                    <div className="family-profile-line">
                      Age {member.age} · {member.occupation}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <div className="category-icon-chip" title={member.category || 'general'}>
                    <CategoryIcon category={member.category || 'home'} size={15} />
                  </div>
                  <button
                    type="button"
                    className="icon-btn"
                    style={{ width: 36, height: 36 }}
                    onClick={() => openEditModal(member)}
                    aria-label={`Edit ${member.name}`}
                  >
                    <Pencil size={14} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    style={{ width: 36, height: 36 }}
                    onClick={() => removeFamilyMember(member.id)}
                    aria-label={`Remove ${member.name}`}
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                  gap: 8,
                  fontSize: 12.5,
                }}
              >
                <div className="expand-drawer" style={{ padding: '8px 10px' }}>
                  <span style={{ color: 'var(--text-muted)', fontSize: 11, fontWeight: 600 }}>COMMUTE</span>
                  <strong style={{ color: 'var(--text-primary)' }}>{member.commute || 'None'}</strong>
                </div>
                <div className="expand-drawer" style={{ padding: '8px 10px' }}>
                  <span style={{ color: 'var(--text-muted)', fontSize: 11, fontWeight: 600 }}>OUTDOOR ACTIVITY</span>
                  <strong style={{ color: 'var(--text-primary)' }}>
                    {member.outdoorActivity || 'General'}
                  </strong>
                </div>
              </div>

              <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                <strong style={{ color: 'var(--text-primary)' }}>Preferences:</strong>{' '}
                {member.preferences || 'Standard indoor and outdoor comfort'}
              </div>

              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 10,
                  backgroundColor: 'var(--brand-soft)',
                  border: '1px solid var(--brand-soft-border)',
                  fontSize: 13,
                }}
              >
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--brand-primary)', textTransform: 'uppercase' }}>
                  {isGeneratingPlan ? 'Updating guidance…' : 'Today’s AI Guidance'}
                </div>
                <div style={{ marginTop: 3, fontWeight: 600, color: 'var(--text-primary)' }}>
                  {member.recommendation}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={form.id ? `Edit ${form.name}` : 'Add family member'}
        subtitle="AirWise personalizes daily guidance to this person’s routine."
      >
        <form className="form-grid" onSubmit={handleSubmit}>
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
                onChange={(e) => setForm({ ...form, name: e.target.value })}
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
                onChange={(e) => setForm({ ...form, age: e.target.value })}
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
                onChange={(e) => setForm({ ...form, occupation: e.target.value })}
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
                onChange={(e) => setForm({ ...form, commute: e.target.value })}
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
              onChange={(e) => setForm({ ...form, outdoorActivity: e.target.value })}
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
              onChange={(e) => setForm({ ...form, preferences: e.target.value })}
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
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              {form.id ? 'Save changes' : 'Save & generate guidance'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
