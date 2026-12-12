import React, { useEffect, useState } from 'react';
import { Check, RotateCcw, ShieldCheck, Trash2 } from 'lucide-react';
import { DEMO_PROPERTIES, PRIORITY_LABELS } from '../data/properties';
import { CurrencyCode, PriorityKey, TripBrief, UserProfile } from '../types';
import { CURRENCIES, formatUsdInCurrency } from '../utils/currency';

interface ProfileViewProps {
  profile: UserProfile;
  trips: TripBrief[];
  savedPropertyIds: string[];
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
  onOpenStayBrief: (tripId: string) => void;
  onOpenProperty: (propertyId: string) => void;
  onRemoveSavedProperty: (propertyId: string, name?: string) => void;
  onReopenCover: () => void;
  onResetAllData: () => void;
}

const LANGUAGES = [
  'English (UK)',
  'English (US)',
  'Español',
  'Français',
  'Deutsch',
  '日本語',
];

const AVATAR_TONES: Array<{ id: UserProfile['avatarTone']; label: string; className: string }> = [
  { id: 'coral', label: 'Coral', className: 'bg-[#FF5A5F] text-white' },
  { id: 'slate', label: 'Charcoal', className: 'bg-[#222222] text-white' },
  { id: 'sage', label: 'Sage', className: 'bg-emerald-700 text-white' },
  { id: 'amber', label: 'Amber', className: 'bg-amber-700 text-white' },
];

const DEFAULT_PREF_KEYS: PriorityKey[] = [
  'location',
  'quiet',
  'comfort',
  'kitchen',
  'workspace',
  'internet',
  'bedrooms',
  'outdoor_space',
  'accessibility',
  'cancellation',
  'value',
];

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  trips,
  savedPropertyIds,
  onUpdateProfile,
  onOpenStayBrief,
  onOpenProperty,
  onRemoveSavedProperty,
  onReopenCover,
  onResetAllData,
}) => {
  const [nameDraft, setNameDraft] = useState(profile.displayName);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    setNameDraft(profile.displayName);
  }, [profile.displayName]);

  const savedProperties = DEMO_PROPERTIES.filter((p) => savedPropertyIds.includes(p.id));
  const initial = (profile.displayName.trim()[0] || 'T').toUpperCase();
  const activeToneClass =
    AVATAR_TONES.find((t) => t.id === profile.avatarTone)?.className ?? 'bg-[#FF5A5F] text-white';

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({ displayName: nameDraft.trim() || 'Traveller' });
  };

  const toggleDefaultPriority = (key: PriorityKey) => {
    const exists = profile.defaultPriorities.includes(key);
    const next = exists
      ? profile.defaultPriorities.filter((k) => k !== key)
      : [...profile.defaultPriorities, key];
    onUpdateProfile({ defaultPriorities: next });
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1
          className="text-2xl sm:text-3xl font-semibold text-[#222222]"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Profile & preferences
        </h1>
        <p className="text-sm text-[#717171] mt-1">
          Set the currency, language, and priorities you’d like suggested whenever you start a new trip—and manage what stays saved in this browser.
        </p>
      </div>

      {/* Identity & Display Name */}
      <section className="bg-white border border-[#EBEBEB] rounded-2xl p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <div
            className={`w-16 h-16 rounded-full text-xl font-semibold flex items-center justify-center shrink-0 ${activeToneClass}`}
          >
            {initial}
          </div>

          <form onSubmit={handleSaveName} className="flex-1 flex flex-col sm:flex-row gap-3">
            <div className="flex-1">
              <label htmlFor="profile-display-name" className="block text-xs font-medium text-[#717171] mb-1">
                Display name
              </label>
              <input
                id="profile-display-name"
                type="text"
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-[#EBEBEB] text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5A5F]"
              />
            </div>
            <button
              type="submit"
              className="min-h-[42px] px-5 py-2 rounded-xl bg-[#222222] hover:bg-[#333333] text-white text-xs font-semibold self-start sm:self-end"
            >
              Save name
            </button>
          </form>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-[#EBEBEB]">
          <div>
            <p className="text-xs font-medium text-[#717171] mb-1.5">Avatar tone</p>
            <div className="flex gap-2">
              {AVATAR_TONES.map((tone) => (
                <button
                  key={tone.id}
                  type="button"
                  onClick={() => onUpdateProfile({ avatarTone: tone.id })}
                  aria-label={`Select ${tone.label} avatar tone`}
                  className={`w-9 h-9 rounded-full flex items-center justify-center ${tone.className} ${
                    profile.avatarTone === tone.id ? 'ring-2 ring-offset-2 ring-[#222222]' : ''
                  }`}
                >
                  {profile.avatarTone === tone.id && <Check className="w-4 h-4" />}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="profile-currency" className="block text-xs font-medium text-[#717171] mb-1.5">
              Preferred currency
            </label>
            <select
              id="profile-currency"
              value={profile.currency}
              onChange={(e) => onUpdateProfile({ currency: e.target.value as CurrencyCode })}
              className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#EBEBEB] bg-white text-sm"
            >
              {(Object.keys(CURRENCIES) as CurrencyCode[]).map((code) => (
                <option key={code} value={code}>
                  {CURRENCIES[code].label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="profile-language" className="block text-xs font-medium text-[#717171] mb-1.5">
              Preferred language (saved note)
            </label>
            <select
              id="profile-language"
              value={profile.language}
              onChange={(e) => onUpdateProfile({ language: e.target.value })}
              className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#EBEBEB] bg-white text-sm"
            >
              {LANGUAGES.map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>
            <p className="text-[11px] text-[#717171] mt-1">
              Stored with your profile; app interface remains in English.
            </p>
          </div>
        </div>
      </section>

      {/* Default Travel Preferences */}
      <section className="bg-white border border-[#EBEBEB] rounded-2xl p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-[#222222]">Default priorities</h2>
          <p className="text-xs text-[#717171] mt-0.5">
            Pre-selected whenever you start a custom Stay Brief from scratch
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {DEFAULT_PREF_KEYS.map((key) => {
            const active = profile.defaultPriorities.includes(key);
            return (
              <button
                key={key}
                type="button"
                onClick={() => toggleDefaultPriority(key)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                  active
                    ? 'bg-[#FF5A5F] text-white border-[#FF5A5F]'
                    : 'bg-[#F7F7F7] text-[#222222] border-[#EBEBEB] hover:bg-[#EBEBEB]/50'
                }`}
              >
                {PRIORITY_LABELS[key].label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Saved Stays & Saved Trip Briefs */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="bg-white border border-[#EBEBEB] rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-[#222222]">
            Stays you’ve saved ({savedProperties.length})
          </h2>
          {savedProperties.length > 0 ? (
            <ul className="divide-y divide-[#EBEBEB]">
              {savedProperties.map((prop) => (
                <li key={prop.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => onOpenProperty(prop.id)}
                      className="text-sm font-medium text-[#222222] hover:text-[#E84B50] truncate block text-left"
                    >
                      {prop.name}
                    </button>
                    <p className="text-xs text-[#717171] tabular-nums">
                      {prop.city} · {formatUsdInCurrency(prop.illustrativeNightlyUsd, profile.currency)}/night (sample)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveSavedProperty(prop.id, prop.name)}
                    aria-label={`Remove ${prop.name}`}
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-[#717171] hover:text-[#E84B50]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-[#717171]">
              You haven’t saved any sample stays yet. Tap the heart on any stay to keep it handy.
            </p>
          )}
        </section>

        <section className="bg-white border border-[#EBEBEB] rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-[#222222]">
            Your Stay Briefs ({trips.length})
          </h2>
          {trips.length > 0 ? (
            <ul className="divide-y divide-[#EBEBEB]">
              {trips.map((trip) => (
                <li key={trip.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => onOpenStayBrief(trip.id)}
                      className="text-sm font-medium text-[#222222] hover:text-[#E84B50] truncate block text-left"
                    >
                      {trip.name}
                    </button>
                    <p className="text-xs text-[#717171] capitalize">
                      {trip.status} ·{' '}
                      {trip.flexibleDestination || !trip.destination
                        ? 'Flexible destination'
                        : trip.destination}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenStayBrief(trip.id)}
                    className="text-xs font-semibold text-[#FF5A5F] hover:text-[#E84B50] shrink-0"
                  >
                    Open
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-[#717171]">
              You haven’t created any Stay Briefs yet—we never fill your account with fake trip history.
            </p>
          )}
        </section>
      </div>

      {/* Privacy & Application Settings */}
      <section className="bg-white border border-[#EBEBEB] rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#222222]" />
          <h2 className="text-base font-semibold text-[#222222]">
            What stays on this device
          </h2>
        </div>

        <label className="flex items-center justify-between gap-4 p-4 rounded-xl bg-[#F7F7F7] border border-[#EBEBEB] cursor-pointer">
          <div>
            <p className="text-sm font-medium text-[#222222]">
              Keep my plans saved in this browser
            </p>
            <p className="text-xs text-[#717171] mt-0.5">
              Saves your Stay Briefs, group preferences, saved stays, checklists, and notes in this browser’s local storage between visits.
            </p>
          </div>
          <input
            type="checkbox"
            checked={profile.persistLocally}
            onChange={(e) => onUpdateProfile({ persistLocally: e.target.checked })}
            className="w-4 h-4 accent-[#FF5A5F] shrink-0"
          />
        </label>

        <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-xl p-4 text-xs text-[#717171] space-y-2 leading-relaxed">
          <p className="font-semibold text-[#222222]">How your data is stored on this device</p>
          <p>
            <strong className="text-[#222222]">What’s stored:</strong> Your display name, avatar colour, currency and language preference, default priorities, Stay Briefs, group preferences you add, saved/compared sample stays, checklists, and itinerary notes.
          </p>
          <p>
            <strong className="text-[#222222]">Where & device-specific:</strong> Everything is stored only inside this browser’s local storage (<code className="font-mono text-[11px]">localStorage</code>) on this device. Nothing is uploaded to a server or synced across devices, other browsers, private windows, or other travellers.
          </p>
          <p>
            <strong className="text-[#222222]">Turning saving off or resetting:</strong> Unchecking the box above stops saving future edits and clears stored data from this browser. Clicking “Start over on this device” permanently deletes all Stay Briefs, checklists, notes, saved stays, and custom preferences on this device and restores defaults.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="button"
            onClick={onReopenCover}
            className="min-h-[40px] px-4 py-2 rounded-lg border border-[#EBEBEB] hover:bg-[#F7F7F7] text-xs font-semibold text-[#222222]"
          >
            Revisit welcome screen
          </button>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="min-h-[40px] px-4 py-2 rounded-lg border border-[#EBEBEB] hover:bg-[#F7F7F7] text-xs font-semibold text-[#E84B50] inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Start over on this device</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetAllData();
                  setConfirmReset(false);
                }}
                className="min-h-[40px] px-4 py-2 rounded-lg bg-[#E84B50] text-white text-xs font-semibold"
              >
                Yes, clear everything
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[40px] px-3 py-2 text-xs text-[#717171]"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </section>

      {/* About & Independent Concept Disclaimer */}
      <section className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-2xl p-6 space-y-3">
        <h2 className="text-base font-semibold text-[#222222]">About Same Trip</h2>
        <p className="text-sm text-[#222222] leading-relaxed">
          <strong>Same Trip</strong> (AIRBNB — Everyone’s on the Same Trip) is an independent design and product concept exploring how people planning together can turn scattered preferences into a clear Stay Brief, weigh honest trade-offs, and prepare calmly for their trip.
        </p>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#222222] pt-2 border-t border-[#EBEBEB]">
          INDEPENDENT CONCEPT EXPERIENCE. NOT AFFILIATED WITH AIRBNB.
        </p>
      </section>
    </div>
  );
};
