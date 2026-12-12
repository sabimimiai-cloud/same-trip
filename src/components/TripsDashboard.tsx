import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Briefcase,
  Calendar,
  CheckCircle2,
  MapPin,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import { DEMO_PROPERTIES, TRIP_TYPE_META } from '../data/properties';
import { TripBrief, TripStatus } from '../types';
import { formatDateRange, formatTravellerSummary } from '../utils/stayBriefSummary';
import { canTransitionTripStatus, evaluateTripReadiness } from '../utils/tripStatusRules';
import { EmptyState } from './ui/EmptyState';

interface TripsDashboardProps {
  trips: TripBrief[];
  onStartNewTrip: () => void;
  onOpenTripWorkspace: (tripId: string) => void;
  onOpenStayBrief: (tripId: string) => void;
  onSetTripStatus: (tripId: string, status: TripStatus) => void;
  onDeleteTrip: (tripId: string) => void;
  onLoadDemoTrip: () => void;
}

export const TripsDashboard: React.FC<TripsDashboardProps> = ({
  trips,
  onStartNewTrip,
  onOpenTripWorkspace,
  onOpenStayBrief,
  onSetTripStatus,
  onDeleteTrip,
  onLoadDemoTrip,
}) => {
  const [activeTab, setActiveTab] = useState<TripStatus>('planning');
  const [blockedFeedback, setBlockedFeedback] = useState<{
    tripId: string;
    message: string;
  } | null>(null);

  const counts = {
    planning: trips.filter((t) => t.status === 'planning').length,
    upcoming: trips.filter((t) => t.status === 'upcoming').length,
    completed: trips.filter((t) => t.status === 'completed').length,
  };

  const filteredTrips = trips.filter((t) => t.status === activeTab);

  const handleAttemptStatusChange = (trip: TripBrief, targetStatus: TripStatus) => {
    const check = canTransitionTripStatus(trip, targetStatus);
    if (!check.allowed) {
      setBlockedFeedback({
        tripId: trip.id,
        message: check.reason ?? 'Complete the required steps before changing stages.',
      });
    } else {
      setBlockedFeedback(null);
    }
    onSetTripStatus(trip.id, targetStatus);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#717171]">
            Stay Briefs, preferred stays, and trip checklists in one place
          </p>
          <h1
            className="text-2xl sm:text-3xl font-semibold text-[#222222] mt-1"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Your trips
          </h1>
        </div>

        <button
          type="button"
          onClick={onStartNewTrip}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#FF5A5F] hover:bg-[#E84B50] text-white text-sm font-semibold inline-flex items-center gap-2 self-start sm:self-auto whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Start a trip</span>
        </button>
      </div>

      {/* Status Segmented Tabs */}
      <div className="flex items-center gap-2 p-1 bg-[#F7F7F7] border border-[#EBEBEB] rounded-xl w-full sm:w-fit">
        {(
          [
            { id: 'planning', label: 'Planning' },
            { id: 'upcoming', label: 'Upcoming' },
            { id: 'completed', label: 'Completed' },
          ] as Array<{ id: TripStatus; label: string }>
        ).map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                setBlockedFeedback(null);
              }}
              className={`flex-1 sm:flex-initial min-h-[40px] px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap tabular-nums ${
                active
                  ? 'bg-white text-[#222222] shadow-xs border border-[#EBEBEB]'
                  : 'text-[#717171] hover:text-[#222222]'
              }`}
            >
              {tab.label} ({counts[tab.id]})
            </button>
          );
        })}
      </div>

      <p className="text-xs text-[#717171]">
        Incomplete trips stay in Planning until you confirm a destination, dates, and a preferred stay for Upcoming—and finish all checklist tasks to mark Completed.
      </p>

      {/* Trips List */}
      {filteredTrips.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filteredTrips.map((trip) => {
            const selectedProperty = trip.selectedPropertyId
              ? DEMO_PROPERTIES.find((p) => p.id === trip.selectedPropertyId)
              : null;
            const readiness = evaluateTripReadiness(trip);
            const cardBlocked =
              blockedFeedback?.tripId === trip.id ? blockedFeedback.message : null;

            return (
              <article
                key={trip.id}
                className="bg-white border border-[#EBEBEB] rounded-2xl p-5 flex flex-col justify-between gap-5"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-[#717171]">
                        {TRIP_TYPE_META[trip.tripType].title}
                        {trip.companions.length > 0 &&
                          ` · ${trip.companions.length} ${
                            trip.companions.length === 1
                              ? 'person’s preferences'
                              : 'people’s preferences'
                          } added`}
                      </p>
                      <h2 className="text-lg font-semibold text-[#222222] mt-0.5">
                        {trip.name}
                      </h2>
                    </div>

                    <button
                      type="button"
                      onClick={() => onDeleteTrip(trip.id)}
                      aria-label={`Delete ${trip.name}`}
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#717171] hover:text-[#E84B50] hover:bg-[#F7F7F7]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#717171]">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#222222]" />
                      {trip.flexibleDestination || !trip.destination.trim()
                        ? 'Flexible destination'
                        : trip.destination}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#222222]" />
                      {formatDateRange(trip)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-[#222222]" />
                      {formatTravellerSummary(trip)}
                    </span>
                  </div>

                  {/* Selected & Shortlisted Stays */}
                  <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-xl p-3.5 text-xs space-y-1">
                    {selectedProperty ? (
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[#717171]">
                            Your group’s preferred stay (planning only)
                          </p>
                          <p className="font-semibold text-[#222222] truncate mt-0.5">
                            {selectedProperty.name} · {selectedProperty.city}
                          </p>
                        </div>
                        <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                      </div>
                    ) : (
                      <p className="text-[#717171]">
                        No preferred stay picked yet — check Stay Fit scores on sample stays before moving to Upcoming or Completed.
                      </p>
                    )}
                    {trip.candidatePropertyIds.length > 0 && (
                      <p className="text-[11px] text-[#717171] tabular-nums">
                        {trip.candidatePropertyIds.length}{' '}
                        {trip.candidatePropertyIds.length === 1 ? 'stay' : 'stays'} on your shortlist
                      </p>
                    )}
                  </div>

                  {/* Preparation Progress */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#717171]">Trip checklist</span>
                      <span className="font-semibold text-[#222222] tabular-nums">
                        {readiness.checklistPct}% ({readiness.checklistCompletedCount}/
                        {readiness.checklistTotalCount})
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-[#EBEBEB] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#FF5A5F] transition-all duration-200"
                        style={{ width: `${readiness.checklistPct}%` }}
                      />
                    </div>
                  </div>

                  {/* Accurate Stage & Completion State Note */}
                  {trip.status === 'completed' ? (
                    <div className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                      <span>
                        Completed · All {readiness.checklistTotalCount} checklist tasks finished and preferred stay confirmed.
                      </span>
                    </div>
                  ) : !readiness.canMarkUpcoming ? (
                    <p className="text-xs text-[#717171] leading-relaxed">
                      <span className="font-medium text-[#222222]">Still needed for Upcoming:</span>{' '}
                      {readiness.missingForUpcoming.join(' · ')}
                    </p>
                  ) : !readiness.canMarkCompleted ? (
                    <p className="text-xs text-[#717171] leading-relaxed">
                      <span className="font-medium text-[#222222]">Ready for Upcoming.</span> To mark Completed: {readiness.missingForCompleted.join(' · ')}.
                    </p>
                  ) : (
                    <p className="text-xs text-emerald-700 font-medium">
                      All planning steps and checklist tasks are complete—ready to mark Completed.
                    </p>
                  )}

                  {cardBlocked && (
                    <div
                      role="alert"
                      className="text-xs text-[#E84B50] bg-[#FF5A5F]/10 border border-[#FF5A5F]/30 rounded-xl p-3 flex items-start gap-2"
                    >
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{cardBlocked}</span>
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-[#EBEBEB] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenStayBrief(trip.id)}
                      className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[#EBEBEB] hover:bg-[#F7F7F7] text-xs font-medium text-[#222222] whitespace-nowrap"
                    >
                      Review Stay Brief
                    </button>

                    {trip.status !== 'planning' && (
                      <button
                        type="button"
                        onClick={() => handleAttemptStatusChange(trip, 'planning')}
                        className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[#EBEBEB] hover:bg-[#F7F7F7] text-xs font-medium text-[#222222] whitespace-nowrap"
                      >
                        Move to Planning
                      </button>
                    )}
                    {trip.status !== 'upcoming' && (
                      <button
                        type="button"
                        aria-disabled={!readiness.canMarkUpcoming}
                        onClick={() => handleAttemptStatusChange(trip, 'upcoming')}
                        title={
                          readiness.canMarkUpcoming
                            ? 'Move trip to Upcoming'
                            : `Missing: ${readiness.missingForUpcoming.join(', ')}`
                        }
                        className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap transition-colors ${
                          readiness.canMarkUpcoming
                            ? 'border-[#EBEBEB] hover:bg-[#F7F7F7] text-[#222222]'
                            : 'border-[#EBEBEB] bg-[#F7F7F7] text-[#717171] opacity-70 cursor-not-allowed'
                        }`}
                      >
                        Move to Upcoming
                      </button>
                    )}
                    {trip.status !== 'completed' && (
                      <button
                        type="button"
                        aria-disabled={!readiness.canMarkCompleted}
                        onClick={() => handleAttemptStatusChange(trip, 'completed')}
                        title={
                          readiness.canMarkCompleted
                            ? 'Mark trip Completed'
                            : `Missing: ${readiness.missingForCompleted.join(', ')}`
                        }
                        className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap transition-colors ${
                          readiness.canMarkCompleted
                            ? 'border-[#EBEBEB] hover:bg-[#F7F7F7] text-[#222222]'
                            : 'border-[#EBEBEB] bg-[#F7F7F7] text-[#717171] opacity-70 cursor-not-allowed'
                        }`}
                      >
                        Mark Completed
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenTripWorkspace(trip.id)}
                    className="min-h-[38px] px-4 py-1.5 rounded-lg bg-[#222222] hover:bg-[#333333] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <span>Open workspace</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={Briefcase}
          title={
            activeTab === 'planning'
              ? 'No trips in Planning yet'
              : activeTab === 'upcoming'
                ? 'Nothing moved to Upcoming yet'
                : 'No completed trips yet'
          }
          description={
            activeTab === 'planning'
              ? 'Start a Stay Brief to get everyone’s must-haves, budgets, and dates out of the group chat and into one clear plan.'
              : activeTab === 'upcoming'
                ? 'Once your group confirms a destination, dates, and a preferred stay, move your trip here to finish checklists and day-by-day plans.'
                : 'Trips appear here once their Stay Brief, dates, preferred stay, and full checklist are complete and you mark them Completed.'
          }
          primaryActionLabel="Start a trip"
          onPrimaryAction={onStartNewTrip}
          secondaryActionLabel={
            trips.length === 0 ? 'Try a sample group trip' : undefined
          }
          onSecondaryAction={trips.length === 0 ? onLoadDemoTrip : undefined}
        />
      )}
    </div>
  );
};
