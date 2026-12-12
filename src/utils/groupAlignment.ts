import { PRIORITY_LABELS } from '../data/properties';
import { CompanionProfile, GroupAlignmentSummary, PriorityKey, TripBrief } from '../types';
import { formatMoney } from './currency';
import { getTotalTravellers } from './stayBriefSummary';

export const SAMPLE_COMPANION_PRESETS: Array<Omit<CompanionProfile, 'id'>> = [
  {
    name: 'Alex (Sample)',
    isDemo: true,
    inviteStatus: 'responded',
    preferredType: 'apartments',
    budgetComfort: 'balanced',
    budgetLimit: 380,
    preferredLocation: 'central',
    mustHaves: ['workspace', 'internet', 'cancellation'],
    niceToHaves: ['kitchen', 'attractions'],
    dealBreakers: 'Needs dependable Wi-Fi and a quiet spot for morning calls.',
    concerns: 'Wants quiet morning acoustics and coffee shops within a short walk.',
  },
  {
    name: 'Sam (Sample)',
    isDemo: true,
    inviteStatus: 'responded',
    preferredType: 'villas',
    budgetComfort: 'comfort',
    budgetLimit: 550,
    preferredLocation: 'quiet',
    mustHaves: ['bedrooms', 'outdoor_space', 'quiet'],
    niceToHaves: ['kitchen', 'luxury'],
    dealBreakers: 'Prefers not to share a bedroom or stay on a loud late-night street.',
    concerns: 'Looks forward to a separate bedroom and peaceful evenings outdoors.',
  },
  {
    name: 'Jordan (Sample)',
    isDemo: true,
    inviteStatus: 'responded',
    preferredType: 'entire_homes',
    budgetComfort: 'budget',
    budgetLimit: 280,
    preferredLocation: 'flexible',
    mustHaves: ['kitchen', 'value', 'bedrooms'],
    niceToHaves: ['bathrooms', 'outdoor_space'],
    dealBreakers: 'Needs to stick firmly to their budget cap—happy to cook breakfasts in.',
    concerns: 'Wants to keep stay costs comfortable by sharing a proper kitchen.',
  },
];

export function computeGroupAlignment(trip: TripBrief): GroupAlignmentSummary {
  const respondedCompanions = trip.companions.filter((c) => c.inviteStatus === 'responded');
  const totalParticipants = 1 + trip.companions.length;
  const respondedCount = 1 + respondedCompanions.length;

  const plannerMustHaves = trip.priorities.filter((p) => p.nonNegotiable).map((p) => p.key);
  const plannerAll = trip.priorities.map((p) => p.key);

  const priorityCounts = new Map<PriorityKey, number>();
  const addCount = (key: PriorityKey) => {
    priorityCounts.set(key, (priorityCounts.get(key) ?? 0) + 1);
  };

  new Set(plannerAll).forEach(addCount);
  respondedCompanions.forEach((c) => {
    const combined = new Set<PriorityKey>([...c.mustHaves, ...c.niceToHaves]);
    combined.forEach(addCount);
  });

  const sharedThreshold = respondedCount >= 2 ? 2 : 1;
  const sharedPriorities = Array.from(priorityCounts.entries())
    .filter(([, count]) => count >= sharedThreshold)
    .sort((a, b) => b[1] - a[1])
    .map(([key]) => key);

  const nonNegotiableSet = new Set<PriorityKey>(plannerMustHaves);
  respondedCompanions.forEach((c) => c.mustHaves.forEach((k) => nonNegotiableSet.add(k)));
  const nonNegotiables = Array.from(nonNegotiableSet);

  const conflicts: string[] = [];
  const compromises: string[] = [];

  if (respondedCompanions.length > 0) {
    // Location conflict check
    const locations = respondedCompanions
      .map((c) => c.preferredLocation)
      .filter((loc) => loc !== 'flexible');

    const plannerWantsQuiet =
      plannerAll.includes('quiet') || trip.locationPreference === 'quiet';
    const plannerWantsCentral =
      plannerAll.includes('attractions') || trip.locationPreference === 'central';

    const centralCount =
      locations.filter((l) => l === 'central').length + (plannerWantsCentral ? 1 : 0);
    const quietCount =
      locations.filter((l) => l === 'quiet').length + (plannerWantsQuiet ? 1 : 0);
    const coastalCount =
      locations.filter((l) => l === 'coastal').length +
      (trip.locationPreference === 'coastal' ? 1 : 0);

    if (centralCount > 0 && quietCount > 0) {
      conflicts.push(
        `Neighbourhood feel: ${centralCount} ${centralCount === 1 ? 'person wants' : 'people want'} to be in the middle of things, while ${quietCount} ${quietCount === 1 ? 'prefers' : 'prefer'} quieter streets.`
      );
      compromises.push(
        `Look for a residential side street just outside the centre, or an upper-floor apartment facing a quiet courtyard.`
      );
    }
    if (coastalCount > 0 && centralCount > 0) {
      conflicts.push(
        `City vs. coast: some of your group wants coastal calm while others want to step straight out into the city.`
      );
      compromises.push(
        `Consider a coastal pocket with a direct 20–30 minute train or ferry ride into town.`
      );
    }

    // Individual budget limits check
    const totalPeople = Math.max(getTotalTravellers(trip), totalParticipants);
    const perPersonShare = trip.totalBudget > 0 ? Math.round(trip.totalBudget / totalPeople) : 0;
    const explicitLimits = respondedCompanions
      .map((c) => ({ name: c.name, limit: c.budgetLimit }))
      .filter((item): item is { name: string; limit: number } => typeof item.limit === 'number' && item.limit > 0);

    if (explicitLimits.length > 0) {
      const lowest = [...explicitLimits].sort((a, b) => a.limit - b.limit)[0];
      const highest = [...explicitLimits].sort((a, b) => b.limit - a.limit)[0];

      if (perPersonShare > 0 && lowest.limit < perPersonShare) {
        conflicts.push(
          `Budget comfort: ${lowest.name}’s limit (${formatMoney(lowest.limit, trip.currency)}) is lower than the current equal share (${formatMoney(perPersonShare, trip.currency)}).`
        );
        compromises.push(
          `Aim closer to ${formatMoney(lowest.limit * totalPeople, trip.currency)} total so nobody feels stretched, or agree to split costs by bedroom size.`
        );
      } else if (highest.limit - lowest.limit >= 150) {
        conflicts.push(
          `Different budgets: individual limits range from ${formatMoney(lowest.limit, trip.currency)} (${lowest.name}) to ${formatMoney(highest.limit, trip.currency)} (${highest.name}).`
        );
        compromises.push(
          `Anchor your shortlist around the most comfortable shared ceiling and prioritise a full kitchen so meals in keep costs easy.`
        );
      }
    } else {
      const budgetTiers = new Set(respondedCompanions.map((c) => c.budgetComfort));
      if (budgetTiers.has('budget') && budgetTiers.has('comfort')) {
        conflicts.push(
          `Different comfort levels: someone is keeping a close eye on value while someone else is happy to pay more for extra comfort.`
        );
        compromises.push(
          `Agree on a comfortable nightly cap per person and choose a home with a full kitchen so shared meals balance out the stay cost.`
        );
      }
    }

    // Property type conflict check
    const types = new Set(
      respondedCompanions.map((c) => c.preferredType).filter((t) => t !== 'flexible')
    );
    if (types.size > 1) {
      conflicts.push(
        `Home style: people have different kinds of stays in mind (${Array.from(types)
          .map((t) => t.replace('_', ' '))
          .join(' vs. ')}).`
      );
      compromises.push(
        `Prioritise private bedrooms and a bit of outdoor space rather than a strict building label—usually that gives everyone what they actually want.`
      );
    }

    // Daily rhythm check
    const workspaceNeeded = nonNegotiableSet.has('workspace') || nonNegotiableSet.has('internet');
    if (workspaceNeeded && (nonNegotiableSet.has('child_friendly') || trip.children > 0)) {
      conflicts.push(
        `Different daily rhythms: quiet remote-work hours and lively family mornings can overlap in open-plan rooms.`
      );
      compromises.push(
        `Look for a layout with at least one closed-door bedroom with a desk set apart from the main living room.`
      );
    }
  }

  if (respondedCompanions.length === 0 && trip.companions.length > 0) {
    conflicts.push(
      `${trip.companions.length} ${trip.companions.length === 1 ? 'person hasn’t been' : 'people haven’t been'} included in the group summary yet.`
    );
    compromises.push(
      `Tap “Include” on their card above when you’re ready to see how everyone’s wishes line up.`
    );
  }

  return {
    respondedCount,
    totalParticipants,
    sharedPriorities,
    conflicts,
    nonNegotiables,
    compromises,
  };
}

export function formatPriorityList(keys: PriorityKey[]): string {
  return keys.map((k) => PRIORITY_LABELS[k]?.label ?? k).join(', ');
}
