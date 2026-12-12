import React, { useMemo, useState } from 'react';
import { RotateCcw, Scale, Search, SlidersHorizontal, X } from 'lucide-react';
import { CATEGORY_LABELS, DEMO_PROPERTIES } from '../data/properties';
import {
  CancellationPolicy,
  CurrencyCode,
  LocationSetting,
  PropertyCategory,
  TripBrief,
} from '../types';
import { convertFromUsd, formatMoney } from '../utils/currency';
import { getNightsCount, getTotalTravellers } from '../utils/stayBriefSummary';
import { evaluateStayFit } from '../utils/stayFitEngine';
import { EmptyState } from './ui/EmptyState';
import { PropertyCard } from './ui/PropertyCard';

interface StaysDiscoveryProps {
  currency: CurrencyCode;
  activeTrip: TripBrief | null;
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
  savedPropertyIds: string[];
  comparePropertyIds: string[];
  onToggleSave: (propertyId: string, name?: string) => void;
  onToggleCompare: (propertyId: string) => void;
  onOpenProperty: (propertyId: string) => void;
  onOpenCompare: () => void;
  onStartNewTrip: () => void;
}

type SortOption = 'recommended' | 'stay_fit' | 'price_asc' | 'price_desc' | 'rating_desc';
type AmenityFilterKey =
  | 'kitchen'
  | 'workspace'
  | 'internet'
  | 'outdoor'
  | 'accessible'
  | 'child_friendly'
  | 'pet_friendly';

const AMENITY_FILTER_LABELS: Record<AmenityFilterKey, string> = {
  kitchen: 'Kitchen',
  workspace: 'Workspace',
  internet: 'Listed Wi-Fi speed',
  outdoor: 'Outdoor space',
  accessible: 'Step-free / Lift',
  child_friendly: 'Child-friendly',
  pet_friendly: 'Pet-friendly',
};

export const StaysDiscovery: React.FC<StaysDiscoveryProps> = ({
  currency,
  activeTrip,
  searchQuery,
  onSearchQueryChange,
  savedPropertyIds,
  comparePropertyIds,
  onToggleSave,
  onToggleCompare,
  onOpenProperty,
  onOpenCompare,
  onStartNewTrip,
}) => {
  const tripDefaultNights = activeTrip
    ? getNightsCount(activeTrip.checkIn, activeTrip.checkOut, activeTrip.flexibleDates) ?? 5
    : 0;

  const [selectedCategory, setSelectedCategory] = useState<PropertyCategory | 'all'>('all');
  const [showFilters, setShowFilters] = useState(false);

  const [estimateNights, setEstimateNights] = useState<number>(tripDefaultNights);
  const [minGuests, setMinGuests] = useState<number>(0);
  const [minBedrooms, setMinBedrooms] = useState<number>(0);
  const [minBathrooms, setMinBathrooms] = useState<number>(0);
  const [maxNightlyUsd, setMaxNightlyUsd] = useState<number>(500);
  const [cancellationFilter, setCancellationFilter] = useState<CancellationPolicy | 'any'>('any');
  const [locationFilter, setLocationFilter] = useState<LocationSetting | 'any'>('any');
  const [selectedAmenities, setSelectedAmenities] = useState<AmenityFilterKey[]>([]);
  const [sortBy, setSortBy] = useState<SortOption>(activeTrip ? 'stay_fit' : 'recommended');

  const stayFitMap = useMemo(() => {
    const map = new Map<string, ReturnType<typeof evaluateStayFit>>();
    if (!activeTrip) return map;
    DEMO_PROPERTIES.forEach((prop) => {
      map.set(prop.id, evaluateStayFit(prop, activeTrip));
    });
    return map;
  }, [activeTrip]);

  const toggleAmenity = (key: AmenityFilterKey) => {
    setSelectedAmenities((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const applyStayBriefFilters = () => {
    if (!activeTrip) return;
    if (!activeTrip.flexibleDestination && activeTrip.destination.trim()) {
      onSearchQueryChange(activeTrip.destination.trim());
    } else {
      onSearchQueryChange('');
    }
    setEstimateNights(
      getNightsCount(activeTrip.checkIn, activeTrip.checkOut, activeTrip.flexibleDates) ?? 5
    );
    setMinGuests(getTotalTravellers(activeTrip));
    setMinBedrooms(activeTrip.minBedrooms);
    setLocationFilter(activeTrip.locationPreference ?? 'any');
    setSelectedCategory(
      activeTrip.preferredPropertyType !== 'any' ? activeTrip.preferredPropertyType : 'all'
    );
    setSortBy('stay_fit');
  };

  const clearAllFilters = () => {
    onSearchQueryChange('');
    setSelectedCategory('all');
    setEstimateNights(tripDefaultNights);
    setMinGuests(0);
    setMinBedrooms(0);
    setMinBathrooms(0);
    setMaxNightlyUsd(500);
    setCancellationFilter('any');
    setLocationFilter('any');
    setSelectedAmenities([]);
    setSortBy(activeTrip ? 'stay_fit' : 'recommended');
  };

  const displayNights = estimateNights > 0 ? estimateNights : null;

  const filteredProperties = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = DEMO_PROPERTIES.filter((p) => {
      if (selectedCategory !== 'all' && !p.categories.includes(selectedCategory)) {
        return false;
      }
      if (q) {
        const haystack =
          `${p.name} ${p.city} ${p.country} ${p.neighbourhood} ${p.propertyTypeLabel}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      if (minGuests > 0 && p.guestCapacity < minGuests) return false;
      if (minBedrooms > 0 && p.bedrooms < minBedrooms) return false;
      if (minBathrooms > 0 && p.bathrooms < minBathrooms) return false;
      if (p.illustrativeNightlyUsd > maxNightlyUsd) return false;
      if (cancellationFilter !== 'any' && p.cancellationPolicy !== cancellationFilter) return false;
      if (locationFilter !== 'any' && p.locationSetting !== locationFilter) return false;

      for (const amen of selectedAmenities) {
        if (amen === 'kitchen' && p.capabilities.kitchen !== 'confirmed') return false;
        if (amen === 'workspace' && p.capabilities.workspace !== 'confirmed') return false;
        if (amen === 'internet' && p.capabilities.internetVerified !== 'confirmed') return false;
        if (amen === 'outdoor' && p.capabilities.outdoorSpace !== 'confirmed') return false;
        if (amen === 'accessible' && p.capabilities.accessibilityStepFree !== 'confirmed')
          return false;
        if (amen === 'child_friendly' && p.capabilities.childFriendly !== 'confirmed') return false;
        if (amen === 'pet_friendly' && p.capabilities.petFriendly !== 'confirmed') return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === 'stay_fit' && activeTrip) {
      sorted.sort((a, b) => {
        const fitA = stayFitMap.get(a.id);
        const fitB = stayFitMap.get(b.id);
        const scoreA = fitA?.isReliable && fitA.overallScore !== null ? fitA.overallScore : -1;
        const scoreB = fitB?.isReliable && fitB.overallScore !== null ? fitB.overallScore : -1;
        return scoreB - scoreA;
      });
    } else if (sortBy === 'price_asc') {
      sorted.sort((a, b) => a.illustrativeNightlyUsd - b.illustrativeNightlyUsd);
    } else if (sortBy === 'price_desc') {
      sorted.sort((a, b) => b.illustrativeNightlyUsd - a.illustrativeNightlyUsd);
    } else if (sortBy === 'rating_desc') {
      sorted.sort((a, b) => (b.sampleRating ?? 0) - (a.sampleRating ?? 0));
    }
    return sorted;
  }, [
    selectedCategory,
    searchQuery,
    minGuests,
    minBedrooms,
    minBathrooms,
    maxNightlyUsd,
    cancellationFilter,
    locationFilter,
    selectedAmenities,
    sortBy,
    activeTrip,
    stayFitMap,
  ]);

  const activeFilterCount =
    (minGuests > 0 ? 1 : 0) +
    (minBedrooms > 0 ? 1 : 0) +
    (minBathrooms > 0 ? 1 : 0) +
    (maxNightlyUsd < 500 ? 1 : 0) +
    (cancellationFilter !== 'any' ? 1 : 0) +
    (locationFilter !== 'any' ? 1 : 0) +
    selectedAmenities.length;

  const hasAnyActiveFilter =
    searchQuery.trim().length > 0 || selectedCategory !== 'all' || activeFilterCount > 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#717171]">
            Sample stays for planning · Not live listings or real-time prices
          </p>
          <h1
            className="text-2xl sm:text-3xl font-semibold text-[#222222] mt-1"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Sample stays to weigh together
          </h1>
        </div>

        {activeTrip ? (
          <div className="flex flex-wrap items-center gap-2.5 bg-[#F7F7F7] border border-[#EBEBEB] rounded-xl px-4 py-2.5 text-xs text-[#222222]">
            <span>
              Matching your Stay Brief: <strong>{activeTrip.name}</strong>
            </span>
            <button
              type="button"
              onClick={applyStayBriefFilters}
              className="font-semibold text-[#FF5A5F] hover:text-[#E84B50] underline underline-offset-4 whitespace-nowrap"
            >
              Match filters to our Stay Brief
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={onStartNewTrip}
            className="text-xs font-semibold text-[#FF5A5F] hover:text-[#E84B50] self-start md:self-auto"
          >
            + Start a Stay Brief to see Stay Fit scores
          </button>
        )}
      </div>

      {/* Search & Controls Bar */}
      <div className="bg-white border border-[#EBEBEB] rounded-2xl p-4 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-2 lg:col-span-5">
            <label
              htmlFor="stays-search-input"
              className="block text-xs font-medium text-[#717171] mb-1"
            >
              Search sample stays
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-[#717171] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="stays-search-input"
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchQueryChange(e.target.value)}
                placeholder="City, neighbourhood, or stay name (e.g. Lisbon)..."
                aria-label="Search destination or stay name"
                className="w-full min-h-[44px] pl-10 pr-8 py-2 rounded-xl border border-[#EBEBEB] bg-[#F7F7F7] focus:bg-white text-sm text-[#222222] placeholder:text-[#717171] focus:outline-none focus:ring-2 focus:ring-[#FF5A5F]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchQueryChange('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#717171] hover:text-[#222222] p-1"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <div className="lg:col-span-3">
            <label
              htmlFor="stays-estimate-nights"
              className="block text-xs font-medium text-[#717171] mb-1"
            >
              Sample estimate length
            </label>
            <select
              id="stays-estimate-nights"
              value={estimateNights}
              onChange={(e) => setEstimateNights(Number(e.target.value))}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#EBEBEB] bg-white text-sm text-[#222222] focus:outline-none focus:ring-2 focus:ring-[#FF5A5F]"
            >
              <option value={0}>Nightly sample rate only</option>
              <option value={2}>2 nights (sample total)</option>
              <option value={3}>3 nights (sample total)</option>
              <option value={5}>5 nights (sample total)</option>
              <option value={7}>7 nights (sample total)</option>
              <option value={10}>10 nights (sample total)</option>
              <option value={14}>14 nights (sample total)</option>
            </select>
          </div>

          <div className="sm:col-span-1 lg:col-span-2">
            <span className="block text-xs font-medium text-[#717171] mb-1">
              More criteria
            </span>
            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              aria-expanded={showFilters}
              className={`w-full min-h-[44px] px-3.5 py-2 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
                showFilters || activeFilterCount > 0
                  ? 'border-[#222222] bg-[#222222] text-white'
                  : 'border-[#EBEBEB] bg-white text-[#222222] hover:bg-[#F7F7F7]'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
            </button>
          </div>

          <div className="sm:col-span-1 lg:col-span-2">
            <label
              htmlFor="stays-sort-select"
              className="block text-xs font-medium text-[#717171] mb-1"
            >
              Sort stays
            </label>
            <select
              id="stays-sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Sort stays"
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#EBEBEB] bg-white text-xs font-medium text-[#222222] focus:outline-none focus:ring-2 focus:ring-[#FF5A5F]"
            >
              {activeTrip && <option value="stay_fit">Best Stay Fit</option>}
              <option value="recommended">Featured</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="rating_desc">Sample rating</option>
            </select>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {(Object.keys(CATEGORY_LABELS) as Array<PropertyCategory | 'all'>).map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 border transition-colors ${
                  active
                    ? 'bg-[#222222] text-white border-[#222222]'
                    : 'bg-[#F7F7F7] text-[#222222] border-transparent hover:border-[#EBEBEB]'
                }`}
              >
                {CATEGORY_LABELS[cat]}
              </button>
            );
          })}
        </div>

        {/* Expanded Filter Panel */}
        {showFilters && (
          <div className="pt-4 border-t border-[#EBEBEB] space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label
                  htmlFor="filter-max-rate"
                  className="block text-xs font-medium text-[#717171] mb-1"
                >
                  Max nightly sample rate:{' '}
                  <span className="text-[#222222] font-semibold tabular-nums">
                    {formatMoney(convertFromUsd(maxNightlyUsd, currency), currency)}
                  </span>
                </label>
                <input
                  id="filter-max-rate"
                  type="range"
                  min={150}
                  max={500}
                  step={25}
                  value={maxNightlyUsd}
                  onChange={(e) => setMaxNightlyUsd(Number(e.target.value))}
                  className="w-full accent-[#FF5A5F] mt-2"
                />
              </div>

              <div>
                <label
                  htmlFor="filter-min-guests"
                  className="block text-xs font-medium text-[#717171] mb-1"
                >
                  Who’s staying?
                </label>
                <select
                  id="filter-min-guests"
                  value={minGuests}
                  onChange={(e) => setMinGuests(Number(e.target.value))}
                  className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#EBEBEB] bg-white text-sm"
                >
                  <option value={0}>Any group size</option>
                  <option value={2}>2+ guests</option>
                  <option value={4}>4+ guests</option>
                  <option value={6}>6+ guests</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="filter-min-bedrooms"
                  className="block text-xs font-medium text-[#717171] mb-1"
                >
                  Bedrooms needed
                </label>
                <select
                  id="filter-min-bedrooms"
                  value={minBedrooms}
                  onChange={(e) => setMinBedrooms(Number(e.target.value))}
                  className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#EBEBEB] bg-white text-sm"
                >
                  <option value={0}>Any bedrooms</option>
                  <option value={1}>1+ bedroom</option>
                  <option value={2}>2+ bedrooms</option>
                  <option value={3}>3+ bedrooms</option>
                  <option value={4}>4+ bedrooms</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="filter-min-bathrooms"
                  className="block text-xs font-medium text-[#717171] mb-1"
                >
                  Bathrooms needed
                </label>
                <select
                  id="filter-min-bathrooms"
                  value={minBathrooms}
                  onChange={(e) => setMinBathrooms(Number(e.target.value))}
                  className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#EBEBEB] bg-white text-sm"
                >
                  <option value={0}>Any bathrooms</option>
                  <option value={1}>1+ bathroom</option>
                  <option value={2}>2+ bathrooms</option>
                  <option value={3}>3+ bathrooms</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="filter-cancellation"
                  className="block text-xs font-medium text-[#717171] mb-1"
                >
                  Cancellation terms
                </label>
                <select
                  id="filter-cancellation"
                  value={cancellationFilter}
                  onChange={(e) =>
                    setCancellationFilter(e.target.value as CancellationPolicy | 'any')
                  }
                  className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#EBEBEB] bg-white text-sm"
                >
                  <option value="any">Any terms</option>
                  <option value="flexible">Flexible</option>
                  <option value="moderate">Moderate</option>
                  <option value="strict">Strict</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="filter-setting"
                  className="block text-xs font-medium text-[#717171] mb-1"
                >
                  Setting
                </label>
                <select
                  id="filter-setting"
                  value={locationFilter}
                  onChange={(e) => setLocationFilter(e.target.value as LocationSetting | 'any')}
                  className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#EBEBEB] bg-white text-sm"
                >
                  <option value="any">Any setting</option>
                  <option value="central">Central & walkable</option>
                  <option value="coastal">By the coast</option>
                  <option value="mountain">In the mountains</option>
                  <option value="rural">Countryside</option>
                </select>
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-[#717171] mb-2">
                What’s listed in this sample
              </p>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(AMENITY_FILTER_LABELS) as AmenityFilterKey[]).map((key) => {
                  const active = selectedAmenities.includes(key);
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => toggleAmenity(key)}
                      className={`min-h-[36px] px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                        active
                          ? 'bg-[#FF5A5F] text-white border-[#FF5A5F]'
                          : 'bg-white text-[#222222] border-[#EBEBEB] hover:bg-[#F7F7F7]'
                      }`}
                    >
                      {AMENITY_FILTER_LABELS[key]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-[#717171] tabular-nums">
                Showing {filteredProperties.length} of {DEMO_PROPERTIES.length} sample stays
              </span>
              <button
                type="button"
                onClick={clearAllFilters}
                className="text-xs font-semibold text-[#222222] hover:text-[#E84B50] inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset filters</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Results Count + Quick Reset / Compare Trigger */}
      <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-[#717171]">
        <div className="flex items-center gap-3">
          <span className="tabular-nums">
            {filteredProperties.length}{' '}
            {filteredProperties.length === 1 ? 'sample stay' : 'sample stays'} found
          </span>
          {hasAnyActiveFilter && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="inline-flex items-center gap-1 font-semibold text-[#222222] hover:text-[#E84B50]"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset filters</span>
            </button>
          )}
        </div>
        {comparePropertyIds.length > 0 && (
          <button
            type="button"
            onClick={onOpenCompare}
            className="inline-flex items-center gap-1.5 font-semibold text-[#222222] hover:text-[#E84B50]"
          >
            <Scale className="w-3.5 h-3.5" />
            <span>Compare our favourites ({comparePropertyIds.length}/3)</span>
          </button>
        )}
      </div>

      {/* Results Grid */}
      {filteredProperties.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProperties.map((prop) => (
            <PropertyCard
              key={prop.id}
              property={prop}
              currency={currency}
              isSaved={savedPropertyIds.includes(prop.id)}
              isCompared={comparePropertyIds.includes(prop.id)}
              stayFit={stayFitMap.get(prop.id) ?? null}
              nights={displayNights}
              onToggleSave={() => onToggleSave(prop.id, prop.name)}
              onToggleCompare={() => onToggleCompare(prop.id)}
              onViewDetails={() => onOpenProperty(prop.id)}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Search}
          title="No sample stays match all of those filters"
          description="Your filters may be narrower than this small set of sample places. Try loosening one requirement—like bedrooms or area—to see closer options."
          primaryActionLabel="Reset filters"
          onPrimaryAction={clearAllFilters}
        />
      )}
    </div>
  );
};
