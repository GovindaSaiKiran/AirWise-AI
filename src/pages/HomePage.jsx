import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Plus, RefreshCw, Sparkles, Users } from 'lucide-react';
import { useAirWiseStore } from '../hooks/useAirWiseStore';
import { homeImpactComparison } from '../data/impact';
import { AqiOverviewCard } from '../components/AqiOverviewCard';
import { ConditionsCard } from '../components/ConditionsCard';
import { BestWindowCard } from '../components/BestWindowCard';
import { FamilyPlanCard } from '../components/FamilyPlanCard';
import { HackCard } from '../components/HackCard';
import { TransportIcon } from '../components/IconResolver';

function formatFamilySubtitle(memberCount) {
  if (memberCount === 0) {
    return 'Add family profiles to generate AI recommendations grounded in live conditions';
  }
  const suffix = memberCount > 1 ? 's' : '';
  return `AI Recommendation · Generated from current conditions for ${memberCount} member${suffix}`;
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
  const hasFamily = familyMembers.length > 0;

  return (
    <div className="page-enter">
      {/* Hero Grid: AQI Card + Conditions + Best Window */}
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
          <BestWindowCard
            bestWindow={airQuality?.bestWindow}
            isLoading={isLoadingConditions}
          />
        </div>
      </div>

      {/* Today's Family Plan */}
      <section className="section-block" aria-labelledby="family-plan-heading">
        <div className="section-header">
          <div>
            <h2 id="family-plan-heading" className="section-title">
              Today’s Family Plan
            </h2>
            <p className="section-subtitle" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Sparkles size={14} color="#0F766E" aria-hidden="true" />
              <span>{formatFamilySubtitle(familyMembers.length)}</span>
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {hasFamily && (
              <button
                type="button"
                className="btn btn-secondary"
                style={{ fontSize: 13 }}
                onClick={refreshAiFamilyPlan}
                disabled={isGeneratingPlan || !airQuality}
              >
                <RefreshCw size={14} className={isGeneratingPlan ? 'spin-icon' : ''} />
                <span>{isGeneratingPlan ? 'Updating plan…' : 'Refresh AI plan'}</span>
              </button>
            )}
            <Link to="/family" className="btn btn-primary" style={{ fontSize: 13 }}>
              <Plus size={14} />
              <span>{hasFamily ? 'Manage family' : 'Add family member'}</span>
            </Link>
          </div>
        </div>

        {planError && (
          <div
            role="alert"
            className="card"
            style={{
              marginBottom: 12,
              padding: '10px 14px',
              backgroundColor: 'var(--status-unhealthy-bg)',
              borderColor: 'var(--status-unhealthy-border)',
              color: 'var(--status-unhealthy)',
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            {planError}
          </div>
        )}

        {familyMembers.length === 0 ? (
          <div
            className="card"
            style={{
              padding: '36px 24px',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 12,
            }}
          >
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 14,
                backgroundColor: 'var(--brand-soft)',
                color: 'var(--brand-primary)',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <Users size={24} />
            </div>
            <div>
              <h3 style={{ fontSize: 17, fontWeight: 700 }}>No family profiles added yet</h3>
              <p
                style={{
                  fontSize: 13.5,
                  color: 'var(--text-secondary)',
                  maxWidth: 440,
                  marginTop: 4,
                  lineHeight: 1.45,
                }}
              >
                Add your family members with their commute methods and sensitivities. AirWise AI
                will evaluate current real-time pollution readings to recommend targeted daily habits.
              </p>
            </div>
            <Link to="/family" className="btn btn-primary" style={{ marginTop: 6 }}>
              <Plus size={16} />
              <span>Add your first family member</span>
            </Link>
          </div>
        ) : (
          <div className="family-grid">
            {familyMembers.map((member) => (
              <FamilyPlanCard
                key={member.id}
                member={member}
                onToggleAdopted={toggleFamilyAdopted}
              />
            ))}
          </div>
        )}
      </section>

      {/* Indoor Air Quality Hacks */}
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
          <Link to="/indoor-hacks" className="btn btn-ghost" style={{ fontSize: 13.5 }}>
            <span>View all hacks</span>
            <ArrowRight size={15} />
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

      {/* Your Impact Today */}
      <section className="section-block" aria-labelledby="impact-today-heading">
        <div className="section-header">
          <div>
            <h2 id="impact-today-heading" className="section-title">
              Your Impact Today
            </h2>
            <p className="section-subtitle">
              Estimated qualitative impact based on routine &amp; transport assumptions.
            </p>
          </div>
          <Link to="/impact" className="btn btn-secondary" style={{ fontSize: 13 }}>
            <span>Explore all swaps</span>
            <ArrowRight size={14} />
          </Link>
        </div>

        <div className="card">
          <div className="impact-compare-grid">
            <div className="impact-side">
              <div className="impact-side-label">{homeImpactComparison.routine.label}</div>
              <div className="impact-side-main">
                <TransportIcon iconKey={homeImpactComparison.routine.iconKey} size={20} />
                <span>{homeImpactComparison.routine.mode}</span>
              </div>
              <div className="impact-side-sub">{homeImpactComparison.routine.detail}</div>
            </div>

            <div className="impact-arrow-wrap" aria-hidden="true">
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 999,
                  backgroundColor: 'var(--brand-soft)',
                  color: 'var(--brand-primary)',
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                <ArrowRight size={18} />
              </div>
            </div>

            <div className="impact-side alternative">
              <div className="impact-side-label">{homeImpactComparison.alternative.label}</div>
              <div className="impact-side-main" style={{ color: '#14532D' }}>
                <TransportIcon iconKey={homeImpactComparison.alternative.iconKey} size={20} />
                <span>{homeImpactComparison.alternative.mode}</span>
              </div>
              <div className="impact-side-sub" style={{ color: '#166534' }}>
                {homeImpactComparison.alternative.detail}
              </div>
            </div>
          </div>

          <div className="impact-outcomes-row">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {homeImpactComparison.outcomes.map((outcome) => (
                <span
                  key={outcome}
                  className="badge"
                  style={{
                    backgroundColor: 'var(--status-good-bg)',
                    color: '#14532D',
                    border: '1px solid var(--status-good-border)',
                  }}
                >
                  <CheckCircle2 size={13} />
                  <span>{outcome}</span>
                </span>
              ))}
            </div>
            <span style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
              {homeImpactComparison.disclaimer}
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
