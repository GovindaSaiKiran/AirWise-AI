import { useState } from 'react';
import { Pencil, Plus, Sparkles, Trash2, Users } from 'lucide-react';
import { useAirWiseStore } from '../hooks/useAirWiseStore';
import { CategoryIcon } from '../components/IconResolver';
import { FamilyMemberModal } from '../components/FamilyMemberModal';

const EMPTY_FORM = {
  id: null,
  name: '',
  age: '',
  occupation: '',
  commute: 'Public transport',
  outdoorActivity: '',
  preferences: '',
};

/**
 * Household Family Profiles page for configuring personalized pollution recommendations.
 */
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

      <FamilyMemberModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        form={form}
        formError={formError}
        onFormChange={setForm}
        onSubmit={handleSubmit}
      />
    </div>
  );
}
