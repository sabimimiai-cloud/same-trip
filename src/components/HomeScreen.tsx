import React from 'react';
import { ArrowRight, Calendar, Compass, Heart, MapPin, Plus, Search, Users } from 'lucide-react';
import { DEMO_PROPERTIES, TRIP_TYPE_META } from '../data/properties';
import { TripBrief, TripType, UserProfile } from '../types';
import { formatUsdInCurrency } from '../utils/currency';
import { formatDateRange, formatTravellerSummary } from '../utils/stayBriefSummary';
import { EmptyState } from './ui/EmptyState';
import { PropertyCard } from './ui/PropertyCard';
import { SafeImage } from './ui/SafeImage';

interface HomeScreenProps {
  profile: UserProfile;
  activeTrip: TripBrief | null;
  savedPropertyIds: string[];
  comparePropertyIds: string[];
  onStartNewTrip: (seedType?: TripType, seedDestination?: string) => void;
  onContinueTrip: (tripId: string) => void;
  onOpenStayBrief: (tripId: string) => void;
  onExploreStays: (searchQuery?: string) => void;
  onOpenProperty: (propertyId: string) => void;
  onToggleSaveProperty: (propertyId: string, name?: string) => void;
  onToggleCompareProperty: (propertyId: string) => void;
  onOpenProfile: () => void;
  onLoadDemoTrip: () => void;
}

const HERO_VILLA_IMAGE = '/src/assets/images/hero_modern_villa_1796941777786.jpg';

const TRAVEL_STYLE_CARDS: TripType[] = [
  'solo',
  'couples',
  'family',
  'friends',
  'work',
  'special',
];

const INSPIRATION_DESTINATIONS = [
  {
    city: 'Lisbon',
    country: 'Portugal',
    caption: 'Coastal terraces, sunlit limestone, and calm hillside neighbourhoods.',
    image: '/src/assets/images/stay_lisbon_villa_1794865576297.jpg',
  },
  {
    city: 'Barcelona',
    country: 'Spain',
    caption: 'Walkable modernist blocks, spacious dining rooms, and family-ready flats.',
    image: '/src/assets/images/stay_barcelona_family_1794865576488.jpg',
  },
  {
    city: 'Tokyo',
    country: 'Japan',
    caption: 'Quiet side streets, timber studios, and dependable remote-work setups.',
    image: '/src/assets/images/stay_tokyo_modern_1794865575619.jpg',
  },
  {
    city: 'Zermatt',
    country: 'Switzerland',
    caption: 'Alpine chalets with panoramic decks and restorative mountain air.',
    image: '/src/assets/images/stay_swiss_cabin_1794865576612.jpg',
  },
];

function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  profile,
  activeTrip,
  savedPropertyIds,
  comparePropertyIds,
  onStartNewTrip,
  onContinueTrip,
  onOpenStayBrief,
  onExploreStays,
  onOpenProperty,
  onToggleSaveProperty,
  onToggleCompareProperty,
  onOpenProfile,
  onLoadDemoTrip,
}) => {
  const savedProperties = DEMO_PROPERTIES.filter((p) => savedPropertyIds.includes(p.id));
  const [quickSearch, setQuickSearch] = React.useState('');

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    onExploreStays(quickSearch.trim());
  };

  return (
    <div className="space-y-8 sm:space-y-9">
      {/* Top Hero Greeting & Primary Actions */}
      <section className="relative overflow-hidden bg-[#F7F7F7] border border-[#EBEBEB] rounded-2xl md:min-h-[450px] lg:min-h-[490px] flex flex-col md:flex-row md:items-center">
        {/* Architectural Villa Hero Visual */}
        <div className="relative w-full aspect-[16/10] sm:aspect-[16/9] shrink-0 overflow-hidden md:aspect-auto md:absolute md:inset-y-0 md:right-0 md:w-[62%] lg:w-[60%] md:h-full">
          <SafeImage
            src={HERO_VILLA_IMAGE}
            alt="Contemporary stone and timber holiday villa overlooking the coast at golden hour with an infinity pool and glowing interior"
            className="w-full h-full object-cover object-[62%_center] md:object-center"
            eager
          />
          {/* Mobile bottom fade into card surface */}
          <div
            aria-hidden="true"
            className="md:hidden pointer-events-none absolute inset-0 bg-gradient-to-t from-[#F7F7F7] via-[#F7F7F7]/40 via-25% to-transparent to-60%"
          />
          {/* Desktop left fade for seamless transition & AA text contrast */}
          <div
            aria-hidden="true"
            className="hidden md:block pointer-events-none absolute inset-0 bg-gradient-to-r from-[#F7F7F7] from-0% via-[#F7F7F7]/95 via-28% to-transparent to-70%"
          />
        </div>

        {/* Hero Copy & Primary Actions */}
        <div className="relative z-10 w-full md:max-w-[58%] lg:max-w-[54%] px-5 pb-6 pt-2 sm:px-8 sm:pb-8 sm:pt-3 md:p-10 space-y-4">
          <button
            type="button"
            onClick={onOpenProfile}
            className="inline-flex items-center gap-2 text-sm text-[#595959] hover:text-[#222222] transition-colors"
          >
            <span>
              {getTimeGreeting()}, {profile.displayName || 'Traveller'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="underline underline-offset-4 decoration-[#D4D4D4]">
              {profile.currency} preferences
            </span>
          </button>

          <h1
            className="text-3xl sm:text-4xl lg:text-[42px] font-semibold text-[#222222] leading-[1.12] tracking-tight text-balance"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Find a place that feels right for everyone.
          </h1>

          <p className="text-base text-[#595959] leading-relaxed max-w-xl">
            Planning a stay for friends, a partner, or family shouldn’t leave one person stuck sorting out everyone’s mixed budgets and wishes. Put what matters to each person into one Stay Brief, then weigh sample stays together.
          </p>

          <div className="pt-1 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onStartNewTrip()}
              className="min-h-[46px] px-6 py-3 rounded-xl bg-[#FF5A5F] hover:bg-[#E84B50] text-white text-sm font-semibold transition-colors inline-flex items-center gap-2 shadow-sm whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>Plan our trip</span>
            </button>

            <button
              type="button"
              onClick={() => onExploreStays('')}
              className="min-h-[46px] px-6 py-3 rounded-xl bg-white border border-[#EBEBEB] hover:bg-[#F7F7F7] text-[#222222] text-sm font-semibold transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <Compass className="w-4 h-4 shrink-0" />
              <span>Browse sample stays</span>
            </button>
          </div>

          {/* Quick Search Bar */}
          <form
            onSubmit={handleQuickSearch}
            className="w-full max-w-md bg-white border border-[#EBEBEB] rounded-xl p-2 flex items-center gap-2 shadow-xs"
          >
            <Search className="w-4 h-4 text-[#717171] ml-2 shrink-0" />
            <input
              type="text"
              value={quickSearch}
              onChange={(e) => setQuickSearch(e.target.value)}
              placeholder="Try Lisbon, Barcelona, Tokyo..."
              aria-label="Search sample destinations"
              className="flex-1 min-w-0 text-sm bg-transparent text-[#222222] placeholder:text-[#717171] focus:outline-none py-2"
            />
            <button
              type="submit"
              className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#222222] text-white text-xs font-semibold hover:bg-[#333333] transition-colors whitespace-nowrap shrink-0"
            >
              Show stays
            </button>
          </form>
        </div>
      </section>

      {/* A. Your Next Trip */}
      <section aria-labelledby="next-trip-heading" className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 id="next-trip-heading" className="text-xl font-semibold text-[#222222]">
              Your trip in progress
            </h2>
            <p className="text-sm text-[#717171]">
              Where your Stay Brief and group preferences currently stand
            </p>
          </div>
          {activeTrip && (
            <button
              type="button"
              onClick={() => onStartNewTrip()}
              className="text-sm font-medium text-[#FF5A5F] hover:text-[#E84B50] whitespace-nowrap"
            >
              + Start another trip
            </button>
          )}
        </div>

        {activeTrip ? (
          <div className="bg-white border border-[#EBEBEB] rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#717171]">
                <span className="font-semibold text-[#222222] capitalize">
                  {activeTrip.status}
                </span>
                <span aria-hidden="true">·</span>
                <span>{TRIP_TYPE_META[activeTrip.tripType].title}</span>
                {activeTrip.companions.length > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>
                      {activeTrip.companions.filter((c) => c.inviteStatus === 'responded').length} of{' '}
                      {activeTrip.companions.length} companions added
                    </span>
                  </>
                )}
              </div>

              <h3 className="text-xl font-semibold text-[#222222]">{activeTrip.name}</h3>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[#717171]">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-[#222222]" />
                  {activeTrip.flexibleDestination || !activeTrip.destination.trim()
                    ? 'Flexible destination'
                    : activeTrip.destination}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-[#222222]" />
                  {formatDateRange(activeTrip)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-[#222222]" />
                  {formatTravellerSummary(activeTrip)}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onOpenStayBrief(activeTrip.id)}
                className="min-h-[44px] px-4 py-2.5 rounded-lg border border-[#EBEBEB] hover:bg-[#F7F7F7] text-sm font-medium text-[#222222] transition-colors whitespace-nowrap"
              >
                Review our Stay Brief
              </button>
              <button
                type="button"
                onClick={() => onContinueTrip(activeTrip.id)}
                className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#FF5A5F] hover:bg-[#E84B50] text-white text-sm font-semibold transition-colors inline-flex items-center gap-2 whitespace-nowrap"
              >
                <span>Continue planning</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : (
          <EmptyState
            icon={Compass}
            title="You haven’t started a trip yet"
            description="Instead of losing everyone’s preferences in group chats, start a Stay Brief to put budgets, priorities, and must-haves in one calm place—or load a sample group trip to try it out."
            primaryActionLabel="Plan our trip"
            onPrimaryAction={() => onStartNewTrip()}
            secondaryActionLabel="Try a sample group trip"
            onSecondaryAction={onLoadDemoTrip}
          />
        )}
      </section>

      {/* B. Start With Your Travel Style */}
      <section aria-labelledby="travel-style-heading" className="space-y-4">
        <div>
          <h2 id="travel-style-heading" className="text-xl font-semibold text-[#222222]">
            Pick a starting point
          </h2>
          <p className="text-sm text-[#717171]">
            Start with the group you’re planning for—we’ll suggest relevant priorities you can adjust anytime.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {TRAVEL_STYLE_CARDS.map((typeKey) => {
            const meta = TRIP_TYPE_META[typeKey];
            return (
              <button
                key={typeKey}
                type="button"
                onClick={() => onStartNewTrip(typeKey)}
                className="group text-left bg-white border border-[#EBEBEB] rounded-xl overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5A5F]"
              >
                <div className="aspect-[16/10] w-full bg-[#F7F7F7] overflow-hidden">
                  <SafeImage
                    src={meta.image}
                    alt={meta.title}
                    fallbackLabel={meta.title}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                  <div>
                    <h3 className="text-base font-semibold text-[#222222] group-hover:text-[#E84B50] transition-colors">
                      {meta.title}
                    </h3>
                    <p className="text-sm text-[#717171] mt-1 leading-relaxed">
                      {meta.shortDesc}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-[#222222] inline-flex items-center gap-1 pt-2">
                    Start Stay Brief <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* C. Your Saved Stays */}
      <section aria-labelledby="saved-stays-heading" className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 id="saved-stays-heading" className="text-xl font-semibold text-[#222222]">
              Stays you’ve saved
            </h2>
            <p className="text-sm text-[#717171]">
              Found a few favourites? Keep them here to compare side by side.
            </p>
          </div>
          {savedProperties.length > 0 && (
            <button
              type="button"
              onClick={() => onExploreStays('')}
              className="text-sm font-medium text-[#222222] hover:text-[#E84B50] whitespace-nowrap"
            >
              Browse all stays
            </button>
          )}
        </div>

        {savedProperties.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {savedProperties.slice(0, 3).map((prop) => (
              <PropertyCard
                key={prop.id}
                property={prop}
                currency={profile.currency}
                isSaved={true}
                isCompared={comparePropertyIds.includes(prop.id)}
                onToggleSave={() => onToggleSaveProperty(prop.id, prop.name)}
                onToggleCompare={() => onToggleCompareProperty(prop.id)}
                onViewDetails={() => onOpenProperty(prop.id)}
              />
            ))}
          </div>
        ) : (
          <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Heart className="w-5 h-5 text-[#717171] mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-[#222222]">Nothing saved yet</p>
                <p className="text-xs text-[#717171] mt-0.5">
                  Tap the heart on any stay you like so everyone can find it again and compare options together.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onExploreStays('')}
              className="min-h-[42px] px-4 py-2 rounded-lg bg-white border border-[#EBEBEB] hover:bg-[#EBEBEB]/40 text-xs font-semibold text-[#222222] whitespace-nowrap shrink-0"
            >
              Browse sample stays
            </button>
          </div>
        )}
      </section>

      {/* D. Travel Inspiration */}
      <section aria-labelledby="inspiration-heading" className="space-y-4">
        <div>
          <h2 id="inspiration-heading" className="text-xl font-semibold text-[#222222]">
            Sample destinations to explore
          </h2>
          <p className="text-sm text-[#717171]">
            Illustrative stays and places to test your Stay Brief against—no live booking pressure.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {INSPIRATION_DESTINATIONS.map((dest) => {
            const matchingProp = DEMO_PROPERTIES.find((p) => p.city === dest.city);
            return (
              <div
                key={dest.city}
                className="bg-white border border-[#EBEBEB] rounded-xl overflow-hidden flex flex-col"
              >
                <div className="aspect-[4/3] w-full bg-[#F7F7F7] overflow-hidden">
                  <SafeImage
                    src={dest.image}
                    alt={`${dest.city}, ${dest.country}`}
                    fallbackLabel={`${dest.city}, ${dest.country}`}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <p className="text-xs text-[#717171]">
                      Sample destination · {dest.country}
                    </p>
                    <h3 className="text-base font-semibold text-[#222222] mt-0.5">
                      {dest.city}
                    </h3>
                    <p className="text-xs text-[#717171] mt-1 leading-relaxed">
                      {dest.caption}
                    </p>
                    {matchingProp && (
                      <p className="text-xs text-[#222222] font-medium mt-2 tabular-nums">
                        Sample stays from {formatUsdInCurrency(matchingProp.illustrativeNightlyUsd, profile.currency)}/night
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-[#EBEBEB]">
                    <button
                      type="button"
                      onClick={() => onExploreStays(dest.city)}
                      className="flex-1 min-h-[38px] px-3 py-1.5 rounded-lg border border-[#EBEBEB] hover:bg-[#F7F7F7] text-xs font-medium text-[#222222]"
                    >
                      See stays
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartNewTrip('custom', dest.city)}
                      className="flex-1 min-h-[38px] px-3 py-1.5 rounded-lg bg-[#222222] hover:bg-[#333333] text-white text-xs font-medium"
                    >
                      Plan here
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
