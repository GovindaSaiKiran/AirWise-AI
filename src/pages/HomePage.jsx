import { Link } from 'react-router-dom';
import { ArrowRight, Plus, RefreshCw, Sparkles, Users } from 'lucide-react';
import { useAirWiseStore } from '../hooks/useAirWiseStore';
import { AqiOverviewCard } from '../components/AqiOverviewCard';
import { ConditionsCard } from '../components/ConditionsCard';
import { BestWindowCard } from '../components/BestWindowCard';
import { FamilyPlanCard } from '../components/FamilyPlanCard';
import { HackCard } from '../components/HackCard';
import { HomeImpactCard } from '../components/HomeImpactCard';

function formatFamilySubtitle(memberCount) {
  if (memberCount === 0) {
    return 'Add family profiles to generate AI recommendations grounded in live conditions';
  }
  const suffix = memberCount > 1 ? 's' : '';
  return `AI Recommendation · Generated from current conditions for ${memberCount} member${suffix}`;
}

function HomeFamilySection({
  familyMembers,
  airQuality,
  isGeneratingPlan,
  planError,
  onRefreshPlan,
  onToggleAdopted,
}) {
  const hasFamily = familyMembers.length > 0;
  return (
    <section className="section-block" aria-labelledby="family-plan-heading">
      <div className="section-header">
        <div>
          <h2 id="family-plan-heading" className="section-title">
            Today’s Family Plan
          </h2>
          <p className="section-subtitle flex-row-center gap-6">
            <Sparkles size={14} color="var(--brand-primary)" aria-hidden="true" />
            <span>{formatFamilySubtitle(familyMembers.length)}</span>
          </p>
        </div>
        <div className="flex-row-wrap gap-8">
          {hasFamily && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onRefreshPlan}
              disabled={isGeneratingPlan || !airQuality}
            >
              <RefreshCw size={14} className={isGeneratingPlan ? 'spin-icon' : ''} aria-hidden="true" />
              <span>{isGeneratingPlan ? 'Updating plan…' : 'Refresh AI plan'}</span>
            </button>
          )}
          <Link to="/family" className="btn btn-primary btn-sm">
            <Plus size={14} aria-hidden="true" />
            <span>{hasFamily ? 'Manage family' : 'Add family member'}</span>
          </Link>
        </div>
      </div>

      {planError && (
        <div role="alert" className="card alert-banner-error">
          {planError}
        </div>
      )}

      {familyMembers.length === 0 ? (
        <div className="card empty-state-card">
          <div className="icon-chip-soft" aria-hidden="true">
            <Users size={24} />
          </div>
          <div>
            <h3 className="card-title-lg">No family profiles added yet</h3>
            <p className="text-secondary-lg mt-4" style={{ maxWidth: 440, lineHeight: 1.45 }}>
              Add your family members with their commute methods and sensitivities. AirWise AI
              will evaluate current real-time pollution readings to recommend targeted daily habits.
            </p>
          </div>
          <Link to="/family" className="btn btn-primary mt-6">
            <Plus size={16} aria-hidden="true" />
            <span>Add your first family member</span>
          </Link>
        </div>
      ) : (
        <div className="family-grid">
          {familyMembers.map((member) => (
            <FamilyPlanCard key={member.id} member={member} onToggleAdopted={onToggleAdopted} />
          ))}
        </div>
      )}
    </section>
  );
}

/**
 * Primary AirWise overview dashboard combining live AQI, weather, family guidance, hacks, and swaps.
 */
export function HomePage() {
  const {
    currentLocation,
    airQuality,
    weather,
    isLoadingConditions,
    conditionsError,
    familyMembers,
    indoorHacks,
    appliedHackIds,
    isGeneratingPlan,
    planError,
    refreshConditions,
    refreshAiFamilyPlan,
    toggleFamilyAdopted,
    toggleHackApplied,
  } = useAirWiseStore();

  const featuredHacks = indoorHacks.filter((h) => h.featuredOnHome);

  return (
    <div className="page-enter">
      <div className="hero-grid">
        <AqiOverviewCard
          airQuality={airQuality}
          location={currentLocation}
          isLoading={isLoadingConditions}
          error={conditionsError}
          onRefresh={refreshConditions}
        />

        <div className="hero-right-stack">
          <ConditionsCard
            weather={weather}
            airQuality={airQuality}
            isLoading={isLoadingConditions}
            error={conditionsError}
          />
          <BestWindowCard bestWindow={airQuality?.bestWindow} isLoading={isLoadingConditions} />
        </div>
      </div>

      <HomeFamilySection
        familyMembers={familyMembers}
        airQuality={airQuality}
        isGeneratingPlan={isGeneratingPlan}
        planError={planError}
        onRefreshPlan={refreshAiFamilyPlan}
        onToggleAdopted={toggleFamilyAdopted}
      />

      <section className="section-block" aria-labelledby="indoor-hacks-heading">
        <div className="section-header">
          <div>
            <h2 id="indoor-hacks-heading" className="section-title">
              Indoor Air Quality Hacks
            </h2>
            <p className="section-subtitle">
              Quick, low-cost ways to keep your home air cleaner today.
            </p>
          </div>
          <Link to="/indoor-hacks" className="btn btn-ghost">
            <span>View all hacks</span>
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>

        <div className="hacks-grid">
          {featuredHacks.map((hack) => (
            <HackCard
              key={hack.id}
              hack={hack}
              isApplied={appliedHackIds.includes(hack.id)}
              onToggleApplied={toggleHackApplied}
            />
          ))}
        </div>
      </section>

      <HomeImpactCard />
    </div>
  );
}
