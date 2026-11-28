import { useState } from 'react';
import { CheckCircle2, Search } from 'lucide-react';
import { hackCategories } from '../data/recommendations';
import { useAirWiseStore } from '../hooks/useAirWiseStore';
import { HackCard } from '../components/HackCard';

/**
 * Searchable indoor air quality habits catalog filtered by category and active status.
 */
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
      <div className="card hacks-toolbar">
        <div className="flex-row-center gap-12" style={{ flex: '1 1 280px' }}>
          <span className="summary-icon-good" aria-hidden="true">
            <CheckCircle2 size={20} />
          </span>
          <div className="flex-1-min">
            <div className="card-title-md">
              {appliedHackIds.length} of {indoorHacks.length} indoor habits active today
            </div>
            <div className="text-secondary-md">
              Most steps cost ₹0 and lower indoor dust recirculation during smog peaks.
            </div>
            <div
              className="progress-track progress-track-bounded"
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

        <div className="search-input-wrap hacks-search-box">
          <Search size={15} className="search-input-icon" aria-hidden="true" />
          <input
            type="text"
            className="form-input form-input-with-icon"
            placeholder="Search indoor tips..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search indoor air quality hacks"
          />
        </div>
      </div>

      <div className="filter-pills mb-18" role="group" aria-label="Filter hacks by category">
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
        <div className="card status-state-panel">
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
