import { PRIORITY_LABELS, TRIP_TYPE_META } from '../data/properties';
import { TripBrief } from '../types';
import { formatMoney } from './currency';

export function getNightsCount(checkIn: string, checkOut: string, flexibleDates: boolean): number | null {
  if (flexibleDates || !checkIn || !checkOut) return null;
  const start = new Date(checkIn + 'T00:00:00');
  const end = new Date(checkOut + 'T00:00:00');
  const diff = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
  return diff > 0 ? diff : null;
}

export function formatTravellerSummary(trip: Pick<TripBrief, 'adults' | 'children' | 'infants'>): string {
  const parts: string[] = [];
  parts.push(`${trip.adults} ${trip.adults === 1 ? 'adult' : 'adults'}`);
  if (trip.children > 0) {
    parts.push(`${trip.children} ${trip.children === 1 ? 'child' : 'children'}`);
  }
  if (trip.infants > 0) {
    parts.push(`${trip.infants} ${trip.infants === 1 ? 'infant' : 'infants'}`);
  }
  return parts.join(', ');
}

export function getTotalTravellers(trip: Pick<TripBrief, 'adults' | 'children' | 'infants'>): number {
  return trip.adults + trip.children + trip.infants;
}

export function formatDateRange(trip: Pick<TripBrief, 'checkIn' | 'checkOut' | 'flexibleDates'>): string {
  if (trip.flexibleDates || !trip.checkIn || !trip.checkOut) {
    return 'Flexible dates';
  }
  const fmt = (iso: string) =>
    new Date(iso + 'T00:00:00').toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  const nights = getNightsCount(trip.checkIn, trip.checkOut, false);
  return `${fmt(trip.checkIn)} – ${fmt(trip.checkOut)}${nights ? ` (${nights} ${nights === 1 ? 'night' : 'nights'})` : ''}`;
}

/**
 * Generates the "What a Good Stay Looks Like" natural-language summary
 * strictly from actual user-entered Stay Brief data without inventing facts.
 */
export function generateStayBriefNarrative(trip: TripBrief): string {
  const tripLabel = TRIP_TYPE_META[trip.tripType]?.title.toLowerCase() ?? 'trip';
  const nights = getNightsCount(trip.checkIn, trip.checkOut, trip.flexibleDates);
  const durationClause = nights
    ? `a ${nights}-night ${tripLabel}`
    : trip.flexibleDates
      ? `a ${tripLabel} with flexible dates`
      : `a ${tripLabel}`;

  const destinationClause = trip.flexibleDestination || !trip.destination.trim()
    ? 'with destination still open'
    : `in ${trip.destination.trim()}${trip.neighbourhood.trim() ? ` (around ${trip.neighbourhood.trim()})` : ''}`;

  const travellerClause = formatTravellerSummary(trip);

  const nonNegotiables = trip.priorities
    .filter((p) => p.nonNegotiable)
    .map((p) => PRIORITY_LABELS[p.key].label.toLowerCase());

  const otherPriorities = trip.priorities
    .filter((p) => !p.nonNegotiable)
    .sort((a, b) => a.rank - b.rank)
    .slice(0, 4)
    .map((p) => PRIORITY_LABELS[p.key].label.toLowerCase());

  const locationPrefClause =
    trip.locationPreference && trip.locationPreference !== 'any'
      ? ` with a preference for a ${trip.locationPreference} setting`
      : '';

  const sentence1 = `You’re planning ${durationClause} ${destinationClause}${locationPrefClause} for ${travellerClause}.`;

  let sentence2 = '';
  if (nonNegotiables.length > 0 && otherPriorities.length > 0) {
    sentence2 = `Deal-breakers for this stay are ${joinNatural(nonNegotiables)}, alongside top wishes like ${joinNatural(otherPriorities)}.`;
  } else if (nonNegotiables.length > 0) {
    sentence2 = `Your group’s non-negotiables are ${joinNatural(nonNegotiables)}.`;
  } else if (otherPriorities.length > 0) {
    sentence2 = `What matters most to everyone is ${joinNatural(otherPriorities)}.`;
  } else {
    sentence2 = `No specific stay priorities have been set yet.`;
  }

  const bedroomClause =
    trip.minBedrooms > 0 ? ` You need at least ${trip.minBedrooms} separate ${trip.minBedrooms === 1 ? 'bedroom' : 'bedrooms'}.` : '';

  const accessClause =
    trip.accessibilityNeeds && trip.accessibilityNeeds.length > 0
      ? ` Accessibility needs: ${trip.accessibilityNeeds.join(', ')}.`
      : '';

  const specialClause =
    trip.specialRequirements && trip.specialRequirements.trim()
      ? ` Extra notes: ${trip.specialRequirements.trim()}.`
      : '';

  const totalPeople = getTotalTravellers(trip);
  const perPersonNote =
    trip.showPerPerson && totalPeople > 1
      ? ` (around ${formatMoney(Math.round(trip.totalBudget / totalPeople), trip.currency)} per person)`
      : '';

  const flexLabel =
    trip.budgetFlexibility === 'strict'
      ? 'kept as a hard limit'
      : trip.budgetFlexibility === 'moderate'
        ? 'with about 15% wriggle room if needed'
        : 'with flexibility for the right place';

  const sentence3 =
    trip.totalBudget > 0
      ? `The group feels comfortable spending around ${formatMoney(trip.totalBudget, trip.currency)}${perPersonNote}, ${flexLabel}.`
      : 'No budget target has been set yet.';

  return `${sentence1} ${sentence2}${bedroomClause}${accessClause}${specialClause} ${sentence3}`.trim();
}

function joinNatural(items: string[]): string {
  if (items.length === 0) return '';
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}
