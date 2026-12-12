import React from 'react';
import {
  BookmarkCheck,
  Calendar,
  Compass,
  Edit3,
  MapPin,
  ShieldAlert,
  Users,
  Wallet,
} from 'lucide-react';
import { CATEGORY_LABELS, PRIORITY_LABELS, TRIP_TYPE_META } from '../data/properties';
import { CompanionProfile, TripBrief } from '../types';
import { formatMoney } from '../utils/currency';
import {
  formatDateRange,
  formatTravellerSummary,
  generateStayBriefNarrative,
  getTotalTravellers,
} from '../utils/stayBriefSummary';
import { GroupPreferencesPanel } from './GroupPreferencesPanel';

interface StayBriefViewProps {
  trip: TripBrief;
  onEditBrief: (tripId: string) => void;
  onSaveBrief: (trip: TripBrief) => void;
  onExploreStays: () => void;
  onOpenTripWorkspace: (tripId: string) => void;
  onAddCompanion: (tripId: string, companion: CompanionProfile) => void;
  onUpdateCompanion: (
    tripId: string,
    companionId: string,
    updater: (c: CompanionProfile) => CompanionProfile
  ) => void;
  onRemoveCompanion: (tripId: string, companionId: string) => void;
  onToggleGroupSkipped: (tripId: string, skipped: boolean) => void;
}

export const StayBriefView: React.FC<StayBriefViewProps> = ({
  trip,
  onEditBrief,
  onSaveBrief,
  onExploreStays,
  onOpenTripWorkspace,
  onAddCompanion,
  onUpdateCompanion,
  onRemoveCompanion,
  onToggleGroupSkipped,
}) => {
  const narrative = generateStayBriefNarrative(trip);
  const nonNegotiables = trip.priorities.filter((p) => p.nonNegotiable);
  const topPriorities = trip.priorities
    .filter((p) => !p.nonNegotiable)
    .sort((a, b) => a.rank - b.rank)
    .slice(0, 4);
  const optionalPreferences = trip.priorities
    .filter((p) => !p.nonNegotiable)
    .sort((a, b) => a.rank - b.rank)
    .slice(4);

  const totalTravellers = getTotalTravellers(trip);

  const scrollToGroup = () => {
    const el = document.getElementById('group-preferences-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    } else if (trip.groupSkipped) {
      onToggleGroupSkipped(trip.id, false);
    }
  };

  return (
    <div className="space-y-10">
      {/* Header & Core Actions */}
      <header className="bg-white border border-[#EBEBEB] rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#717171]">
              Stay Brief · {TRIP_TYPE_META[trip.tripType].title}
            </p>
            <h1
              className="text-2xl sm:text-3xl font-semibold text-[#222222]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {trip.name}
            </h1>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[#717171] pt-1">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#222222]" />
                {trip.flexibleDestination || !trip.destination.trim()
                  ? 'Flexible destination'
                  : `${trip.destination}${trip.neighbourhood ? ` · ${trip.neighbourhood}` : ''}`}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-[#222222]" />
                {formatDateRange(trip)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Users className="w-4 h-4 text-[#222222]" />
                {formatTravellerSummary(trip)}
              </span>
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <Wallet className="w-4 h-4 text-[#222222]" />
                {formatMoney(trip.totalBudget, trip.currency)}
                {trip.showPerPerson && totalTravellers > 1
                  ? ` (${formatMoney(Math.round(trip.totalBudget / totalTravellers), trip.currency)}/person)`
                  : ''}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onEditBrief(trip.id)}
              className="min-h-[42px] px-4 py-2 rounded-lg border border-[#EBEBEB] hover:bg-[#F7F7F7] text-xs font-semibold text-[#222222] inline-flex items-center gap-1.5"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Update our choices</span>
            </button>

            <button
              type="button"
              onClick={() => onSaveBrief(trip)}
              className="min-h-[42px] px-4 py-2 rounded-lg border border-[#EBEBEB] hover:bg-[#F7F7F7] text-xs font-semibold text-[#222222] inline-flex items-center gap-1.5"
            >
              <BookmarkCheck className="w-3.5 h-3.5 text-emerald-700" />
              <span>{trip.briefSaved ? 'Saved in Your Trips' : 'Save Stay Brief'}</span>
            </button>

            {trip.tripType !== 'solo' && (
              <button
                type="button"
                onClick={scrollToGroup}
                className="min-h-[42px] px-4 py-2 rounded-lg border border-[#EBEBEB] hover:bg-[#F7F7F7] text-xs font-semibold text-[#222222] inline-flex items-center gap-1.5"
              >
                <Users className="w-3.5 h-3.5" />
                <span>Add group preferences</span>
              </button>
            )}

            <button
              type="button"
              onClick={onExploreStays}
              className="min-h-[42px] px-5 py-2 rounded-lg bg-[#FF5A5F] hover:bg-[#E84B50] text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>See matching sample stays</span>
            </button>
          </div>
        </div>

        {/* WHAT A GOOD STAY LOOKS LIKE */}
        <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-xl p-5 sm:p-6 space-y-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#717171]">
            What a good stay looks like for everyone
          </h2>
          <p className="text-base sm:text-lg text-[#222222] leading-relaxed font-medium">
            {narrative}
          </p>
        </div>

        {/* Structured Priority Columns */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#717171] flex items-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5 text-[#FF5A5F]" />
              Non-negotiable requirements
            </h3>
            {nonNegotiables.length > 0 ? (
              <ul className="space-y-1.5 text-sm text-[#222222]">
                {nonNegotiables.map((item) => (
                  <li key={item.key} className="font-medium">
                    • {PRIORITY_LABELS[item.key].label}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-[#717171]">None marked non-negotiable.</p>
            )}
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#717171]">
              Top priorities
            </h3>
            {topPriorities.length > 0 ? (
              <ul className="space-y-1.5 text-sm text-[#222222]">
                {topPriorities.map((item, i) => (
                  <li key={item.key}>
                    {i + 1}. {PRIORITY_LABELS[item.key].label}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-[#717171]">No additional ranked priorities.</p>
            )}
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#717171]">
              Layout, setting & requirements
            </h3>
            <p className="text-sm text-[#222222]">
              Min {trip.minBedrooms} {trip.minBedrooms === 1 ? 'bedroom' : 'bedrooms'} ·{' '}
              {trip.preferredPropertyType === 'any'
                ? 'Any property style'
                : CATEGORY_LABELS[trip.preferredPropertyType]}
              {trip.locationPreference && trip.locationPreference !== 'any'
                ? ` · ${trip.locationPreference} setting`
                : ''}
            </p>
            {trip.accessibilityNeeds && trip.accessibilityNeeds.length > 0 && (
              <p className="text-xs text-[#222222]">
                <span className="font-semibold">Accessibility:</span>{' '}
                {trip.accessibilityNeeds.join(', ')}
              </p>
            )}
            {trip.specialRequirements && trip.specialRequirements.trim() && (
              <p className="text-xs text-[#222222]">
                <span className="font-semibold">Extra notes:</span>{' '}
                {trip.specialRequirements.trim()}
              </p>
            )}
            {optionalPreferences.length > 0 ? (
              <ul className="space-y-1 text-sm text-[#717171]">
                {optionalPreferences.map((item) => (
                  <li key={item.key}>• {PRIORITY_LABELS[item.key].label}</li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-[#717171]">
                Compare sample stays next to see real trade-offs and missing details.
              </p>
            )}
          </div>
        </div>

        <div className="pt-4 border-t border-[#EBEBEB] flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-[#717171]">
            Ready to sort out the practical details together? Head to your Trip Workspace for checklists and shared plans.
          </p>
          <button
            type="button"
            onClick={() => onOpenTripWorkspace(trip.id)}
            className="text-xs font-semibold text-[#222222] hover:text-[#E84B50] underline underline-offset-4"
          >
            Open Trip Workspace & checklist
          </button>
        </div>
      </header>

      {/* Group Preferences & Companions */}
      <GroupPreferencesPanel
        trip={trip}
        onAddCompanion={onAddCompanion}
        onUpdateCompanion={onUpdateCompanion}
        onRemoveCompanion={onRemoveCompanion}
        onToggleGroupSkipped={onToggleGroupSkipped}
      />
    </div>
  );
};
