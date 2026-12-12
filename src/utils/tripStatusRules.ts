import { DEMO_PROPERTIES } from '../data/properties';
import { TripBrief, TripStatus } from '../types';
import { getNightsCount } from './stayBriefSummary';

export interface TripReadiness {
  hasSavedBrief: boolean;
  hasConfirmedDestination: boolean;
  hasConfirmedDates: boolean;
  hasPreferredStay: boolean;
  hasChecklistItems: boolean;
  checklistCompletedCount: number;
  checklistTotalCount: number;
  checklistPct: number;
  checklistComplete: boolean;
  missingForUpcoming: string[];
  missingForCompleted: string[];
  canMarkUpcoming: boolean;
  canMarkCompleted: boolean;
}

export interface StatusTransitionCheck {
  allowed: boolean;
  reason: string | null;
  missingItems: string[];
}

export function evaluateTripReadiness(trip: TripBrief): TripReadiness {
  const hasSavedBrief = Boolean(trip.briefSaved && trip.name.trim().length > 0);
  const hasConfirmedDestination =
    !trip.flexibleDestination && trip.destination.trim().length > 0;
  const hasConfirmedDates =
    !trip.flexibleDates &&
    getNightsCount(trip.checkIn, trip.checkOut, false) !== null;
  const hasPreferredStay = Boolean(
    trip.selectedPropertyId &&
      DEMO_PROPERTIES.some((p) => p.id === trip.selectedPropertyId)
  );

  const checklistTotalCount = trip.checklist.length;
  const checklistCompletedCount = trip.checklist.filter((c) => c.completed).length;
  const hasChecklistItems = checklistTotalCount > 0;
  const checklistPct = hasChecklistItems
    ? Math.round((checklistCompletedCount / checklistTotalCount) * 100)
    : 0;
  const checklistComplete =
    hasChecklistItems && checklistCompletedCount === checklistTotalCount;

  const missingForUpcoming: string[] = [];
  if (!hasSavedBrief) missingForUpcoming.push('Save your Stay Brief');
  if (!hasConfirmedDestination) missingForUpcoming.push('Confirm a destination');
  if (!hasConfirmedDates) missingForUpcoming.push('Lock in check-in and check-out dates');
  if (!hasPreferredStay) missingForUpcoming.push('Choose a preferred stay');

  const missingForCompleted: string[] = [...missingForUpcoming];
  if (!hasChecklistItems) {
    missingForCompleted.push('Add at least one trip checklist task and mark it done');
  } else if (!checklistComplete) {
    missingForCompleted.push(
      `Finish all trip checklist tasks (${checklistCompletedCount} of ${checklistTotalCount} done)`
    );
  }

  return {
    hasSavedBrief,
    hasConfirmedDestination,
    hasConfirmedDates,
    hasPreferredStay,
    hasChecklistItems,
    checklistCompletedCount,
    checklistTotalCount,
    checklistPct,
    checklistComplete,
    missingForUpcoming,
    missingForCompleted,
    canMarkUpcoming: missingForUpcoming.length === 0,
    canMarkCompleted: missingForCompleted.length === 0,
  };
}

export function canTransitionTripStatus(
  trip: TripBrief,
  targetStatus: TripStatus
): StatusTransitionCheck {
  if (targetStatus === 'planning') {
    return { allowed: true, reason: null, missingItems: [] };
  }

  const readiness = evaluateTripReadiness(trip);

  if (targetStatus === 'upcoming') {
    if (readiness.canMarkUpcoming) {
      return { allowed: true, reason: null, missingItems: [] };
    }
    return {
      allowed: false,
      missingItems: readiness.missingForUpcoming,
      reason: `Cannot move to Upcoming yet: ${readiness.missingForUpcoming.join(' · ')}.`,
    };
  }

  // targetStatus === 'completed'
  if (readiness.canMarkCompleted) {
    return { allowed: true, reason: null, missingItems: [] };
  }
  return {
    allowed: false,
    missingItems: readiness.missingForCompleted,
    reason: `Cannot mark Completed yet: ${readiness.missingForCompleted.join(' · ')}.`,
  };
}

/**
 * Ensures stored or edited trips never remain in an invalid status
 * (for example, 'completed' with an incomplete checklist or missing preferred stay).
 */
export function enforceValidTripStatus(trip: TripBrief): {
  trip: TripBrief;
  downgradeReason: string | null;
} {
  const readiness = evaluateTripReadiness(trip);

  if (trip.status === 'completed' && !readiness.canMarkCompleted) {
    if (readiness.canMarkUpcoming) {
      return {
        trip: { ...trip, status: 'upcoming' },
        downgradeReason:
          'Moved back to Upcoming because the trip checklist is no longer 100% complete.',
      };
    }
    return {
      trip: { ...trip, status: 'planning' },
      downgradeReason:
        'Moved back to Planning because essential details (preferred stay, destination, or dates) are no longer complete.',
    };
  }

  if (trip.status === 'upcoming' && !readiness.canMarkUpcoming) {
    return {
      trip: { ...trip, status: 'planning' },
      downgradeReason:
        'Moved back to Planning because essential details (preferred stay, destination, or dates) are missing.',
    };
  }

  return { trip, downgradeReason: null };
}
