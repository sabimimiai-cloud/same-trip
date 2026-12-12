import { useCallback, useEffect, useState } from 'react';
import { TRIP_TYPE_META } from '../data/properties';
import {
  AppNotification,
  AppView,
  ChecklistItem,
  CompanionProfile,
  ItineraryItem,
  TripBrief,
  TripStatus,
  TripType,
  UserProfile,
} from '../types';
import { canTransitionTripStatus, enforceValidTripStatus } from '../utils/tripStatusRules';

const STORAGE_KEY = 'airbnb_same_trip_v1';

export const DEFAULT_CHECKLIST_TEMPLATES: string[] = [
  'Lock in travel dates with everyone',
  'Double-check house rules and check-in times',
  'Check passports, visas, and travel insurance',
  'Sort out airport transfers or local transport',
  'Confirm arrival timing and key handover',
  'Share a group packing list',
  'Agree on how shared costs will be split',
  'Save host and emergency contact numbers',
  'Note a few local spots and meals to try',
];

export function createChecklistFromTemplate(): ChecklistItem[] {
  return DEFAULT_CHECKLIST_TEMPLATES.map((text, idx) => ({
    id: `chk-${Date.now()}-${idx}`,
    text,
    completed: false,
  }));
}

export function createStarterItinerary(checkIn: string, destination: string): ItineraryItem[] {
  const baseDate = checkIn || new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10);
  const place = destination.trim() || 'your destination';
  const day2Date = new Date(new Date(baseDate + 'T00:00:00').getTime() + 86400000)
    .toISOString()
    .slice(0, 10);

  return [
    {
      id: `itin-1-${Date.now()}`,
      date: baseDate,
      time: '15:00',
      title: `Arrive and settle in (${place})`,
      notes: 'Sample reminder — update with your real check-in time and a quick grocery stop.',
      isIllustrative: true,
    },
    {
      id: `itin-2-${Date.now()}`,
      date: day2Date,
      time: '10:00',
      title: `Easy morning walk & neighbourhood coffee`,
      notes: 'Sample idea — replace with whatever your group wants to do.',
      isIllustrative: true,
    },
  ];
}

export function createEmptyTripDraft(
  profile: UserProfile,
  seedType: TripType = 'solo',
  seedDestination = ''
): TripBrief {
  const meta = TRIP_TYPE_META[seedType];
  const defaultAdults = seedType === 'solo' ? 1 : seedType === 'couples' ? 2 : 2;
  const defaultChildren = seedType === 'family' ? 2 : 0;
  const now = new Date().toISOString();

  const suggested =
    seedType === 'custom' && profile.defaultPriorities.length > 0
      ? profile.defaultPriorities
      : meta.suggestedPriorities.length > 0
        ? meta.suggestedPriorities
        : profile.defaultPriorities;

  return {
    id: `trip-${Date.now()}`,
    name: seedDestination ? `${seedDestination} ${meta.title}` : `New ${meta.title}`,
    status: 'planning',
    tripType: seedType,
    destination: seedDestination,
    neighbourhood: '',
    flexibleDestination: false,
    locationPreference: 'any',
    checkIn: '',
    checkOut: '',
    flexibleDates: false,
    adults: defaultAdults,
    children: defaultChildren,
    infants: 0,
    currency: profile.currency,
    totalBudget: 1500,
    showPerPerson: seedType === 'friends',
    budgetFlexibility: 'moderate',
    minBedrooms: seedType === 'solo' ? 1 : 2,
    preferredPropertyType: 'any',
    accessibilityNeeds: [],
    specialRequirements: '',
    priorities: suggested.map((key, index) => ({
      key,
      rank: index + 1,
      nonNegotiable: index === 0,
    })),
    companions: [],
    groupSkipped: seedType === 'solo',
    candidatePropertyIds: [],
    selectedPropertyId: null,
    notes: '',
    checklist: createChecklistFromTemplate(),
    itinerary: createStarterItinerary('', seedDestination),
    briefSaved: false,
    createdAt: now,
    updatedAt: now,
  };
}

interface PersistedState {
  hasEnteredApp: boolean;
  profile: UserProfile;
  trips: TripBrief[];
  activeTripId: string | null;
  savedPropertyIds: string[];
  comparePropertyIds: string[];
  notifications: AppNotification[];
}

const DEFAULT_PROFILE: UserProfile = {
  displayName: 'Maya',
  avatarTone: 'coral',
  currency: 'USD',
  language: 'English (UK)',
  defaultPriorities: ['location', 'comfort', 'quiet'],
  persistLocally: true,
};

const INITIAL_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'notif-welcome',
    title: 'Ready to get everyone on the same page?',
    message:
      'Put your trip details and priorities into a Stay Brief to see how sample stays fit what matters most to your group.',
    createdAt: new Date().toISOString(),
    read: false,
    targetView: 'plan',
  },
];

const DEFAULT_STATE: PersistedState = {
  hasEnteredApp: false,
  profile: DEFAULT_PROFILE,
  trips: [],
  activeTripId: null,
  savedPropertyIds: [],
  comparePropertyIds: [],
  notifications: INITIAL_NOTIFICATIONS,
};

function normalizeTrip(raw: TripBrief): TripBrief {
  const candidateIds = Array.isArray(raw.candidatePropertyIds)
    ? raw.candidatePropertyIds
    : raw.selectedPropertyId
      ? [raw.selectedPropertyId]
      : [];

  const normalized: TripBrief = {
    ...raw,
    locationPreference: raw.locationPreference ?? 'any',
    accessibilityNeeds: Array.isArray(raw.accessibilityNeeds) ? raw.accessibilityNeeds : [],
    specialRequirements: raw.specialRequirements ?? '',
    candidatePropertyIds: candidateIds,
    companions: Array.isArray(raw.companions)
      ? raw.companions.map((c) => ({
          ...c,
          dealBreakers: c.dealBreakers ?? '',
          concerns: c.concerns ?? '',
        }))
      : [],
  };
  return enforceValidTripStatus(normalized).trip;
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      ...DEFAULT_STATE,
      ...parsed,
      profile: { ...DEFAULT_PROFILE, ...(parsed.profile ?? {}) },
      trips: Array.isArray(parsed.trips) ? parsed.trips.map(normalizeTrip) : [],
      savedPropertyIds: Array.isArray(parsed.savedPropertyIds) ? parsed.savedPropertyIds : [],
      comparePropertyIds: Array.isArray(parsed.comparePropertyIds)
        ? parsed.comparePropertyIds.slice(0, 3)
        : [],
      notifications:
        Array.isArray(parsed.notifications) && parsed.notifications.length > 0
          ? parsed.notifications
          : INITIAL_NOTIFICATIONS,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function useAppStore() {
  const [state, setState] = useState<PersistedState>(loadInitialState);

  const [currentView, setCurrentView] = useState<AppView>(() =>
    loadInitialState().hasEnteredApp ? 'home' : 'cover'
  );
  const [viewHistory, setViewHistory] = useState<AppView[]>([]);
  const [selectedPropertyId, setSelectedPropertyId] = useState<string | null>(null);
  const [editingTripId, setEditingTripId] = useState<string | null>(null);
  const [builderSessionId, setBuilderSessionId] = useState<number>(0);
  const [builderSeedType, setBuilderSeedType] = useState<TripType>('solo');
  const [builderSeedDest, setBuilderSeedDest] = useState<string>('');
  const [staysSearchQuery, setStaysSearchQuery] = useState<string>('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!state.profile.persistLocally) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [state]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 3200);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const navigateTo = useCallback((view: AppView, options?: { propertyId?: string; tripId?: string; resetHistory?: boolean }) => {
    setCurrentView((prev) => {
      if (options?.resetHistory) {
        setViewHistory([]);
      } else if (prev !== view && prev !== 'cover') {
        setViewHistory((h) => [...h.slice(-8), prev]);
      }
      return view;
    });
    if (options?.propertyId) {
      setSelectedPropertyId(options.propertyId);
    }
    if (options?.tripId) {
      setState((s) => ({ ...s, activeTripId: options.tripId ?? s.activeTripId }));
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const goBack = useCallback(() => {
    setViewHistory((prev) => {
      if (prev.length === 0) {
        setCurrentView('home');
        return [];
      }
      const last = prev[prev.length - 1];
      setCurrentView(last);
      return prev.slice(0, -1);
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const enterApp = useCallback((destinationView: AppView = 'home') => {
    setState((s) => ({ ...s, hasEnteredApp: true }));
    setViewHistory([]);
    setCurrentView(destinationView);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const reopenCover = useCallback(() => {
    setState((s) => ({ ...s, hasEnteredApp: false }));
    setCurrentView('cover');
  }, []);

  const startNewTrip = useCallback((seedType: TripType = 'solo', seedDestination = '') => {
    setEditingTripId(null);
    setBuilderSessionId((n) => n + 1);
    setBuilderSeedType(seedType);
    setBuilderSeedDest(seedDestination);
    navigateTo('plan');
  }, [navigateTo]);

  const editExistingTrip = useCallback((tripId: string) => {
    setEditingTripId(tripId);
    setBuilderSessionId((n) => n + 1);
    navigateTo('plan');
  }, [navigateTo]);

  const saveTripBrief = useCallback((trip: TripBrief, openBriefAfter = true) => {
    const now = new Date().toISOString();
    const enforced = enforceValidTripStatus({
      ...trip,
      briefSaved: true,
      updatedAt: now,
    });
    const updatedTrip = enforced.trip;

    setState((s) => {
      const exists = s.trips.some((t) => t.id === updatedTrip.id);
      const trips = exists
        ? s.trips.map((t) => (t.id === updatedTrip.id ? updatedTrip : t))
        : [updatedTrip, ...s.trips];

      const notif: AppNotification = {
        id: `notif-brief-${Date.now()}`,
        title: exists ? 'Stay Brief updated' : 'Stay Brief ready',
        message: `${updatedTrip.name} is ready—add group preferences or check Stay Fit scores.`,
        createdAt: now,
        read: false,
        targetView: 'stay-brief',
        targetTripId: updatedTrip.id,
      };

      return {
        ...s,
        trips,
        activeTripId: updatedTrip.id,
        notifications: [notif, ...s.notifications].slice(0, 12),
      };
    });

    setEditingTripId(null);
    showToast(
      enforced.downgradeReason
        ? `Stay Brief saved. ${enforced.downgradeReason}`
        : openBriefAfter
          ? 'Stay Brief saved—here is your group summary'
          : 'Stay Brief saved'
    );
    if (openBriefAfter) {
      navigateTo('stay-brief', { tripId: updatedTrip.id });
    }
  }, [navigateTo, showToast]);

  const updateTrip = useCallback((tripId: string, updater: (trip: TripBrief) => TripBrief) => {
    let downgradeNotice: string | null = null;
    setState((s) => ({
      ...s,
      trips: s.trips.map((t) => {
        if (t.id !== tripId) return t;
        const nextRaw = { ...updater(t), updatedAt: new Date().toISOString() };
        const enforced = enforceValidTripStatus(nextRaw);
        if (enforced.downgradeReason) {
          downgradeNotice = enforced.downgradeReason;
        }
        return enforced.trip;
      }),
    }));
    if (downgradeNotice) {
      showToast(downgradeNotice);
    }
  }, [showToast]);

  const deleteTrip = useCallback((tripId: string) => {
    setState((s) => {
      const remaining = s.trips.filter((t) => t.id !== tripId);
      const nextActive = s.activeTripId === tripId ? remaining[0]?.id ?? null : s.activeTripId;
      return {
        ...s,
        trips: remaining,
        activeTripId: nextActive,
      };
    });
    showToast('Trip removed from Your Trips');
    navigateTo('trips', { resetHistory: true });
  }, [navigateTo, showToast]);

  const setTripStatus = useCallback((tripId: string, status: TripStatus): boolean => {
    const targetTrip = state.trips.find((t) => t.id === tripId);
    if (!targetTrip) return false;

    const check = canTransitionTripStatus(targetTrip, status);
    if (!check.allowed) {
      showToast(check.reason ?? 'Complete the required trip steps first.');
      return false;
    }

    updateTrip(tripId, (t) => ({ ...t, status }));
    const label = status === 'planning' ? 'Planning' : status === 'upcoming' ? 'Upcoming' : 'Completed';
    showToast(`Moved trip to ${label}`);
    return true;
  }, [state.trips, updateTrip, showToast]);

  const selectPropertyForTrip = useCallback((tripId: string, propertyId: string | null, propertyName?: string) => {
    updateTrip(tripId, (t) => {
      const nextCandidates =
        propertyId && !t.candidatePropertyIds.includes(propertyId)
          ? [propertyId, ...t.candidatePropertyIds]
          : t.candidatePropertyIds;
      return {
        ...t,
        selectedPropertyId: propertyId,
        candidatePropertyIds: nextCandidates,
      };
    });
    if (propertyId) {
      showToast(
        propertyName
          ? `Set "${propertyName}" as your group’s preferred option`
          : 'Preferred stay updated for this trip'
      );
    } else {
      showToast('Cleared preferred stay for this trip');
    }
  }, [updateTrip, showToast]);

  const toggleCandidatePropertyForTrip = useCallback((tripId: string, propertyId: string, propertyName?: string) => {
    let added = false;
    updateTrip(tripId, (t) => {
      const exists = t.candidatePropertyIds.includes(propertyId);
      added = !exists;
      const nextCandidates = exists
        ? t.candidatePropertyIds.filter((id) => id !== propertyId)
        : [propertyId, ...t.candidatePropertyIds];
      const nextSelected =
        exists && t.selectedPropertyId === propertyId ? null : t.selectedPropertyId;
      return {
        ...t,
        candidatePropertyIds: nextCandidates,
        selectedPropertyId: nextSelected,
      };
    });
    showToast(
      added
        ? propertyName
          ? `Added "${propertyName}" to your trip shortlist`
          : 'Added to your trip shortlist'
        : 'Removed from your trip shortlist'
    );
  }, [updateTrip, showToast]);

  const toggleSaveProperty = useCallback((propertyId: string, propertyName?: string) => {
    setState((s) => {
      const exists = s.savedPropertyIds.includes(propertyId);
      const next = exists
        ? s.savedPropertyIds.filter((id) => id !== propertyId)
        : [propertyId, ...s.savedPropertyIds];
      showToast(
        exists
          ? 'Removed from your saved stays'
          : propertyName
            ? `Saved "${propertyName}" to revisit later`
            : 'Saved to your stays'
      );
      return { ...s, savedPropertyIds: next };
    });
  }, [showToast]);

  const toggleCompareProperty = useCallback((propertyId: string) => {
    setState((s) => {
      const exists = s.comparePropertyIds.includes(propertyId);
      if (exists) {
        return {
          ...s,
          comparePropertyIds: s.comparePropertyIds.filter((id) => id !== propertyId),
        };
      }
      if (s.comparePropertyIds.length >= 3) {
        showToast('You can compare up to 3 stays at once—remove one to swap');
        return s;
      }
      showToast('Added to side-by-side comparison');
      return {
        ...s,
        comparePropertyIds: [...s.comparePropertyIds, propertyId],
      };
    });
  }, [showToast]);

  const removeFromCompare = useCallback((propertyId: string) => {
    setState((s) => ({
      ...s,
      comparePropertyIds: s.comparePropertyIds.filter((id) => id !== propertyId),
    }));
  }, []);

  const clearCompare = useCallback(() => {
    setState((s) => ({ ...s, comparePropertyIds: [] }));
  }, []);

  const addCompanionToTrip = useCallback((tripId: string, companion: CompanionProfile) => {
    updateTrip(tripId, (t) => ({
      ...t,
      groupSkipped: false,
      companions: [...t.companions, companion],
    }));
    showToast(`Added ${companion.name} to your group preferences`);
  }, [updateTrip, showToast]);

  const updateCompanionInTrip = useCallback(
    (tripId: string, companionId: string, updater: (c: CompanionProfile) => CompanionProfile) => {
      updateTrip(tripId, (t) => ({
        ...t,
        companions: t.companions.map((c) => (c.id === companionId ? updater(c) : c)),
      }));
    },
    [updateTrip]
  );

  const removeCompanionFromTrip = useCallback((tripId: string, companionId: string) => {
    updateTrip(tripId, (t) => ({
      ...t,
      companions: t.companions.filter((c) => c.id !== companionId),
    }));
    showToast('Removed traveller from this trip');
  }, [updateTrip, showToast]);

  const updateProfile = useCallback((patch: Partial<UserProfile>) => {
    setState((s) => {
      const nextPersist = patch.persistLocally ?? s.profile.persistLocally;
      if (!nextPersist) {
        try {
          localStorage.removeItem(STORAGE_KEY);
        } catch {
          // ignore
        }
      }
      return {
        ...s,
        profile: { ...s.profile, ...patch },
      };
    });
    showToast('Your preferences have been updated');
  }, [showToast]);

  const markAllNotificationsRead = useCallback(() => {
    setState((s) => ({
      ...s,
      notifications: s.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, []);

  const resetPrototypeData = useCallback(() => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setState({
      ...DEFAULT_STATE,
      hasEnteredApp: true,
    });
    showToast('Cleared all saved trips and preferences on this device');
    navigateTo('home', { resetHistory: true });
  }, [navigateTo, showToast]);

  const loadIllustrativeGroupDemo = useCallback(() => {
    const checkInDate = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
    const checkOutDate = new Date(Date.now() + 35 * 86400000).toISOString().slice(0, 10);
    const demoTrip: TripBrief = {
      id: `trip-demo-group-${Date.now()}`,
      name: 'Barcelona Friends & Work Week (Sample)',
      status: 'planning',
      tripType: 'friends',
      destination: 'Barcelona',
      neighbourhood: 'Eixample',
      flexibleDestination: false,
      locationPreference: 'central',
      checkIn: checkInDate,
      checkOut: checkOutDate,
      flexibleDates: false,
      adults: 4,
      children: 0,
      infants: 0,
      currency: state.profile.currency,
      totalBudget: 1400,
      showPerPerson: true,
      budgetFlexibility: 'moderate',
      minBedrooms: 3,
      preferredPropertyType: 'apartments',
      accessibilityNeeds: ['Lift / elevator access'],
      specialRequirements: 'Space for two people to take morning calls without disturbing others.',
      priorities: [
        { key: 'bedrooms', rank: 1, nonNegotiable: true },
        { key: 'kitchen', rank: 2, nonNegotiable: true },
        { key: 'location', rank: 3, nonNegotiable: false },
        { key: 'outdoor_space', rank: 4, nonNegotiable: false },
        { key: 'workspace', rank: 5, nonNegotiable: false },
      ],
      companions: [
        {
          id: 'comp-demo-1',
          name: 'Alex (Sample)',
          isDemo: true,
          inviteStatus: 'responded',
          preferredType: 'apartments',
          budgetComfort: 'balanced',
          budgetLimit: 360,
          preferredLocation: 'central',
          mustHaves: ['kitchen', 'location'],
          niceToHaves: ['outdoor_space'],
          dealBreakers: 'No unverified Wi-Fi or missing lift above 2nd floor.',
          concerns: 'Wants walkable metro and coffee options.',
        },
        {
          id: 'comp-demo-2',
          name: 'Sam (Sample)',
          isDemo: true,
          inviteStatus: 'responded',
          preferredType: 'villas',
          budgetComfort: 'comfort',
          budgetLimit: 500,
          preferredLocation: 'quiet',
          mustHaves: ['bedrooms', 'quiet'],
          niceToHaves: ['outdoor_space', 'kitchen'],
          dealBreakers: 'No shared bedrooms or late-night street noise.',
          concerns: 'Needs a quiet bedroom away from late-night street noise.',
        },
      ],
      groupSkipped: false,
      candidatePropertyIds: ['barcelona-eixample-terrace'],
      selectedPropertyId: null,
      notes: 'Illustrative sample group trip created to explore Stay Fit & group compromises on this device.',
      checklist: createChecklistFromTemplate(),
      itinerary: createStarterItinerary(checkInDate, 'Barcelona'),
      briefSaved: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setState((s) => ({
      ...s,
      trips: [demoTrip, ...s.trips],
      activeTripId: demoTrip.id,
    }));
    showToast('Loaded the sample Barcelona group trip');
    navigateTo('stay-brief', { tripId: demoTrip.id });
  }, [navigateTo, showToast, state.profile.currency]);

  const activeTrip =
    state.trips.find((t) => t.id === state.activeTripId) ?? state.trips[0] ?? null;

  const editingTrip =
    editingTripId ? state.trips.find((t) => t.id === editingTripId) ?? null : null;

  return {
    state,
    activeTrip,
    editingTrip,
    currentView,
    canGoBack: viewHistory.length > 0,
    selectedPropertyId,
    builderSessionId,
    builderSeedType,
    builderSeedDest,
    staysSearchQuery,
    setStaysSearchQuery,
    toastMessage,
    showToast,
    navigateTo,
    goBack,
    enterApp,
    reopenCover,
    startNewTrip,
    editExistingTrip,
    saveTripBrief,
    updateTrip,
    deleteTrip,
    setTripStatus,
    selectPropertyForTrip,
    toggleCandidatePropertyForTrip,
    toggleSaveProperty,
    toggleCompareProperty,
    removeFromCompare,
    clearCompare,
    addCompanionToTrip,
    updateCompanionInTrip,
    removeCompanionFromTrip,
    updateProfile,
    markAllNotificationsRead,
    resetPrototypeData,
    loadIllustrativeGroupDemo,
  };
}
