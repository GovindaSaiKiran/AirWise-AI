import { useState } from 'react';
import { Plus, Sparkles, Users } from 'lucide-react';
import { useAirWiseStore } from '../hooks/useAirWiseStore';
import { FamilyDirectoryCard } from '../components/FamilyDirectoryCard';
import { FamilyMemberModal } from '../components/FamilyMemberModal';
import { EmptyStateCard } from '../components/StatusState';

const EMPTY_FORM = {
  id: null,
  name: '',
  age: '',
  occupation: '',
  commute: 'Public transport',
  outdoorActivity: '',
  preferences: '',
};

function toMemberFormState(member) {
  return {
    id: member.id,
    name: member.name,
    age: String(member.age),
    occupation: member.occupation,
    commute: member.commute,
    outdoorActivity: member.outdoorActivity,
    preferences: member.preferences,
  };
}

function FamilyPageHeader({ city, aqi, onAddMember }) {
  return (
    <div className="section-header mt-4">
      <div>
        <span className="badge badge-brand mb-8">
          <Sparkles size={13} aria-hidden="true" />
          <span>
            AI Copilot Active · {city || 'Local'} · {aqi != null ? `AQI ${aqi}` : 'Loading live AQI…'}
          </span>
        </span>
        <p className="section-subtitle">
          Add your family members below. AirWise AI analyzes today’s live pollution levels for their exact routines.
        </p>
      </div>

      <button type="button" className="btn btn-primary" onClick={onAddMember}>
        <Plus size={16} aria-hidden="true" />
        <span>Add family member</span>
      </button>
    </div>
  );
}

/**
 * Household Family Profiles page for configuring personalized pollution recommendations.
 * @returns {import('react').ReactElement} Family directory and CRUD modal view.
 */
export function FamilyPage() {
  const {
    currentLocation, familyMembers, saveFamilyMember, removeFamilyMember,
    airQuality, isGeneratingPlan, planError, refreshAiFamilyPlan,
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
    setForm(toMemberFormState(member));
    setFormError('');
    setModalOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setFormError('Please enter a name for this family member.');
      return;
    }
    saveFamilyMember(form);
    setModalOpen(false);
  };

  return (
    <div className="page-enter">
      <FamilyPageHeader city={currentLocation?.city} aqi={airQuality?.aqi} onAddMember={openCreateModal} />

      {planError && (
        <div role="alert" className="card alert-banner-error flex-row-between gap-10 mb-14">
          <span>{planError}</span>
          <button
            type="button"
            className="btn btn-secondary btn-retry-compact"
            onClick={refreshAiFamilyPlan}
            disabled={isGeneratingPlan || !airQuality}
          >
            Retry
          </button>
        </div>
      )}

      {familyMembers.length === 0 ? (
        <EmptyStateCard
          icon={<Users size={28} />}
          headingLevel="h2"
          titleClassName="card-title-xl"
          title="Your family directory is empty"
          description="Add yourself, parents, children, or elderly family members. AirWise evaluates their age, daily travel method, and health preferences to deliver personalized guidance."
          action={
            <button type="button" className="btn btn-primary mt-6" onClick={openCreateModal}>
              <Plus size={16} aria-hidden="true" />
              <span>Add family member</span>
            </button>
          }
        />
      ) : (
        <div className="family-grid">
          {familyMembers.map((member) => (
            <FamilyDirectoryCard
              key={member.id}
              member={member}
              isGeneratingPlan={isGeneratingPlan}
              onEdit={openEditModal}
              onRemove={removeFamilyMember}
            />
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
