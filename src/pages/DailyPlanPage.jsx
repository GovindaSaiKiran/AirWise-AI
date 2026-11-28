import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Clock, RefreshCw, SunMedium } from 'lucide-react';
import { useAirWiseStore } from '../hooks/useAirWiseStore';
import { getTimelineToneMeta } from '../utils/aqiHelpers';

function memberMatchesSlot(member, slot) {
  const categories = slot.relevantCategories || [];
  if (categories.length === 0) return true;

  const memberCategories = new Set(['home']);
  if (member.category) memberCategories.add(member.category);
  if (member.commute && member.commute !== 'None') memberCategories.add('commute');
  if (member.outdoorActivity) memberCategories.add('fitness');
  if (Number(member.age) >= 60) memberCategories.add('senior');

  return categories.some((c) => memberCategories.has(c));
}

export function DailyPlanPage() {
  const { currentLocation, airQuality, dailyTimeline, familyMembers, isLoadingConditions } =
    useAirWiseStore();
  const [selectedMemberId, setSelectedMemberId] = useState('All');
  const [expandedSlotId, setExpandedSlotId] = useState(null);

  const selectedMember = useMemo(
    () => familyMembers.find((m) => m.id === selectedMemberId) || null,
    [familyMembers, selectedMemberId]
  );

  const filteredSlots = useMemo(() => {
    if (!selectedMember) return dailyTimeline;
    const matched = dailyTimeline.filter((slot) => memberMatchesSlot(selectedMember, slot));
    return matched.length > 0 ? matched : dailyTimeline;
  }, [dailyTimeline, selectedMember]);

  return (
    <div className="page-enter">
      {/* Top Best Window Highlight */}
      <div
        className="card best-window-card"
        style={{
          marginBottom: 20,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 14,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span
            aria-hidden="true"
            style={{
              width: 40,
              height: 40,
              borderRadius: 10,
              backgroundColor: '#DCFCE7',
              color: '#15803D',
              display: 'grid',
              placeItems: 'center',
              flexShrink: 0,
            }}
          >
            <SunMedium size={20} />
          </span>
          <div>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#15803D', textTransform: 'uppercase' }}>
              Best Window Today · {currentLocation.city}
            </div>
            <div style={{ fontSize: 19, fontWeight: 800, color: '#14532D' }}>
              {airQuality?.bestWindow?.timeRange || (isLoadingConditions ? 'Calculating…' : 'Forecast updating')}
            </div>
          </div>
        </div>
        <p style={{ fontSize: 13.5, color: '#166534', maxWidth: 420 }}>
          {airQuality?.bestWindow?.why || 'Dispersion curve derived from live hourly particulate models.'}
        </p>
      </div>

      {/* Filter by family member */}
      <div className="section-header">
        <div>
          <h2 className="section-title">Day Timeline</h2>
          <p className="section-subtitle">
            Hour-by-hour exposure forecast computed from local atmospheric dispersion.
          </p>
        </div>

        {familyMembers.length > 0 && (
          <div className="filter-pills" role="group" aria-label="Filter timeline by family member">
            <button
              type="button"
              className={`filter-pill ${selectedMemberId === 'All' ? 'active' : ''}`}
              aria-pressed={selectedMemberId === 'All'}
              onClick={() => setSelectedMemberId('All')}
            >
              All family
            </button>
            {familyMembers.map((member) => (
              <button
                key={member.id}
                type="button"
                className={`filter-pill ${selectedMemberId === member.id ? 'active' : ''}`}
                aria-pressed={selectedMemberId === member.id}
                onClick={() => setSelectedMemberId(member.id)}
              >
                {member.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {isLoadingConditions && dailyTimeline.length === 0 ? (
        <div className="card" style={{ padding: '36px 0', textAlign: 'center', color: 'var(--text-muted)' }}>
          <RefreshCw size={24} className="spin-icon" style={{ margin: '0 auto 12px' }} aria-hidden="true" />
          <div>Loading daily forecast timeline for {currentLocation.city}…</div>
        </div>
      ) : dailyTimeline.length === 0 ? (
        <div className="card" style={{ padding: '36px 0', textAlign: 'center', color: 'var(--text-muted)' }}>
          Daily forecast timeline is currently unavailable for this location.
        </div>
      ) : (
        <div className="timeline-list">
          {filteredSlots.map((slot) => {
            const tone = getTimelineToneMeta(slot.level);
            const isExpanded = expandedSlotId === slot.id;
            const tags = slot.audienceTags || slot.affectedRoles || [];

            return (
              <div key={slot.id} className="timeline-item">
                <div className="timeline-time-col">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span
                      className="timeline-node-dot"
                      style={{ backgroundColor: tone.dotColor }}
                      aria-hidden="true"
                    />
                    <Clock size={14} color="var(--text-muted)" aria-hidden="true" />
                    <span className="timeline-time">{slot.timeRange}</span>
                  </div>
                  {slot.aqiEstimate && (
                    <span style={{ fontSize: 11.5, color: 'var(--text-muted)', paddingLeft: 16 }}>
                      {slot.aqiEstimate}
                    </span>
                  )}
                </div>

                <article
                  className="card"
                  style={{
                    borderLeft: `4px solid ${tone.dotColor}`,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      flexWrap: 'wrap',
                    }}
                  >
                    <span
                      className="badge"
                      style={{
                        backgroundColor: tone.badgeBg,
                        color: tone.badgeText,
                        border: `1px solid ${tone.border}`,
                      }}
                    >
                      <span className="live-dot" style={{ backgroundColor: tone.dotColor }} aria-hidden="true" />
                      <span>{slot.badgeLabel}</span>
                    </span>

                    {tags.length > 0 && (
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {tags.map((tag) => (
                          <span
                            key={tag}
                            className="badge"
                            style={{
                              backgroundColor: 'var(--bg-surface-muted)',
                              color: 'var(--text-secondary)',
                              fontSize: 11,
                            }}
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <h3 style={{ fontSize: 16.5, fontWeight: 700 }}>{slot.headline}</h3>
                  <p style={{ fontSize: 13.5, color: 'var(--text-secondary)' }}>{slot.whatToDo}</p>

                  {isExpanded && (
                    <div className="expand-drawer" style={{ marginTop: 4 }}>
                      {slot.whatIsHappening && (
                        <div>
                          <strong>What is happening:</strong> {slot.whatIsHappening}
                        </div>
                      )}
                      {slot.why && (
                        <div>
                          <strong>Why:</strong> {slot.why}
                        </div>
                      )}
                      {slot.impact && (
                        <div>
                          <strong>Impact:</strong> {slot.impact}
                        </div>
                      )}
                    </div>
                  )}

                  <div>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      style={{ fontSize: 12.5, padding: '4px 8px' }}
                      aria-expanded={isExpanded}
                      onClick={() => setExpandedSlotId(isExpanded ? null : slot.id)}
                    >
                      <span>{isExpanded ? 'Hide breakdown' : 'See what’s happening & why'}</span>
                      {isExpanded ? (
                        <ChevronUp size={14} aria-hidden="true" />
                      ) : (
                        <ChevronDown size={14} aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </article>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
