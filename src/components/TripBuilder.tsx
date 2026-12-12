import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  Edit3,
  Minus,
  Plus,
  ShieldAlert,
} from 'lucide-react';
import { CATEGORY_LABELS, PRIORITY_LABELS, TRIP_TYPE_META } from '../data/properties';
import {
  BudgetFlexibility,
  CurrencyCode,
  LocationSetting,
  PriorityKey,
  PriorityPreference,
  PropertyCategory,
  TripBrief,
  TripType,
  UserProfile,
} from '../types';
import { CURRENCIES, formatMoney } from '../utils/currency';
import { createEmptyTripDraft } from '../store/useAppStore';
import { formatDateRange, formatTravellerSummary, getNightsCount, getTotalTravellers } from '../utils/stayBriefSummary';

interface TripBuilderProps {
  profile: UserProfile;
  existingTrip: TripBrief | null;
  seedType: TripType;
  seedDestination: string;
  onSaveTripBrief: (trip: TripBrief, openBriefAfter?: boolean) => void;
  onCancel: () => void;
}

const TOTAL_STEPS = 7;

const STEP_TITLES = [
  'Who is this trip for?',
  'Where is everyone dreaming of going?',
  'When are you thinking of travelling?',
  'Who’s coming along?',
  'What’s comfortable to spend?',
  'What matters most to everyone?',
  'Review your Stay Brief',
];

const ALL_PRIORITY_KEYS: PriorityKey[] = Object.keys(PRIORITY_LABELS) as PriorityKey[];

const QUICK_DESTINATIONS = ['Lisbon', 'Barcelona', 'Tokyo', 'Zermatt', 'New York', 'Bali', 'Cotswolds', 'Copenhagen'];

const LOCATION_SETTING_OPTIONS: Array<{ value: LocationSetting | 'any'; label: string }> = [
  { value: 'any', label: 'Any setting' },
  { value: 'central', label: 'Central & walkable' },
  { value: 'quiet', label: 'Quiet neighbourhood' },
  { value: 'coastal', label: 'Coastal' },
  { value: 'mountain', label: 'Mountain' },
  { value: 'rural', label: 'Countryside / Rural' },
];

const ACCESSIBILITY_NEED_OPTIONS = [
  'Step-free entry',
  'Lift / elevator access',
  'Ground-floor bedroom',
  'Wide doorways & hallway',
  'Step-free shower',
];

export const TripBuilder: React.FC<TripBuilderProps> = ({
  profile,
  existingTrip,
  seedType,
  seedDestination,
  onSaveTripBrief,
  onCancel,
}) => {
  const [step, setStep] = useState<number>(1);
  const [maxReachedStep, setMaxReachedStep] = useState<number>(existingTrip ? TOTAL_STEPS : 1);
  const [nameCustomized, setNameCustomized] = useState<boolean>(Boolean(existingTrip));
  const [prioritiesCustomized, setPrioritiesCustomized] = useState<boolean>(Boolean(existingTrip));
  const [draft, setDraft] = useState<TripBrief>(() => {
    if (existingTrip) return existingTrip;
    return createEmptyTripDraft(profile, seedType, seedDestination);
  });
  const [validationError, setValidationError] = useState<string | null>(null);

  const nightsCount = useMemo(
    () => getNightsCount(draft.checkIn, draft.checkOut, draft.flexibleDates),
    [draft.checkIn, draft.checkOut, draft.flexibleDates]
  );

  const totalTravellers = getTotalTravellers(draft);

  const validateStepNumber = (targetStep: number): boolean => {
    setValidationError(null);
    if (targetStep === 2 && !draft.flexibleDestination && !draft.destination.trim()) {
      setValidationError(
        'Enter a destination city or region, or tick “We haven’t picked a destination yet”.'
      );
      return false;
    }
    if (targetStep === 3 && !draft.flexibleDates) {
      if (!draft.checkIn || !draft.checkOut) {
        setValidationError(
          'Add both check-in and check-out dates to continue, or tick “Our dates are flexible”.'
        );
        return false;
      }
      const start = new Date(draft.checkIn + 'T00:00:00');
      const end = new Date(draft.checkOut + 'T00:00:00');
      if (end <= start) {
        setValidationError('Make sure check-out is at least one night after check-in.');
        return false;
      }
    }
    if (targetStep === 4) {
      if (!draft.name.trim()) {
        setValidationError('Give this trip a short name so you can find it later in Your Trips.');
        return false;
      }
      if (draft.adults < 1) {
        setValidationError('Every trip needs at least 1 adult—increase the adult count to continue.');
        return false;
      }
    }
    if (targetStep === 5) {
      if (draft.totalBudget < 50 || Number.isNaN(draft.totalBudget)) {
        setValidationError('Enter a target budget of at least 50 so we can estimate how sample stays fit.');
        return false;
      }
    }
    if (targetStep === 6) {
      if (draft.priorities.length === 0) {
        setValidationError('Pick at least 1 priority so your Stay Brief and Stay Fit checks know what matters.');
        return false;
      }
    }
    return true;
  };

  const validateCurrentStep = (): boolean => validateStepNumber(step);

  const handleNext = () => {
    if (!validateCurrentStep()) return;
    if (step < TOTAL_STEPS) {
      const nextStep = step + 1;
      setStep(nextStep);
      setMaxReachedStep((m) => Math.max(m, nextStep));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleBack = () => {
    setValidationError(null);
    if (step > 1) {
      setStep((s) => s - 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      onCancel();
    }
  };

  const handleSelectTripType = (type: TripType) => {
    const meta = TRIP_TYPE_META[type];
    setDraft((prev) => {
      const updatedName = nameCustomized
        ? prev.name
        : !prev.flexibleDestination && prev.destination.trim()
          ? `${prev.destination.trim()} ${meta.title}`
          : `New ${meta.title}`;

      const suggestedKeys =
        type === 'custom' && profile.defaultPriorities.length > 0
          ? profile.defaultPriorities
          : meta.suggestedPriorities;

      const suggestedPriorities: PriorityPreference[] = !prioritiesCustomized
        ? suggestedKeys.map((key, idx) => ({
            key,
            rank: idx + 1,
            nonNegotiable: idx === 0,
          }))
        : prev.priorities;

      return {
        ...prev,
        tripType: type,
        name: updatedName,
        groupSkipped: type === 'solo' && prev.companions.length === 0,
        adults: type === 'solo' ? 1 : Math.max(prev.adults, type === 'couples' ? 2 : prev.adults),
        children:
          type === 'family' && prev.children === 0 && !existingTrip ? 2 : prev.children,
        priorities: suggestedPriorities,
      };
    });
  };

  const togglePriority = (key: PriorityKey) => {
    setPrioritiesCustomized(true);
    setValidationError(null);
    setDraft((prev) => {
      const exists = prev.priorities.some((p) => p.key === key);
      if (exists) {
        const filtered = prev.priorities
          .filter((p) => p.key !== key)
          .map((p, idx) => ({ ...p, rank: idx + 1 }));
        return { ...prev, priorities: filtered };
      }
      return {
        ...prev,
        priorities: [
          ...prev.priorities,
          { key, rank: prev.priorities.length + 1, nonNegotiable: false },
        ],
      };
    });
  };

  const toggleNonNegotiable = (key: PriorityKey) => {
    setPrioritiesCustomized(true);
    setDraft((prev) => ({
      ...prev,
      priorities: prev.priorities.map((p) =>
        p.key === key ? { ...p, nonNegotiable: !p.nonNegotiable } : p
      ),
    }));
  };

  const movePriority = (key: PriorityKey, direction: 'up' | 'down') => {
    setPrioritiesCustomized(true);
    setDraft((prev) => {
      const sorted = [...prev.priorities].sort((a, b) => a.rank - b.rank);
      const idx = sorted.findIndex((p) => p.key === key);
      if (idx === -1) return prev;
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= sorted.length) return prev;
      const copy = [...sorted];
      [copy[idx], copy[targetIdx]] = [copy[targetIdx], copy[idx]];
      return {
        ...prev,
        priorities: copy.map((item, i) => ({ ...item, rank: i + 1 })),
      };
    });
  };

  const handleSaveDraft = (allowIncomplete = false) => {
    if (!allowIncomplete) {
      for (let s = 2; s <= 6; s += 1) {
        if (!validateStepNumber(s)) {
          setStep(s);
          return;
        }
      }
    }
    const cleanName =
      draft.name.trim() ||
      (!draft.flexibleDestination && draft.destination.trim()
        ? `${draft.destination.trim()} ${TRIP_TYPE_META[draft.tripType].title}`
        : `Draft ${TRIP_TYPE_META[draft.tripType].title}`);
    onSaveTripBrief(
      {
        ...draft,
        name: cleanName,
        status: existingTrip ? draft.status : 'planning',
      },
      true
    );
  };

  const sortedPriorities = [...draft.priorities].sort((a, b) => a.rank - b.rank);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Progress Header */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#717171]">
          <span className="font-medium text-[#222222] tabular-nums">
            Step {step} of {TOTAL_STEPS} ({Math.round((step / TOTAL_STEPS) * 100)}%) · {STEP_TITLES[step - 1]}
          </span>
          {step === 2 && !draft.destination.trim() && (
            <button
              type="button"
              onClick={() => handleSaveDraft(true)}
              className="font-semibold text-[#FF5A5F] hover:text-[#E84B50]"
            >
              Save for now without a destination
            </button>
          )}
        </div>
        <div
          className="w-full h-1.5 bg-[#EBEBEB] rounded-full overflow-hidden"
          role="progressbar"
          aria-valuenow={step}
          aria-valuemin={1}
          aria-valuemax={TOTAL_STEPS}
          aria-label={`Stay Brief progress: step ${step} of ${TOTAL_STEPS}`}
        >
          <div
            className="h-full bg-[#FF5A5F] transition-all duration-200"
            style={{ width: `${(step / TOTAL_STEPS) * 100}%` }}
          />
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {STEP_TITLES.map((title, idx) => {
            const stepNum = idx + 1;
            const reachable = stepNum <= maxReachedStep;
            const isCurrent = stepNum === step;
            const isCompleted = stepNum < maxReachedStep && stepNum !== step;
            return (
              <button
                key={stepNum}
                type="button"
                disabled={!reachable}
                onClick={() => {
                  if (stepNum > step && !validateCurrentStep()) return;
                  setValidationError(null);
                  setStep(stepNum);
                }}
                className={`min-h-[30px] px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap transition-colors inline-flex items-center gap-1 ${
                  isCurrent
                    ? 'bg-[#222222] text-white'
                    : reachable
                      ? 'bg-[#F7F7F7] text-[#222222] hover:bg-[#EBEBEB]/60'
                      : 'bg-transparent text-[#717171]/60 cursor-not-allowed'
                }`}
                title={title}
              >
                {isCompleted && <Check className="w-3 h-3 text-emerald-700 shrink-0" />}
                <span>{stepNum}. {title.replace(/\?$/, '')}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Step Card */}
      <div className="bg-white border border-[#EBEBEB] rounded-2xl p-6 sm:p-8 space-y-6">
        {/* STEP 1: WHAT KIND OF TRIP? */}
        {step === 1 && (
          <div className="space-y-5">
            <div>
              <h1 className="text-2xl font-semibold text-[#222222]">What kind of trip is everyone planning?</h1>
              <p className="text-sm text-[#717171] mt-1">
                Pick the closest fit so we can suggest priorities that actually match your group—you can tweak everything later.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(Object.keys(TRIP_TYPE_META) as TripType[]).map((typeKey) => {
                const meta = TRIP_TYPE_META[typeKey];
                const selected = draft.tripType === typeKey;
                return (
                  <button
                    key={typeKey}
                    type="button"
                    onClick={() => handleSelectTripType(typeKey)}
                    className={`p-4 rounded-xl border text-left transition-colors ${
                      selected
                        ? 'border-[#222222] bg-[#F7F7F7] ring-1 ring-[#222222]'
                        : 'border-[#EBEBEB] bg-white hover:bg-[#F7F7F7]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#222222]">{meta.title}</span>
                      {selected && <Check className="w-4 h-4 text-[#FF5A5F] shrink-0" />}
                    </div>
                    <p className="text-xs text-[#717171] mt-1 leading-relaxed">{meta.shortDesc}</p>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* STEP 2: WHERE ARE YOU GOING? */}
        {step === 2 && (
          <div className="space-y-5">
            <div>
              <h1 className="text-2xl font-semibold text-[#222222]">Where is everyone dreaming of going?</h1>
              <p className="text-sm text-[#717171] mt-1">
                Type a city or region if you have one in mind, or leave it open while your group weighs options.
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label htmlFor="trip-destination" className="block text-sm font-medium text-[#222222] mb-1.5">
                  Destination
                </label>
                <input
                  id="trip-destination"
                  type="text"
                  disabled={draft.flexibleDestination}
                  value={draft.destination}
                  onChange={(e) => {
                    const val = e.target.value;
                    setValidationError(null);
                    setDraft((p) => ({
                      ...p,
                      destination: val,
                      name: nameCustomized
                        ? p.name
                        : val.trim()
                          ? `${val.trim()} ${TRIP_TYPE_META[p.tripType].title}`
                          : `New ${TRIP_TYPE_META[p.tripType].title}`,
                    }));
                  }}
                  placeholder={draft.flexibleDestination ? 'Still deciding on a destination' : 'e.g. Lisbon, Barcelona, Tokyo...'}
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#EBEBEB] bg-white disabled:bg-[#F7F7F7] disabled:text-[#717171] text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5A5F]"
                />
              </div>

              {!draft.flexibleDestination && (
                <div className="flex flex-wrap gap-2">
                  {QUICK_DESTINATIONS.map((city) => (
                    <button
                      key={city}
                      type="button"
                      onClick={() => {
                        setValidationError(null);
                        setDraft((p) => ({
                          ...p,
                          destination: city,
                          flexibleDestination: false,
                          name: nameCustomized
                            ? p.name
                            : `${city} ${TRIP_TYPE_META[p.tripType].title}`,
                        }));
                      }}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                        draft.destination.toLowerCase() === city.toLowerCase()
                          ? 'bg-[#222222] text-white border-[#222222]'
                          : 'bg-[#F7F7F7] text-[#222222] border-[#EBEBEB] hover:bg-[#EBEBEB]/60'
                      }`}
                    >
                      {city}
                    </button>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="trip-neighbourhood" className="block text-sm font-medium text-[#222222] mb-1.5">
                    Preferred neighbourhood or area (optional)
                  </label>
                  <input
                    id="trip-neighbourhood"
                    type="text"
                    disabled={draft.flexibleDestination}
                    value={draft.neighbourhood}
                    onChange={(e) => setDraft((p) => ({ ...p, neighbourhood: e.target.value }))}
                    placeholder="e.g. Quiet street, near the beach, Eixample..."
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#EBEBEB] bg-white disabled:bg-[#F7F7F7] text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5A5F]"
                  />
                </div>

                <div>
                  <label htmlFor="trip-location-setting" className="block text-sm font-medium text-[#222222] mb-1.5">
                    What kind of setting suits everyone?
                  </label>
                  <select
                    id="trip-location-setting"
                    value={draft.locationPreference}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        locationPreference: e.target.value as LocationSetting | 'any',
                      }))
                    }
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#EBEBEB] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5A5F]"
                  >
                    {LOCATION_SETTING_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-3 p-3.5 rounded-xl border border-[#EBEBEB] bg-[#F7F7F7] cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.flexibleDestination}
                  onChange={(e) => {
                    setValidationError(null);
                    setDraft((p) => ({
                      ...p,
                      flexibleDestination: e.target.checked,
                    }));
                  }}
                  className="w-4 h-4 accent-[#FF5A5F]"
                />
                <div>
                  <span className="text-sm font-medium text-[#222222] block">
                    We haven’t picked a destination yet
                  </span>
                  <span className="text-xs text-[#717171]">
                    Keep it open for now—we’ll still help you compare stays across different places.
                  </span>
                </div>
              </label>
            </div>
          </div>
        )}

        {/* STEP 3: WHEN ARE YOU TRAVELLING? */}
        {step === 3 && (
          <div className="space-y-5">
            <div>
              <h1 className="text-2xl font-semibold text-[#222222]">When are you thinking of travelling?</h1>
              <p className="text-sm text-[#717171] mt-1">
                Exact dates let us work out total sample costs—or keep them flexible while everyone checks their calendar.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="trip-checkin" className="block text-sm font-medium text-[#222222] mb-1.5">
                  Check-in date
                </label>
                <input
                  id="trip-checkin"
                  type="date"
                  disabled={draft.flexibleDates}
                  value={draft.checkIn}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, checkIn: e.target.value, flexibleDates: false }))
                  }
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#EBEBEB] bg-white disabled:bg-[#F7F7F7] text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5A5F]"
                />
              </div>

              <div>
                <label htmlFor="trip-checkout" className="block text-sm font-medium text-[#222222] mb-1.5">
                  Check-out date
                </label>
                <input
                  id="trip-checkout"
                  type="date"
                  disabled={draft.flexibleDates}
                  min={draft.checkIn || undefined}
                  value={draft.checkOut}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, checkOut: e.target.value, flexibleDates: false }))
                  }
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#EBEBEB] bg-white disabled:bg-[#F7F7F7] text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5A5F]"
                />
              </div>
            </div>

            {!draft.flexibleDates && nightsCount !== null && (
              <p className="text-sm font-medium text-[#222222] bg-[#F7F7F7] px-4 py-2.5 rounded-lg inline-block tabular-nums">
                Trip length: {nightsCount} {nightsCount === 1 ? 'night' : 'nights'}
              </p>
            )}

            <label className="flex items-center gap-3 p-3.5 rounded-xl border border-[#EBEBEB] bg-[#F7F7F7] cursor-pointer">
              <input
                type="checkbox"
                checked={draft.flexibleDates}
                onChange={(e) => setDraft((p) => ({ ...p, flexibleDates: e.target.checked }))}
                className="w-4 h-4 accent-[#FF5A5F]"
              />
              <div>
                <span className="text-sm font-medium text-[#222222] block">Our dates are flexible</span>
                <span className="text-xs text-[#717171]">
                  We’ll use a 5-night example when estimating total costs until your dates are locked in.
                </span>
              </div>
            </label>
          </div>
        )}

        {/* STEP 4: WHO IS TRAVELLING? */}
        {step === 4 && (
          <div className="space-y-5">
            <div>
              <h1 className="text-2xl font-semibold text-[#222222]">Who’s coming along?</h1>
              <p className="text-sm text-[#717171] mt-1">
                Count everyone—including children and infants—so room counts and safety checks reflect the real group.
              </p>
            </div>

            <div>
              <label htmlFor="trip-name-input" className="block text-sm font-medium text-[#222222] mb-1.5">
                Trip name
              </label>
              <input
                id="trip-name-input"
                type="text"
                value={draft.name}
                onChange={(e) => {
                  setNameCustomized(true);
                  setValidationError(null);
                  setDraft((p) => ({ ...p, name: e.target.value }));
                }}
                placeholder="e.g. Lisbon Family Escape"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#EBEBEB] text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5A5F]"
              />
            </div>

            <div className="divide-y divide-[#EBEBEB] border border-[#EBEBEB] rounded-xl px-4">
              {[
                {
                  key: 'adults' as const,
                  label: 'Adults',
                  sub: 'Ages 13 or above',
                  min: 1,
                },
                {
                  key: 'children' as const,
                  label: 'Children',
                  sub: 'Ages 2–12',
                  min: 0,
                },
                {
                  key: 'infants' as const,
                  label: 'Infants',
                  sub: 'Under 2',
                  min: 0,
                },
              ].map((row) => (
                <div key={row.key} className="py-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-[#222222]">{row.label}</p>
                    <p className="text-xs text-[#717171]">{row.sub}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      aria-label={`Decrease ${row.label}`}
                      disabled={draft[row.key] <= row.min}
                      onClick={() =>
                        setDraft((p) => ({
                          ...p,
                          [row.key]: Math.max(row.min, p[row.key] - 1),
                        }))
                      }
                      className="w-10 h-10 rounded-full border border-[#EBEBEB] flex items-center justify-center text-[#222222] disabled:opacity-35 hover:bg-[#F7F7F7]"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="w-8 text-center font-semibold text-sm tabular-nums">
                      {draft[row.key]}
                    </span>
                    <button
                      type="button"
                      aria-label={`Increase ${row.label}`}
                      onClick={() =>
                        setDraft((p) => ({
                          ...p,
                          [row.key]: p[row.key] + 1,
                        }))
                      }
                      className="w-10 h-10 rounded-full border border-[#EBEBEB] flex items-center justify-center text-[#222222] hover:bg-[#F7F7F7]"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <p className="text-sm text-[#222222] font-medium tabular-nums">
              Total travellers: {totalTravellers} ({formatTravellerSummary(draft)})
            </p>
          </div>
        )}

        {/* STEP 5: WHAT IS YOUR BUDGET? */}
        {step === 5 && (
          <div className="space-y-5">
            <div>
              <h1 className="text-2xl font-semibold text-[#222222]">What would everyone feel comfortable spending?</h1>
              <p className="text-sm text-[#717171] mt-1">
                Set a comfortable total for the whole stay. People often have different ceilings—you can add individual limits right after saving. Sample prices shown later are illustrative only.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="trip-currency" className="block text-sm font-medium text-[#222222] mb-1.5">
                  Currency
                </label>
                <select
                  id="trip-currency"
                  value={draft.currency}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, currency: e.target.value as CurrencyCode }))
                  }
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#EBEBEB] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5A5F]"
                >
                  {(Object.keys(CURRENCIES) as CurrencyCode[]).map((code) => (
                    <option key={code} value={code}>
                      {CURRENCIES[code].label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="trip-budget" className="block text-sm font-medium text-[#222222] mb-1.5">
                  Total stay budget ({CURRENCIES[draft.currency].symbol.trim()})
                </label>
                <input
                  id="trip-budget"
                  type="number"
                  min={50}
                  step={50}
                  value={draft.totalBudget}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, totalBudget: Number(e.target.value) }))
                  }
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#EBEBEB] text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FF5A5F]"
                />
              </div>
            </div>

            {totalTravellers > 1 && draft.totalBudget > 0 && (
              <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-[#EBEBEB] bg-[#F7F7F7] cursor-pointer">
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={draft.showPerPerson}
                    onChange={(e) => setDraft((p) => ({ ...p, showPerPerson: e.target.checked }))}
                    className="w-4 h-4 accent-[#FF5A5F]"
                  />
                  <span className="text-sm font-medium text-[#222222]">
                    Show per-person estimate in our Stay Brief
                  </span>
                </div>
                <span className="text-sm font-semibold text-[#222222] tabular-nums">
                  {formatMoney(Math.round(draft.totalBudget / totalTravellers), draft.currency)} / person
                </span>
              </label>
            )}

            <div className="space-y-2">
              <p className="text-sm font-medium text-[#222222]">How firm is this budget?</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(
                  [
                    {
                      id: 'strict',
                      label: 'Hard limit',
                      desc: 'Keep stays firmly at or under this amount',
                    },
                    {
                      id: 'moderate',
                      label: 'Some wriggle room (+15%)',
                      desc: 'Stretch slightly if a place fits everyone better',
                    },
                    {
                      id: 'open',
                      label: 'Flexible for the right fit',
                      desc: 'Put layout and comfort ahead of a strict cap',
                    },
                  ] as Array<{ id: BudgetFlexibility; label: string; desc: string }>
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDraft((p) => ({ ...p, budgetFlexibility: opt.id }))}
                    className={`p-3.5 rounded-xl border text-left transition-colors ${
                      draft.budgetFlexibility === opt.id
                        ? 'border-[#222222] bg-[#F7F7F7] ring-1 ring-[#222222]'
                        : 'border-[#EBEBEB] bg-white hover:bg-[#F7F7F7]'
                    }`}
                  >
                    <p className="text-sm font-semibold text-[#222222]">{opt.label}</p>
                    <p className="text-xs text-[#717171] mt-0.5">{opt.desc}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* STEP 6: WHAT MATTERS MOST? */}
        {step === 6 && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-semibold text-[#222222]">What kind of place would make this trip feel right?</h1>
              <p className="text-sm text-[#717171] mt-1">
                Tell us what matters most to everyone, put your favourites in order, and mark true deal-breakers as non-negotiable.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="min-bedrooms" className="block text-sm font-medium text-[#222222] mb-1.5">
                  How many separate bedrooms do you need?
                </label>
                <select
                  id="min-bedrooms"
                  value={draft.minBedrooms}
                  onChange={(e) => setDraft((p) => ({ ...p, minBedrooms: Number(e.target.value) }))}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#EBEBEB] bg-white text-sm"
                >
                  {[1, 2, 3, 4].map((num) => (
                    <option key={num} value={num}>
                      {num}+ {num === 1 ? 'bedroom' : 'bedrooms'}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="pref-prop-type" className="block text-sm font-medium text-[#222222] mb-1.5">
                  Preferred style of place
                </label>
                <select
                  id="pref-prop-type"
                  value={draft.preferredPropertyType}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      preferredPropertyType: e.target.value as PropertyCategory | 'any',
                    }))
                  }
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#EBEBEB] bg-white text-sm"
                >
                  <option value="any">Open to any style</option>
                  {(Object.keys(CATEGORY_LABELS) as Array<PropertyCategory | 'all'>)
                    .filter((k) => k !== 'all')
                    .map((k) => (
                      <option key={k} value={k}>
                        {CATEGORY_LABELS[k]}
                      </option>
                    ))}
                </select>
              </div>
            </div>

            <div className="space-y-2.5">
              <p className="text-sm font-medium text-[#222222]">
                What matters most to everyone? ({draft.priorities.length} picked)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {ALL_PRIORITY_KEYS.map((key) => {
                  const active = draft.priorities.some((p) => p.key === key);
                  const meta = PRIORITY_LABELS[key];
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => togglePriority(key)}
                      className={`p-3 rounded-xl border text-left transition-colors flex items-start justify-between gap-2 ${
                        active
                          ? 'border-[#222222] bg-[#F7F7F7]'
                          : 'border-[#EBEBEB] bg-white hover:bg-[#F7F7F7]'
                      }`}
                    >
                      <div>
                        <p className="text-sm font-medium text-[#222222]">{meta.label}</p>
                        <p className="text-xs text-[#717171] mt-0.5">{meta.description}</p>
                      </div>
                      <span
                        className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${
                          active
                            ? 'bg-[#FF5A5F] border-[#FF5A5F] text-white'
                            : 'border-[#EBEBEB] bg-white'
                        }`}
                      >
                        {active && <Check className="w-3.5 h-3.5" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {sortedPriorities.length > 0 && (
              <div className="space-y-3 pt-4 border-t border-[#EBEBEB]">
                <div>
                  <p className="text-sm font-semibold text-[#222222]">
                    Rank & mark non-negotiables
                  </p>
                  <p className="text-xs text-[#717171]">
                    Non-negotiable requirements carry higher weight and trigger clear warnings when missing or unverified.
                  </p>
                </div>

                <div className="space-y-2">
                  {sortedPriorities.map((item, idx) => (
                    <div
                      key={item.key}
                      className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl border border-[#EBEBEB] bg-[#F7F7F7]"
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-6 h-6 rounded-full bg-white border border-[#EBEBEB] text-xs font-semibold flex items-center justify-center tabular-nums">
                          {idx + 1}
                        </span>
                        <span className="text-sm font-medium text-[#222222]">
                          {PRIORITY_LABELS[item.key].label}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => toggleNonNegotiable(item.key)}
                          className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold border transition-colors inline-flex items-center gap-1.5 ${
                            item.nonNegotiable
                              ? 'bg-[#FF5A5F] text-white border-[#FF5A5F]'
                              : 'bg-white text-[#222222] border-[#EBEBEB] hover:bg-white/80'
                          }`}
                        >
                          <ShieldAlert className="w-3.5 h-3.5" />
                          <span>{item.nonNegotiable ? 'Non-negotiable' : 'Mark non-negotiable'}</span>
                        </button>

                        <button
                          type="button"
                          aria-label={`Move ${PRIORITY_LABELS[item.key].label} up`}
                          disabled={idx === 0}
                          onClick={() => movePriority(item.key, 'up')}
                          className="w-8 h-8 rounded-lg bg-white border border-[#EBEBEB] flex items-center justify-center disabled:opacity-35"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Move ${PRIORITY_LABELS[item.key].label} down`}
                          disabled={idx === sortedPriorities.length - 1}
                          onClick={() => movePriority(item.key, 'down')}
                          className="w-8 h-8 rounded-lg bg-white border border-[#EBEBEB] flex items-center justify-center disabled:opacity-35"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {/* Accessibility & Special Requirements */}
            <div className="space-y-4 pt-4 border-t border-[#EBEBEB]">
              <div>
                <p className="text-sm font-medium text-[#222222]">
                  Accessibility requirements (optional)
                </p>
                <p className="text-xs text-[#717171] mt-0.5">
                  Selecting any need here automatically evaluates property accessibility during Stay Fit checks.
                </p>
                <div className="flex flex-wrap gap-2 mt-2.5">
                  {ACCESSIBILITY_NEED_OPTIONS.map((need) => {
                    const selected = draft.accessibilityNeeds.includes(need);
                    return (
                      <button
                        key={need}
                        type="button"
                        onClick={() =>
                          setDraft((p) => ({
                            ...p,
                            accessibilityNeeds: selected
                              ? p.accessibilityNeeds.filter((n) => n !== need)
                              : [...p.accessibilityNeeds, need],
                          }))
                        }
                        className={`min-h-[36px] px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                          selected
                            ? 'bg-[#222222] text-white border-[#222222]'
                            : 'bg-white text-[#222222] border-[#EBEBEB] hover:bg-[#F7F7F7]'
                        }`}
                      >
                        {need}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label htmlFor="special-requirements" className="block text-sm font-medium text-[#222222] mb-1.5">
                  Special requirements or group notes
                </label>
                <textarea
                  id="special-requirements"
                  rows={3}
                  value={draft.specialRequirements}
                  onChange={(e) => setDraft((p) => ({ ...p, specialRequirements: e.target.value }))}
                  placeholder="e.g. Late arrival check-in, cot for infant, enclosed office for video calls, near tram stop..."
                  className="w-full p-3.5 rounded-xl border border-[#EBEBEB] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5A5F]"
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 7: REVIEW YOUR TRIP BRIEF */}
        {step === 7 && (
          <div className="space-y-6">
            <div>
              <h1 className="text-2xl font-semibold text-[#222222]">Check over your Stay Brief</h1>
              <p className="text-sm text-[#717171] mt-1">
                Everything below guides how sample stays are scored for your group. Click Edit on anything you’d like to change.
              </p>
            </div>

            <div className="divide-y divide-[#EBEBEB] border border-[#EBEBEB] rounded-xl">
              {[
                {
                  stepNum: 1,
                  label: 'Trip style',
                  value: TRIP_TYPE_META[draft.tripType].title,
                },
                {
                  stepNum: 2,
                  label: 'Destination & setting',
                  value: `${
                    draft.flexibleDestination || !draft.destination.trim()
                      ? 'Flexible destination'
                      : `${draft.destination}${draft.neighbourhood ? ` · ${draft.neighbourhood}` : ''}`
                  } · ${
                    LOCATION_SETTING_OPTIONS.find((o) => o.value === draft.locationPreference)?.label ?? 'Any setting'
                  }`,
                },
                {
                  stepNum: 3,
                  label: 'Travel dates',
                  value: formatDateRange(draft),
                },
                {
                  stepNum: 4,
                  label: 'Travellers & trip name',
                  value: `${draft.name} · ${formatTravellerSummary(draft)}`,
                },
                {
                  stepNum: 5,
                  label: 'Comfort budget',
                  value: `${formatMoney(draft.totalBudget, draft.currency)} (${
                    draft.budgetFlexibility === 'strict'
                      ? 'Hard limit'
                      : draft.budgetFlexibility === 'moderate'
                        ? 'Wriggle room +15%'
                        : 'Flexible for the right fit'
                  })`,
                },
                {
                  stepNum: 6,
                  label: 'Space, priorities & extra needs',
                  value: [
                    `${draft.minBedrooms}+ bedrooms · ${
                      draft.preferredPropertyType === 'any'
                        ? 'Open to any style'
                        : CATEGORY_LABELS[draft.preferredPropertyType]
                    }`,
                    sortedPriorities.length > 0
                      ? sortedPriorities
                          .map(
                            (p) =>
                              `${PRIORITY_LABELS[p.key].label}${p.nonNegotiable ? ' (Non-negotiable)' : ''}`
                          )
                          .join(', ')
                      : 'No priorities picked yet',
                    draft.accessibilityNeeds.length > 0
                      ? `Accessibility: ${draft.accessibilityNeeds.join(', ')}`
                      : null,
                    draft.specialRequirements.trim()
                      ? `Notes: ${draft.specialRequirements.trim()}`
                      : null,
                  ]
                    .filter(Boolean)
                    .join(' · '),
                },
              ].map((row) => (
                <div
                  key={row.stepNum}
                  className="p-4 flex items-start justify-between gap-4"
                >
                  <div>
                    <p className="text-xs font-medium text-[#717171]">{row.label}</p>
                    <p className="text-sm font-medium text-[#222222] mt-0.5">{row.value}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep(row.stepNum)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FF5A5F] hover:text-[#E84B50] shrink-0 min-h-[36px] px-2"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Edit
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Validation Error Banner */}
        {validationError && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-[#FF5A5F]/10 border border-[#FF5A5F]/30 text-sm text-[#E84B50] font-medium"
          >
            {validationError}
          </div>
        )}

        {/* Footer Controls */}
        <div className="pt-4 border-t border-[#EBEBEB] flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={handleBack}
            className="min-h-[44px] px-4 py-2.5 rounded-xl border border-[#EBEBEB] hover:bg-[#F7F7F7] text-sm font-medium text-[#222222] inline-flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{step === 1 ? 'Cancel' : 'Back'}</span>
          </button>

          {step < TOTAL_STEPS ? (
            <button
              type="button"
              onClick={handleNext}
              className="min-h-[44px] px-6 py-2.5 rounded-xl bg-[#222222] hover:bg-[#333333] text-white text-sm font-semibold inline-flex items-center gap-2"
            >
              <span>Next step</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleSaveDraft(false)}
              className="min-h-[46px] px-6 py-3 rounded-xl bg-[#FF5A5F] hover:bg-[#E84B50] text-white text-sm font-semibold inline-flex items-center gap-2 shadow-sm"
            >
              <span>{existingTrip ? 'Update our Stay Brief' : 'Save our Stay Brief'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
