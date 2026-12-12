import { CATEGORY_LABELS, PRIORITY_LABELS } from '../data/properties';
import {
  AttributeStatus,
  DemoProperty,
  PriorityKey,
  StayFitCategoryResult,
  StayFitEvaluation,
  TripBrief,
} from '../types';
import { convertFromUsd, formatMoney } from './currency';
import { getNightsCount, getTotalTravellers } from './stayBriefSummary';

export function evaluateStayFit(
  property: DemoProperty,
  trip: TripBrief,
  organiserName = 'You (organiser)'
): StayFitEvaluation {
  const breakdown: StayFitCategoryResult[] = [];
  const works: string[] = [];
  const mismatches: string[] = [];
  const unknowns: string[] = [];
  const tradeOffs: string[] = [...property.tradeOffNotes];

  const nights = getNightsCount(trip.checkIn, trip.checkOut, trip.flexibleDates) ?? 5;
  const totalTravellers = getTotalTravellers(trip);
  const groupActive = trip.tripType !== 'solo' && !trip.groupSkipped;
  const respondedCompanions = groupActive
    ? trip.companions.filter((c) => c.inviteStatus === 'responded')
    : [];
  const pendingCompanions = groupActive
    ? trip.companions.filter((c) => c.inviteStatus !== 'responded')
    : [];

  const consideredTravellers = [
    organiserName,
    ...respondedCompanions.map((c) => c.name),
  ];
  const excludedTravellers = pendingCompanions.map((c) => c.name);

  // Track who asked for each priority & which priorities are non-negotiable
  const priorityRequesters = new Map<PriorityKey, Set<string>>();
  const addRequester = (key: PriorityKey, who: string) => {
    const existing = priorityRequesters.get(key) ?? new Set<string>();
    existing.add(who);
    priorityRequesters.set(key, existing);
  };

  trip.priorities.forEach((p) => addRequester(p.key, organiserName));
  respondedCompanions.forEach((c) => {
    c.mustHaves.forEach((k) => addRequester(k, c.name));
    c.niceToHaves.forEach((k) => addRequester(k, c.name));
  });

  const getRequesters = (keys: PriorityKey[], fallback: string[] = [organiserName]): string[] => {
    const names = new Set<string>();
    keys.forEach((k) => {
      priorityRequesters.get(k)?.forEach((n) => names.add(n));
    });
    return names.size > 0 ? Array.from(names) : fallback;
  };

  const nonNegotiableKeys = new Set<PriorityKey>(
    trip.priorities.filter((p) => p.nonNegotiable).map((p) => p.key)
  );
  respondedCompanions.forEach((c) => {
    c.mustHaves.forEach((k) => nonNegotiableKeys.add(k));
  });

  const allSelectedKeys = new Set<PriorityKey>(trip.priorities.map((p) => p.key));
  respondedCompanions.forEach((c) => {
    c.mustHaves.forEach((k) => allSelectedKeys.add(k));
    c.niceToHaves.forEach((k) => allSelectedKeys.add(k));
  });

  // 1. Space & Sleeping Arrangements
  {
    const isNonNeg = nonNegotiableKeys.has('bedrooms') || nonNegotiableKeys.has('bathrooms');
    const max = isNonNeg ? 22 : 16;
    const capacityOk = property.guestCapacity >= totalTravellers;
    const requestedBedrooms = Math.max(
      trip.minBedrooms,
      trip.adults > 2 ? Math.ceil(trip.adults / 2) : 1
    );
    const bedroomsOk = property.bedrooms >= requestedBedrooms;
    const requesters = getRequesters(['bedrooms', 'bathrooms'], consideredTravellers);

    if (capacityOk && bedroomsOk) {
      breakdown.push({
        category: 'Space & sleeping',
        priorityWeightLabel: isNonNeg ? 'Must-have' : 'Core check',
        requestedBy: requesters,
        earned: max,
        max,
        status: 'match',
        explanation: `Sleeps up to ${property.guestCapacity} across ${property.bedrooms} ${
          property.bedrooms === 1 ? 'bedroom' : 'bedrooms'
        } and ${property.bathrooms} ${
          property.bathrooms === 1 ? 'bathroom' : 'bathrooms'
        } for your group of ${totalTravellers}.`,
      });
      works.push(
        `Room for all ${totalTravellers} ${totalTravellers === 1 ? 'person' : 'people'} with ${
          property.bedrooms
        } ${property.bedrooms === 1 ? 'bedroom' : 'bedrooms'} and ${property.bathrooms} ${
          property.bathrooms === 1 ? 'bathroom' : 'bathrooms'
        }.`
      );
    } else if (capacityOk && !bedroomsOk) {
      const earned = Math.round(max * 0.45);
      breakdown.push({
        category: 'Space & sleeping',
        priorityWeightLabel: isNonNeg ? 'Must-have' : 'Core check',
        requestedBy: requesters,
        earned,
        max,
        status: 'partial',
        explanation: `Fits ${totalTravellers} guests overall, though it has ${property.bedrooms} ${
          property.bedrooms === 1 ? 'bedroom' : 'bedrooms'
        } instead of the ${requestedBedrooms} requested.`,
      });
      mismatches.push(
        `Fewer private bedrooms (${property.bedrooms}) than your Stay Brief asks for (${requestedBedrooms}).`
      );
    } else {
      breakdown.push({
        category: 'Space & sleeping',
        priorityWeightLabel: isNonNeg ? 'Must-have' : 'Core check',
        requestedBy: requesters,
        earned: 0,
        max,
        status: 'mismatch',
        explanation: `Listed capacity (${property.guestCapacity}) is smaller than your group of ${totalTravellers}.`,
      });
      mismatches.push(
        `Sleeps up to ${property.guestCapacity}, which is too tight for ${totalTravellers} travellers.`
      );
    }
  }

  // 2. Budget Fit (shared target + individual companion budget ceilings)
  if (trip.totalBudget > 0) {
    const isNonNeg = nonNegotiableKeys.has('value');
    const max = isNonNeg ? 20 : 16;
    const nightlyConverted = convertFromUsd(property.illustrativeNightlyUsd, trip.currency);
    const estimatedTotal = nightlyConverted * nights;
    const perPersonEstimated = Math.round(estimatedTotal / Math.max(1, totalTravellers));
    const flexMultiplier =
      trip.budgetFlexibility === 'strict'
        ? 1.0
        : trip.budgetFlexibility === 'moderate'
          ? 1.15
          : 1.3;

    const companionLimitGaps = respondedCompanions
      .filter((c) => typeof c.budgetLimit === 'number' && c.budgetLimit > 0 && perPersonEstimated > c.budgetLimit)
      .map((c) => `${c.name} (${formatMoney(c.budgetLimit!, trip.currency)})`);

    const requesters = getRequesters(['value'], consideredTravellers);

    if (estimatedTotal <= trip.totalBudget && companionLimitGaps.length === 0) {
      breakdown.push({
        category: 'Budget fit',
        priorityWeightLabel: isNonNeg ? 'Must-have' : 'Target budget',
        requestedBy: requesters,
        earned: max,
        max,
        status: 'match',
        explanation: `Estimated ${nights}-night total (${formatMoney(
          estimatedTotal,
          trip.currency
        )}) stays within your ${formatMoney(trip.totalBudget, trip.currency)} budget${
          totalTravellers > 1
            ? ` (~${formatMoney(perPersonEstimated, trip.currency)} per person)`
            : ''
        }.`,
      });
      works.push(
        `Estimated ${nights}-night stay (${formatMoney(
          estimatedTotal,
          trip.currency
        )}) stays within your ${formatMoney(trip.totalBudget, trip.currency)} budget.`
      );
    } else if (estimatedTotal <= trip.totalBudget && companionLimitGaps.length > 0) {
      const earned = Math.round(max * 0.6);
      breakdown.push({
        category: 'Budget fit',
        priorityWeightLabel: isNonNeg ? 'Must-have' : 'Target budget',
        requestedBy: requesters,
        earned,
        max,
        status: 'partial',
        explanation: `Within the group total (${formatMoney(
          estimatedTotal,
          trip.currency
        )}), but ~${formatMoney(
          perPersonEstimated,
          trip.currency
        )} per person exceeds the individual ceiling for ${companionLimitGaps.join(', ')}.`,
      });
      tradeOffs.push(
        `Per-person estimate (~${formatMoney(
          perPersonEstimated,
          trip.currency
        )}) is over the comfort cap for ${companionLimitGaps.join(', ')}.`
      );
    } else if (estimatedTotal <= trip.totalBudget * flexMultiplier) {
      const earned = Math.round(max * 0.55);
      const overPct = Math.round(((estimatedTotal - trip.totalBudget) / trip.totalBudget) * 100);
      breakdown.push({
        category: 'Budget fit',
        priorityWeightLabel: isNonNeg ? 'Must-have' : 'Target budget',
        requestedBy: requesters,
        earned,
        max,
        status: 'partial',
        explanation: `Estimated ${nights}-night total (${formatMoney(
          estimatedTotal,
          trip.currency
        )}) runs ${overPct}% over your base target, though within your flexibility range.`,
      });
      tradeOffs.push(
        `Estimated ${nights}-night total (${formatMoney(
          estimatedTotal,
          trip.currency
        )}) sits slightly above your ${formatMoney(trip.totalBudget, trip.currency)} target.`
      );
    } else {
      breakdown.push({
        category: 'Budget fit',
        priorityWeightLabel: isNonNeg ? 'Must-have' : 'Target budget',
        requestedBy: requesters,
        earned: 0,
        max,
        status: 'mismatch',
        explanation: `Estimated ${nights}-night total (${formatMoney(
          estimatedTotal,
          trip.currency
        )}) goes above your ${formatMoney(trip.totalBudget, trip.currency)} ceiling.`,
      });
      mismatches.push(
        `Estimated ${nights}-night cost (${formatMoney(
          estimatedTotal,
          trip.currency
        )}) sits over your ${formatMoney(trip.totalBudget, trip.currency)} budget.`
      );
    }
  }

  // 3. Location Fit (including companion location preferences)
  {
    const isNonNeg = nonNegotiableKeys.has('location') || nonNegotiableKeys.has('attractions');
    const max = isNonNeg ? 16 : 12;
    const dest = trip.destination.trim().toLowerCase();
    const matchesDest =
      trip.flexibleDestination ||
      !dest ||
      property.city.toLowerCase().includes(dest) ||
      property.country.toLowerCase().includes(dest) ||
      property.neighbourhood.toLowerCase().includes(dest) ||
      dest.includes(property.city.toLowerCase());

    const matchesSettingPref =
      !trip.locationPreference ||
      trip.locationPreference === 'any' ||
      property.locationSetting === trip.locationPreference;

    const companionLocClashes = respondedCompanions
      .filter((c) => {
        if (c.preferredLocation === 'flexible') return false;
        if (c.preferredLocation === 'coastal') {
          return property.locationSetting !== 'coastal' && property.locationSetting !== 'rural';
        }
        return property.locationSetting !== c.preferredLocation;
      })
      .map((c) => `${c.name} prefers ${c.preferredLocation}`);

    const requesters = getRequesters(['location', 'attractions'], consideredTravellers);

    if (matchesDest) {
      if (allSelectedKeys.has('attractions') && property.capabilities.nearAttractions === 'unavailable') {
        const earned = Math.round(max * 0.5);
        breakdown.push({
          category: 'Location fit',
          priorityWeightLabel: isNonNeg ? 'Must-have' : 'Priority',
          requestedBy: requesters,
          earned,
          max,
          status: 'partial',
          explanation: `Located in ${property.city}, though you’ll need transit to reach main sights (${property.distanceToCenterNote}).`,
        });
        tradeOffs.push(`Further from main sights (${property.distanceToCenterNote}).`);
      } else if (!matchesSettingPref || companionLocClashes.length > 0) {
        const earned = Math.round(max * 0.6);
        const detail = !matchesSettingPref
          ? `its ${property.locationSetting} feel differs from the ${trip.locationPreference} setting in your brief`
          : companionLocClashes.join('; ');
        breakdown.push({
          category: 'Location fit',
          priorityWeightLabel: isNonNeg ? 'Must-have' : 'Priority',
          requestedBy: requesters,
          earned,
          max,
          status: 'partial',
          explanation: `In ${property.city}, though ${detail}.`,
        });
        tradeOffs.push(`Location trade-off: ${detail}.`);
      } else {
        breakdown.push({
          category: 'Location fit',
          priorityWeightLabel: isNonNeg ? 'Must-have' : 'Priority',
          requestedBy: requesters,
          earned: max,
          max,
          status: 'match',
          explanation:
            trip.flexibleDestination || !dest
              ? `${property.neighbourhood}, ${property.city} aligns with your ${property.locationSetting} setting preference (${property.distanceToCenterNote}).`
              : `In your chosen destination (${property.city}, ${property.country}) — ${property.distanceToCenterNote}.`,
        });
        works.push(`Located in ${property.neighbourhood}, ${property.city} (${property.locationSetting} feel).`);
      }
    } else {
      breakdown.push({
        category: 'Location fit',
        priorityWeightLabel: isNonNeg ? 'Must-have' : 'Priority',
        requestedBy: requesters,
        earned: 0,
        max,
        status: 'mismatch',
        explanation: `This sample stay is in ${property.city}, ${property.country}, while your Stay Brief is set for ${trip.destination}.`,
      });
      mismatches.push(`In ${property.city} instead of ${trip.destination}.`);
    }
  }

  // 4. Preferred Property Type (organiser + companion types)
  if (trip.preferredPropertyType !== 'any') {
    const max = 10;
    if (property.categories.includes(trip.preferredPropertyType)) {
      breakdown.push({
        category: 'Stay style',
        priorityWeightLabel: 'Preference',
        requestedBy: [organiserName],
        earned: max,
        max,
        status: 'match',
        explanation: `Matches your preference for ${CATEGORY_LABELS[
          trip.preferredPropertyType
        ].toLowerCase()}.`,
      });
      works.push(`Matches your preferred style (${property.propertyTypeLabel}).`);
    } else {
      breakdown.push({
        category: 'Stay style',
        priorityWeightLabel: 'Preference',
        requestedBy: [organiserName],
        earned: 0,
        max,
        status: 'mismatch',
        explanation: `Listed as ${property.propertyTypeLabel}, rather than the ${CATEGORY_LABELS[
          trip.preferredPropertyType
        ].toLowerCase()} in your brief.`,
      });
      tradeOffs.push(
        `Different home style (${property.propertyTypeLabel}) than your Stay Brief’s ${CATEGORY_LABELS[
          trip.preferredPropertyType
        ].toLowerCase()} preference.`
      );
    }
  }

  // 5. Evaluate Priority-Driven Capability Rules (strictly awarding 0 for unknown!)
  const evaluateCapability = (
    key: PriorityKey,
    categoryLabel: string,
    status: AttributeStatus,
    matchText: string,
    mismatchText: string,
    unknownText: string,
    extraRequesters: string[] = []
  ) => {
    const isNonNeg = nonNegotiableKeys.has(key);
    const max = isNonNeg ? 16 : 10;
    const requestedBy = getRequesters([key], extraRequesters.length > 0 ? extraRequesters : [organiserName]);

    if (status === 'confirmed') {
      breakdown.push({
        category: categoryLabel,
        priorityWeightLabel: isNonNeg ? 'Must-have' : 'Priority',
        requestedBy,
        earned: max,
        max,
        status: 'match',
        explanation: matchText,
      });
      works.push(matchText);
    } else if (status === 'unavailable') {
      breakdown.push({
        category: categoryLabel,
        priorityWeightLabel: isNonNeg ? 'Must-have' : 'Priority',
        requestedBy,
        earned: 0,
        max,
        status: 'mismatch',
        explanation: mismatchText,
      });
      mismatches.push(mismatchText);
    } else {
      // STRICT RULE: Unknown information MUST NOT receive positive points
      breakdown.push({
        category: categoryLabel,
        priorityWeightLabel: isNonNeg ? 'Must-have' : 'Priority',
        requestedBy,
        earned: 0,
        max,
        status: 'unknown',
        explanation: unknownText,
      });
      unknowns.push(unknownText);
    }
  };

  if (allSelectedKeys.has('privacy')) {
    evaluateCapability(
      'privacy',
      'Privacy',
      property.capabilities.highPrivacy,
      'Entire private property without shared interior spaces.',
      'Shared living zones reduce individual privacy.',
      'Privacy separation between bedrooms is not verified.'
    );
  }

  if (allSelectedKeys.has('accessibility') || (trip.accessibilityNeeds && trip.accessibilityNeeds.length > 0)) {
    evaluateCapability(
      'accessibility',
      'Accessibility',
      property.capabilities.accessibilityStepFree,
      property.accessibilitySummary ?? 'Step-free access noted in sample data.',
      property.accessibilitySummary ?? 'Stairs or narrow thresholds prevent step-free access.',
      property.accessibilitySummary ?? 'Accessibility measurements are unverified in sample data.'
    );
  }

  if (allSelectedKeys.has('child_friendly') || trip.children > 0 || trip.infants > 0) {
    evaluateCapability(
      'child_friendly',
      'Family suitability',
      property.capabilities.childFriendly,
      'Family-friendly amenities or layout confirmed in sample listing.',
      'Not designed for young children (e.g., unfenced water or steep drops).',
      'Child-safety gear and stair gates are not verified in sample data.'
    );
  }

  if (allSelectedKeys.has('workspace')) {
    evaluateCapability(
      'workspace',
      'Workspace',
      property.capabilities.workspace,
      'Dedicated work desk and seating confirmed in sample details.',
      'No dedicated ergonomic workspace in this stay.',
      'Dedicated workspace suitability has not been verified.'
    );
  }

  if (allSelectedKeys.has('internet')) {
    evaluateCapability(
      'internet',
      'Internet information',
      property.capabilities.internetVerified,
      property.capabilities.internetNote
        ? `Sample Wi-Fi details provided (${property.capabilities.internetNote}).`
        : 'High-speed Wi-Fi details provided in sample data.',
      'Internet connectivity is limited or unavailable.',
      'Exact Wi-Fi speed and call stability have not been verified.'
    );
  }

  if (allSelectedKeys.has('kitchen')) {
    evaluateCapability(
      'kitchen',
      'Kitchen facilities',
      property.capabilities.kitchen,
      'Kitchen facilities confirmed for preparing shared meals.',
      'No full kitchen available.',
      'Specific kitchen appliance inventory is not verified.'
    );
  }

  if (allSelectedKeys.has('pet_friendly')) {
    evaluateCapability(
      'pet_friendly',
      'Pet-friendly accommodation',
      property.capabilities.petFriendly,
      'Pets are welcomed according to sample house rules.',
      'Pets are not permitted in this sample listing.',
      'Pet approval requires clarification and is unconfirmed.'
    );
  }

  if (allSelectedKeys.has('outdoor_space')) {
    evaluateCapability(
      'outdoor_space',
      'Outdoor space',
      property.capabilities.outdoorSpace,
      'Includes private outdoor balcony, garden, or terrace.',
      'No private outdoor terrace, balcony, or garden.',
      'Outdoor seating details are unverified.'
    );
  }

  if (allSelectedKeys.has('quiet')) {
    evaluateCapability(
      'quiet',
      'Quiet environment',
      property.capabilities.quietEnvironment,
      'Situated in a calm residential or rural setting.',
      'Central urban location may carry daytime or evening street noise.',
      'Acoustic insulation and street noise levels are unverified.'
    );
  }

  if (allSelectedKeys.has('luxury')) {
    evaluateCapability(
      'luxury',
      'Luxury amenities',
      property.capabilities.luxuryAmenities,
      'Includes standout architectural finishes or feature amenities.',
      'Focused on practical comfort rather than luxury amenities.',
      'Premium amenity specs are unverified.'
    );
  }

  if (allSelectedKeys.has('property_size') || allSelectedKeys.has('comfort')) {
    evaluateCapability(
      allSelectedKeys.has('property_size') ? 'property_size' : 'comfort',
      'Living space & comfort',
      property.capabilities.spaciousLayout,
      'Spacious shared living and dining areas for relaxing together.',
      'Compact floorplan — less room for spreading out indoors.',
      'Room square footage is unverified.'
    );
  }

  if (allSelectedKeys.has('cancellation')) {
    const isNonNeg = nonNegotiableKeys.has('cancellation');
    const max = isNonNeg ? 14 : 8;
    const requestedBy = getRequesters(['cancellation']);
    if (property.cancellationPolicy === 'flexible') {
      breakdown.push({
        category: 'Cancellation flexibility',
        priorityWeightLabel: isNonNeg ? 'Must-have' : 'Priority',
        requestedBy,
        earned: max,
        max,
        status: 'match',
        explanation: property.cancellationNote,
      });
      works.push('Flexible cancellation terms give you room if plans shift.');
    } else if (property.cancellationPolicy === 'moderate') {
      breakdown.push({
        category: 'Cancellation flexibility',
        priorityWeightLabel: isNonNeg ? 'Must-have' : 'Priority',
        requestedBy,
        earned: Math.round(max * 0.6),
        max,
        status: 'partial',
        explanation: property.cancellationNote,
      });
      tradeOffs.push('Moderate cancellation window rather than fully flexible terms.');
    } else {
      breakdown.push({
        category: 'Cancellation flexibility',
        priorityWeightLabel: isNonNeg ? 'Must-have' : 'Priority',
        requestedBy,
        earned: 0,
        max,
        status: 'mismatch',
        explanation: property.cancellationNote,
      });
      mismatches.push('Strict cancellation terms clash with your group’s need for flexibility.');
    }
  }

  // Always include any remaining property-specific unknown notes transparently
  property.unknownDetails.forEach((detail) => {
    if (!unknowns.some((u) => u.toLowerCase().includes(detail.slice(0, 14).toLowerCase()))) {
      unknowns.push(detail);
    }
  });

  const totalEarned = breakdown.reduce((sum, item) => sum + item.earned, 0);
  const totalMax = breakdown.reduce((sum, item) => sum + item.max, 0);
  const unknownMax = breakdown
    .filter((item) => item.status === 'unknown')
    .reduce((sum, item) => sum + item.max, 0);
  const knownCount = breakdown.filter((item) => item.status !== 'unknown').length;
  const hasMeaningfulBrief =
    allSelectedKeys.size > 0 || trip.totalBudget > 0 || !trip.flexibleDestination;

  // Reliability guard: if brief lacks meaningful criteria OR >50% of weighted points are unverified,
  // do not show a misleading numeric score.
  const unknownShare = totalMax > 0 ? unknownMax / totalMax : 1;
  const isReliable =
    hasMeaningfulBrief &&
    totalMax > 0 &&
    knownCount >= 2 &&
    unknownShare <= 0.5;

  const rawScore = totalMax > 0 ? Math.round((totalEarned / totalMax) * 100) : 0;
  const overallScore = isReliable ? rawScore : null;

  const nonNegFailedOrUnknown = breakdown.filter(
    (b) =>
      b.priorityWeightLabel === 'Must-have' &&
      (b.status === 'mismatch' || b.status === 'unknown')
  );

  let confidenceLabel = 'Balanced fit with clear trade-offs';
  let reliabilityNote: string | undefined;

  if (!isReliable) {
    confidenceLabel = 'Needs verification before scoring';
    reliabilityNote = !hasMeaningfulBrief
      ? 'Add priorities, a budget, or a destination to your Stay Brief so we can calculate a meaningful fit score.'
      : `Over half (${Math.round(
          unknownShare * 100
        )}%) of the weighted checks in your brief aren’t confirmed in this sample listing, so showing a single score would be misleading.`;
  } else if (rawScore >= 82 && nonNegFailedOrUnknown.length === 0) {
    confidenceLabel = 'Strong fit for your brief';
  } else if (rawScore >= 62 && nonNegFailedOrUnknown.length === 0) {
    confidenceLabel = 'Good fit, with some trade-offs';
  } else if (nonNegFailedOrUnknown.length > 0) {
    confidenceLabel = 'Misses or can’t confirm a must-have';
  } else if (rawScore >= 45) {
    confidenceLabel = 'Mixed fit — weigh the gaps';
  } else {
    confidenceLabel = 'Low fit for your brief';
  }

  const matchedCategories = breakdown.filter((b) => b.status === 'match').length;
  const partialCategories = breakdown.filter((b) => b.status === 'partial').length;
  const mismatchCategories = breakdown.filter((b) => b.status === 'mismatch').length;
  const unknownCategories = breakdown.filter((b) => b.status === 'unknown').length;

  const scoreExplanation = isReliable
    ? `Scored ${totalEarned} of ${totalMax} weighted points across ${breakdown.length} checks (${matchedCategories} matched, ${partialCategories} partial, ${mismatchCategories} missed, ${unknownCategories} unverified at 0 pts) for ${consideredTravellers.join(', ')}.`
    : reliabilityNote!;

  // Build evidence-based summary sentence
  const topStrengths = breakdown
    .filter((b) => b.status === 'match')
    .slice(0, 2)
    .map((b) => b.category.toLowerCase());
  const topGaps = breakdown
    .filter((b) => b.status === 'mismatch')
    .slice(0, 2)
    .map((b) => b.category.toLowerCase());
  const topUnknowns = breakdown
    .filter((b) => b.status === 'unknown')
    .slice(0, 2)
    .map((b) => b.category.toLowerCase());

  const recParts: string[] = [];
  if (topStrengths.length > 0) {
    recParts.push(`Works especially well for ${topStrengths.join(' and ')}.`);
  }
  if (topGaps.length > 0) {
    recParts.push(`Falls short on ${topGaps.join(' and ')}.`);
  }
  if (topUnknowns.length > 0) {
    recParts.push(`Double-check ${topUnknowns.join(' and ')}—those details aren’t confirmed in this sample.`);
  }
  if (recParts.length === 0) {
    recParts.push('Checked against the details in this sample stay and your current Stay Brief.');
  }

  if (nonNegFailedOrUnknown.length > 0) {
    const failedLabels = nonNegFailedOrUnknown.map((f) => f.category.toLowerCase()).join(', ');
    recParts.push(`Talk through your must-haves (${failedLabels}) together before choosing this stay.`);
  }

  return {
    propertyId: property.id,
    tripId: trip.id,
    overallScore,
    isReliable,
    reliabilityNote,
    confidenceLabel,
    scoreExplanation,
    consideredTravellers,
    excludedTravellers,
    works,
    mismatches,
    unknowns,
    tradeOffs,
    recommendation: recParts.join(' '),
    breakdown,
  };
}

export function getPriorityLabel(key: PriorityKey): string {
  return PRIORITY_LABELS[key]?.label ?? key;
}
