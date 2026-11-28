import { useState } from 'react';
import { CheckCircle2, Search } from 'lucide-react';
import { hackCategories } from '../data/recommendations';
import { useAirWiseStore } from '../hooks/useAirWiseStore';
import { HackCard } from '../components/HackCard';

export function IndoorHacksPage() {
  const { indoorHacks, appliedHackIds, toggleHackApplied } = useAirWiseStore();
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredHacks = indoorHacks.filter((hack) => {
    const matchesCategory =
      selectedCategory === 'All' ||
      hack.category === selectedCategory ||
      hack.secondaryCategories?.includes(selectedCategory);

    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      hack.title.toLowerCase().includes(q) ||
      hack.shortExplanation.toLowerCase().includes(q) ||
      hack.whyItHelps.toLowerCase().includes(q);

    return matchesCategory && matchesSearch;
  });

  const progressPct = Math.round((appliedHackIds.length / Math.max(1, indoorHacks.length)) * 100);

  return (
    <div className="page-enter">
      <div
        className="card"
        style={{
          marginBottom: 18,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 14,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: '1 1 280px' }}>
          <span
            style={{
              width: 38,
              height: 38,
              borderRadius: 10,
              backgroundColor: 'var(--status-good-bg)',
              color: 'var(--status-good)',
              display: 'grid',
              placeItems: 'center',
              flexShrink: 0,
            }}
          >
            <CheckCircle2 size={20} />
          </span>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 15, fontWeight: 700 }}>
              {appliedHackIds.length} of {indoorHacks.length} indoor habits active today
            </div>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              Most steps cost ₹0 and lower indoor dust recirculation during smog peaks.
            </div>
            <div
              className="progress-track"
              style={{ maxWidth: 320 }}
              role="progressbar"
              aria-valuenow={progressPct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`${appliedHackIds.length} of ${indoorHacks.length} indoor habits active`}
            >
              <div className="progress-fill" style={{ width: `${progressPct}%` }} />
            </div>
          </div>
        </div>

        <div style={{ position: 'relative', minWidth: 0, width: '100%', maxWidth: 280, flex: '1 1 220px' }}>
          <Search
            size={15}
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: 11,
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-muted)',
            }}
          />
          <input
            type="text"
            className="form-input"
            style={{ paddingLeft: 34 }}
            placeholder="Search indoor tips..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search indoor air quality hacks"
          />
        </div>
      </div>

      <div className="filter-pills" style={{ marginBottom: 18 }} role="group" aria-label="Filter hacks by category">
        {hackCategories.map((category) => (
          <button
            key={category}
            type="button"
            className={`filter-pill ${selectedCategory === category ? 'active' : ''}`}
            aria-pressed={selectedCategory === category}
            onClick={() => setSelectedCategory(category)}
          >
            {category}
          </button>
        ))}
      </div>

      {filteredHacks.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 36, color: 'var(--text-secondary)' }}>
          No indoor hacks matched “{searchQuery}”. Try clearing the search filter.
        </div>
      ) : (
        <div className="hacks-grid">
          {filteredHacks.map((hack) => (
            <HackCard
              key={hack.id}
              hack={hack}
              isApplied={appliedHackIds.includes(hack.id)}
              onToggleApplied={toggleHackApplied}
            />
          ))}
        </div>
      )}
    </div>
  );
}
