export type NavTab = 'home' | 'plan' | 'stays' | 'trips' | 'profile';

export type AppView =
  | 'cover'
  | 'home'
  | 'plan'
  | 'stay-brief'
  | 'stays'
  | 'property-detail'
  | 'compare'
  | 'trips'
  | 'trip-detail'
  | 'profile';

export type TripType =
  | 'solo'
  | 'couples'
  | 'family'
  | 'friends'
  | 'work'
  | 'special'
  | 'custom';

export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'JPY' | 'CHF' | 'AUD';

export type BudgetFlexibility = 'strict' | 'moderate' | 'open';

export type PriorityKey =
  | 'location'
  | 'privacy'
  | 'bedrooms'
  | 'bathrooms'
  | 'comfort'
  | 'property_size'
  | 'kitchen'
  | 'workspace'
  | 'internet'
  | 'accessibility'
  | 'child_friendly'
  | 'pet_friendly'
  | 'outdoor_space'
  | 'cancellation'
  | 'attractions'
  | 'quiet'
  | 'luxury'
  | 'value';

export interface PriorityPreference {
  key: PriorityKey;
  rank: number;
  nonNegotiable: boolean;
}

export type PropertyCategory =
  | 'entire_homes'
  | 'apartments'
  | 'villas'
  | 'cabins'
  | 'boutique'
  | 'unique'
  | 'family'
  | 'work';

export type CancellationPolicy = 'flexible' | 'moderate' | 'strict';
export type LocationSetting = 'central' | 'quiet' | 'coastal' | 'mountain' | 'rural';

export interface CompanionProfile {
  id: string;
  name: string;
  isDemo: boolean;
  inviteStatus: 'responded' | 'pending';
  preferredType: PropertyCategory | 'flexible';
  budgetComfort: 'budget' | 'balanced' | 'comfort';
  budgetLimit?: number;
  preferredLocation: 'central' | 'quiet' | 'coastal' | 'flexible';
  mustHaves: PriorityKey[];
  niceToHaves: PriorityKey[];
  dealBreakers: string;
  concerns: string;
}

export interface ChecklistItem {
  id: string;
  text: string;
  completed: boolean;
}

export interface ItineraryItem {
  id: string;
  date: string;
  time: string;
  title: string;
  notes: string;
  isIllustrative: boolean;
}

export type TripStatus = 'planning' | 'upcoming' | 'completed';

export interface TripBrief {
  id: string;
  name: string;
  status: TripStatus;
  tripType: TripType;
  destination: string;
  neighbourhood: string;
  flexibleDestination: boolean;
  locationPreference: LocationSetting | 'any';
  checkIn: string;
  checkOut: string;
  flexibleDates: boolean;
  adults: number;
  children: number;
  infants: number;
  currency: CurrencyCode;
  totalBudget: number;
  showPerPerson: boolean;
  budgetFlexibility: BudgetFlexibility;
  minBedrooms: number;
  preferredPropertyType: PropertyCategory | 'any';
  accessibilityNeeds: string[];
  specialRequirements: string;
  priorities: PriorityPreference[];
  companions: CompanionProfile[];
  groupSkipped: boolean;
  candidatePropertyIds: string[];
  selectedPropertyId: string | null;
  notes: string;
  checklist: ChecklistItem[];
  itinerary: ItineraryItem[];
  briefSaved: boolean;
  createdAt: string;
  updatedAt: string;
}

export type AttributeStatus = 'confirmed' | 'unavailable' | 'unknown';

export interface DemoProperty {
  id: string;
  name: string;
  city: string;
  country: string;
  neighbourhood: string;
  propertyTypeLabel: string;
  categories: PropertyCategory[];
  locationSetting: LocationSetting;
  distanceToCenterNote: string;
  illustrativeNightlyUsd: number;
  bedrooms: number;
  bathrooms: number;
  guestCapacity: number;
  sampleRating: number | null;
  images: string[];
  shortSummary: string;
  description: string;
  locationSummary: string;
  houseRules: string[];
  cancellationPolicy: CancellationPolicy;
  cancellationNote: string;
  accessibilitySummary: string | null;
  confirmedAmenities: string[];
  tradeOffNotes: string[];
  unknownDetails: string[];
  capabilities: {
    kitchen: AttributeStatus;
    workspace: AttributeStatus;
    internetVerified: AttributeStatus;
    internetNote?: string;
    accessibilityStepFree: AttributeStatus;
    childFriendly: AttributeStatus;
    petFriendly: AttributeStatus;
    outdoorSpace: AttributeStatus;
    quietEnvironment: AttributeStatus;
    nearAttractions: AttributeStatus;
    luxuryAmenities: AttributeStatus;
    highPrivacy: AttributeStatus;
    spaciousLayout: AttributeStatus;
  };
}

export interface StayFitCategoryResult {
  category: string;
  priorityWeightLabel: string;
  requestedBy: string[];
  earned: number;
  max: number;
  status: 'match' | 'partial' | 'mismatch' | 'unknown';
  explanation: string;
}

export interface StayFitEvaluation {
  propertyId: string;
  tripId: string;
  overallScore: number | null;
  isReliable: boolean;
  reliabilityNote?: string;
  confidenceLabel: string;
  scoreExplanation: string;
  consideredTravellers: string[];
  excludedTravellers: string[];
  works: string[];
  mismatches: string[];
  unknowns: string[];
  tradeOffs: string[];
  recommendation: string;
  breakdown: StayFitCategoryResult[];
}

export interface GroupAlignmentSummary {
  respondedCount: number;
  totalParticipants: number;
  sharedPriorities: PriorityKey[];
  conflicts: string[];
  nonNegotiables: PriorityKey[];
  compromises: string[];
}

export interface UserProfile {
  displayName: string;
  avatarTone: 'coral' | 'slate' | 'sage' | 'amber';
  currency: CurrencyCode;
  language: string;
  defaultPriorities: PriorityKey[];
  persistLocally: boolean;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
  targetView?: AppView;
  targetTripId?: string;
}
