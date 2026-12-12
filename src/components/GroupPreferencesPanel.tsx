import React, { useState } from 'react';
import {
  AlertCircle,
  Check,
  Edit3,
  Lightbulb,
  Plus,
  ShieldAlert,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { CATEGORY_LABELS, PRIORITY_LABELS } from '../data/properties';
import { CompanionProfile, PriorityKey, PropertyCategory, TripBrief } from '../types';
import { CURRENCIES, formatMoney } from '../utils/currency';
import {
  computeGroupAlignment,
  formatPriorityList,
  SAMPLE_COMPANION_PRESETS,
} from '../utils/groupAlignment';

interface GroupPreferencesPanelProps {
  trip: TripBrief;
  onAddCompanion: (tripId: string, companion: CompanionProfile) => void;
  onUpdateCompanion: (
    tripId: string,
    companionId: string,
    updater: (c: CompanionProfile) => CompanionProfile
  ) => void;
  onRemoveCompanion: (tripId: string, companionId: string) => void;
  onToggleGroupSkipped: (tripId: string, skipped: boolean) => void;
}

const COMP_PRIORITY_OPTIONS: PriorityKey[] = [
  'location',
  'quiet',
  'bedrooms',
  'bathrooms',
  'kitchen',
  'workspace',
  'internet',
  'outdoor_space',
  'child_friendly',
  'accessibility',
  'cancellation',
  'value',
  'luxury',
];

export const GroupPreferencesPanel: React.FC<GroupPreferencesPanelProps> = ({
  trip,
  onAddCompanion,
  onUpdateCompanion,
  onRemoveCompanion,
  onToggleGroupSkipped,
}) => {
  const [showForm, setShowForm] = useState(false);
  const [editingCompanionId, setEditingCompanionId] = useState<string | null>(null);

  const [formName, setFormName] = useState('');
  const [formStatus, setFormStatus] = useState<'responded' | 'pending'>('responded');
  const [formType, setFormType] = useState<PropertyCategory | 'flexible'>('flexible');
  const [formBudgetTier, setFormBudgetTier] = useState<'budget' | 'balanced' | 'comfort'>('balanced');
  const [formBudgetLimit, setFormBudgetLimit] = useState<string>('');
  const [formLocation, setFormLocation] = useState<'central' | 'quiet' | 'coastal' | 'flexible'>('flexible');
  const [formMustHaves, setFormMustHaves] = useState<PriorityKey[]>(['bedrooms']);
  const [formNiceToHaves, setFormNiceToHaves] = useState<PriorityKey[]>(['kitchen']);
  const [formDealBreakers, setFormDealBreakers] = useState('');
  const [formConcerns, setFormConcerns] = useState('');

  const alignment = computeGroupAlignment(trip);
  const currencySymbol = CURRENCIES[trip.currency].symbol.trim();

  const resetForm = () => {
    setEditingCompanionId(null);
    setFormName('');
    setFormStatus('responded');
    setFormType('flexible');
    setFormBudgetTier('balanced');
    setFormBudgetLimit('');
    setFormLocation('flexible');
    setFormMustHaves(['bedrooms']);
    setFormNiceToHaves(['kitchen']);
    setFormDealBreakers('');
    setFormConcerns('');
    setShowForm(false);
  };

  const openAddForm = () => {
    resetForm();
    setShowForm(true);
  };

  const openEditForm = (comp: CompanionProfile) => {
    setEditingCompanionId(comp.id);
    setFormName(comp.name);
    setFormStatus(comp.inviteStatus);
    setFormType(comp.preferredType);
    setFormBudgetTier(comp.budgetComfort);
    setFormBudgetLimit(comp.budgetLimit ? String(comp.budgetLimit) : '');
    setFormLocation(comp.preferredLocation);
    setFormMustHaves(comp.mustHaves);
    setFormNiceToHaves(comp.niceToHaves);
    setFormDealBreakers(comp.dealBreakers || '');
    setFormConcerns(comp.concerns || '');
    setShowForm(true);
  };

  const handleSaveCompanion = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedLimit = Number(formBudgetLimit);
    const budgetLimit = !Number.isNaN(parsedLimit) && parsedLimit > 0 ? parsedLimit : undefined;
    const cleanName = formName.trim() || `Traveller ${trip.companions.length + 1}`;
    const cleanNiceToHaves = formNiceToHaves.filter((k) => !formMustHaves.includes(k));

    if (editingCompanionId) {
      onUpdateCompanion(trip.id, editingCompanionId, (c) => ({
        ...c,
        name: cleanName,
        inviteStatus: formStatus,
        preferredType: formType,
        budgetComfort: formBudgetTier,
        budgetLimit,
        preferredLocation: formLocation,
        mustHaves: formMustHaves,
        niceToHaves: cleanNiceToHaves,
        dealBreakers: formDealBreakers.trim(),
        concerns: formConcerns.trim(),
      }));
    } else {
      const comp: CompanionProfile = {
        id: `comp-${Date.now()}`,
        name: cleanName,
        isDemo: false,
        inviteStatus: formStatus,
        preferredType: formType,
        budgetComfort: formBudgetTier,
        budgetLimit,
        preferredLocation: formLocation,
        mustHaves: formMustHaves,
        niceToHaves: cleanNiceToHaves,
        dealBreakers: formDealBreakers.trim(),
        concerns: formConcerns.trim(),
      };
      onAddCompanion(trip.id, comp);
    }

    resetForm();
  };

  const toggleKeyInList = (
    key: PriorityKey,
    list: PriorityKey[],
    setter: React.Dispatch<React.SetStateAction<PriorityKey[]>>
  ) => {
    setter(list.includes(key) ? list.filter((k) => k !== key) : [...list, key]);
  };

  if (trip.tripType === 'solo' && trip.groupSkipped) {
    return (
      <section className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-semibold text-[#222222]">
            Planning solo — no group preferences needed
          </h3>
          <p className="text-sm text-[#717171] mt-1">
            You’re planning a solo trip, so it’s just your priorities guiding the Stay Brief. If someone might join later, you can add their wishes here anytime.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onToggleGroupSkipped(trip.id, false)}
          className="min-h-[42px] px-4 py-2 rounded-lg bg-white border border-[#EBEBEB] hover:bg-[#EBEBEB]/40 text-xs font-semibold text-[#222222] whitespace-nowrap shrink-0"
        >
          Add someone’s preferences
        </button>
      </section>
    );
  }

  const allDealBreakers = trip.companions
    .filter((c) => c.inviteStatus === 'responded' && c.dealBreakers.trim().length > 0)
    .map((c) => ({ name: c.name, text: c.dealBreakers.trim() }));

  return (
    <section id="group-preferences-section" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#717171]">
            Recorded on this device · Try different voices without sending real invites
          </p>
          <h2 className="text-xl font-semibold text-[#222222] mt-0.5">
            Let’s hear what everyone wants
          </h2>
          <p className="text-sm text-[#717171] mt-1">
            {alignment.respondedCount} of {alignment.totalParticipants}{' '}
            {alignment.totalParticipants === 1 ? 'person’s preferences are' : 'people’s preferences are'} included (you +{' '}
            {trip.companions.filter((c) => c.inviteStatus === 'responded').length} of{' '}
            {trip.companions.length} added here).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => (showForm ? resetForm() : openAddForm())}
            className="min-h-[40px] px-4 py-2 rounded-lg bg-[#222222] hover:bg-[#333333] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            {showForm ? <X className="w-3.5 h-3.5" /> : <UserPlus className="w-3.5 h-3.5" />}
            <span>{showForm ? 'Close form' : 'Add someone’s preferences'}</span>
          </button>

          {trip.tripType === 'solo' && (
            <button
              type="button"
              onClick={() => onToggleGroupSkipped(trip.id, true)}
              className="min-h-[40px] px-3 py-2 text-xs text-[#717171] hover:text-[#222222] whitespace-nowrap"
            >
              Keep it solo
            </button>
          )}
        </div>
      </div>

      {/* Quick Sample Presets */}
      <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <span className="text-xs font-medium text-[#222222]">
          Want to see how differing needs show up? Try a sample traveller:
        </span>
        <div className="flex flex-wrap gap-2">
          {SAMPLE_COMPANION_PRESETS.map((preset) => {
            const alreadyAdded = trip.companions.some((c) => c.name === preset.name);
            return (
              <button
                key={preset.name}
                type="button"
                disabled={alreadyAdded}
                onClick={() =>
                  onAddCompanion(trip.id, {
                    ...preset,
                    id: `comp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                  })
                }
                className="min-h-[36px] px-3 py-1.5 rounded-lg bg-white border border-[#EBEBEB] hover:bg-[#EBEBEB]/50 disabled:opacity-45 text-xs font-medium text-[#222222] inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{preset.name.replace(' (Sample)', '')}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Add / Edit Traveller Form */}
      {showForm && (
        <form
          onSubmit={handleSaveCompanion}
          className="bg-white border border-[#EBEBEB] rounded-xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#222222]">
              {editingCompanionId ? 'Update their preferences' : 'Add a traveller’s preferences'}
            </h3>
            <span className="text-xs text-[#717171]">Saved only in this browser</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div>
              <label htmlFor="comp-name" className="block text-xs font-medium text-[#717171] mb-1">
                Who is this for?
              </label>
              <input
                id="comp-name"
                type="text"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="e.g. Priya"
                className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#EBEBEB] text-sm"
              />
            </div>

            <div>
              <label htmlFor="comp-status" className="block text-xs font-medium text-[#717171] mb-1">
                Ready to include?
              </label>
              <select
                id="comp-status"
                value={formStatus}
                onChange={(e) => setFormStatus(e.target.value as 'responded' | 'pending')}
                className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#EBEBEB] bg-white text-sm"
              >
                <option value="responded">Yes, include now</option>
                <option value="pending">Still deciding</option>
              </select>
            </div>

            <div>
              <label htmlFor="comp-type" className="block text-xs font-medium text-[#717171] mb-1">
                Place they’d feel at home in
              </label>
              <select
                id="comp-type"
                value={formType}
                onChange={(e) => setFormType(e.target.value as PropertyCategory | 'flexible')}
                className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#EBEBEB] bg-white text-sm"
              >
                <option value="flexible">Open to anything</option>
                <option value="entire_homes">Entire homes</option>
                <option value="apartments">Apartments</option>
                <option value="villas">Villas</option>
                <option value="cabins">Cabins</option>
                <option value="boutique">Boutique stays</option>
              </select>
            </div>

            <div>
              <label htmlFor="comp-location" className="block text-xs font-medium text-[#717171] mb-1">
                Area they prefer
              </label>
              <select
                id="comp-location"
                value={formLocation}
                onChange={(e) =>
                  setFormLocation(e.target.value as 'central' | 'quiet' | 'coastal' | 'flexible')
                }
                className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#EBEBEB] bg-white text-sm"
              >
                <option value="flexible">Open to anything</option>
                <option value="central">Central & walkable</option>
                <option value="quiet">Quiet neighbourhood</option>
                <option value="coastal">By the coast or nature</option>
              </select>
            </div>

            <div>
              <label htmlFor="comp-budget-limit" className="block text-xs font-medium text-[#717171] mb-1">
                Comfortable budget limit ({currencySymbol})
              </label>
              <input
                id="comp-budget-limit"
                type="number"
                min={0}
                step={25}
                value={formBudgetLimit}
                onChange={(e) => setFormBudgetLimit(e.target.value)}
                placeholder="e.g. 350"
                className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#EBEBEB] text-sm tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <p className="text-xs font-medium text-[#717171] mb-1.5">How they feel about spending</p>
              <div className="flex gap-2">
                {(['budget', 'balanced', 'comfort'] as const).map((tier) => (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => setFormBudgetTier(tier)}
                    className={`flex-1 min-h-[38px] px-2.5 py-1.5 rounded-lg border text-xs font-medium ${
                      formBudgetTier === tier
                        ? 'bg-[#222222] text-white border-[#222222]'
                        : 'bg-white text-[#222222] border-[#EBEBEB]'
                    }`}
                  >
                    {tier === 'budget' ? 'Value-focused' : tier === 'balanced' ? 'Balanced' : 'Extra comfort'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="comp-dealbreakers" className="block text-xs font-medium text-[#717171] mb-1.5">
                What would feel like a deal-breaker?
              </label>
              <input
                id="comp-dealbreakers"
                type="text"
                value={formDealBreakers}
                onChange={(e) => setFormDealBreakers(e.target.value)}
                placeholder="e.g. No shared bedrooms, step-free entry required"
                className="w-full min-h-[38px] px-3 py-1.5 rounded-lg border border-[#EBEBEB] text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="comp-concerns" className="block text-xs font-medium text-[#717171] mb-1.5">
              Anything else the group should keep in mind?
            </label>
            <input
              id="comp-concerns"
              type="text"
              value={formConcerns}
              onChange={(e) => setFormConcerns(e.target.value)}
              placeholder="e.g. Needs quiet nights or walkable morning coffee"
              className="w-full min-h-[38px] px-3 py-1.5 rounded-lg border border-[#EBEBEB] text-sm"
            />
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-[#717171]">Must-haves for them</p>
            <div className="flex flex-wrap gap-1.5">
              {COMP_PRIORITY_OPTIONS.map((key) => {
                const selected = formMustHaves.includes(key);
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => toggleKeyInList(key, formMustHaves, setFormMustHaves)}
                    className={`px-2.5 py-1 rounded-lg border text-xs font-medium ${
                      selected
                        ? 'bg-[#FF5A5F] text-white border-[#FF5A5F]'
                        : 'bg-white text-[#222222] border-[#EBEBEB]'
                    }`}
                  >
                    {PRIORITY_LABELS[key].label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-[#717171]">Nice-to-haves (flexible)</p>
            <div className="flex flex-wrap gap-1.5">
              {COMP_PRIORITY_OPTIONS.map((key) => {
                const selected = formNiceToHaves.includes(key);
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => toggleKeyInList(key, formNiceToHaves, setFormNiceToHaves)}
                    className={`px-2.5 py-1 rounded-lg border text-xs font-medium ${
                      selected
                        ? 'bg-[#222222] text-white border-[#222222]'
                        : 'bg-white text-[#222222] border-[#EBEBEB]'
                    }`}
                  >
                    {PRIORITY_LABELS[key].label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={resetForm}
              className="min-h-[40px] px-4 py-2 rounded-lg border border-[#EBEBEB] text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[40px] px-5 py-2 rounded-lg bg-[#FF5A5F] hover:bg-[#E84B50] text-white text-xs font-semibold whitespace-nowrap"
            >
              {editingCompanionId ? 'Save preferences' : 'Add to group'}
            </button>
          </div>
        </form>
      )}

      {/* Companion Cards */}
      {trip.companions.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {trip.companions.map((comp) => (
            <div
              key={comp.id}
              className="bg-white border border-[#EBEBEB] rounded-xl p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-[#222222]">{comp.name}</p>
                  <p className="text-xs text-[#717171]">
                    {comp.isDemo ? 'Sample traveller' : 'Saved on this device'} ·{' '}
                    {comp.inviteStatus === 'responded'
                      ? 'Included in Stay Fit'
                      : 'Still deciding'}
                  </p>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateCompanion(trip.id, comp.id, (c) => ({
                        ...c,
                        inviteStatus: c.inviteStatus === 'responded' ? 'pending' : 'responded',
                      }))
                    }
                    className="min-h-[32px] px-2.5 py-1 rounded-lg border border-[#EBEBEB] text-xs font-medium hover:bg-[#F7F7F7] inline-flex items-center gap-1"
                    title="Include or pause their wishes in your group summary"
                  >
                    <Check className="w-3 h-3" />
                    <span>{comp.inviteStatus === 'responded' ? 'Included' : 'Include'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditForm(comp)}
                    aria-label={`Edit ${comp.name}`}
                    className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg text-[#717171] hover:text-[#222222] hover:bg-[#F7F7F7]"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveCompanion(trip.id, comp.id)}
                    aria-label={`Remove ${comp.name}`}
                    className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg text-[#717171] hover:text-[#E84B50] hover:bg-[#F7F7F7]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {comp.inviteStatus === 'responded' ? (
                <div className="text-xs text-[#222222] space-y-1.5 pt-2 border-t border-[#EBEBEB]">
                  <p>
                    <span className="text-[#717171]">Style & budget:</span>{' '}
                    {comp.preferredType === 'flexible'
                      ? 'Open to any stay type'
                      : CATEGORY_LABELS[comp.preferredType]}{' '}
                    · <span className="capitalize">{comp.preferredLocation}</span> ·{' '}
                    <span>
                      {comp.budgetComfort === 'budget'
                        ? 'Value-focused'
                        : comp.budgetComfort === 'balanced'
                        ? 'Balanced'
                        : 'Extra comfort'}
                    </span>
                    {typeof comp.budgetLimit === 'number' && comp.budgetLimit > 0 && (
                      <span className="tabular-nums font-semibold">
                        {' '}
                        · Up to {formatMoney(comp.budgetLimit, trip.currency)}
                      </span>
                    )}
                  </p>
                  {comp.mustHaves.length > 0 && (
                    <p>
                      <span className="text-[#717171]">Must-haves:</span>{' '}
                      {formatPriorityList(comp.mustHaves)}
                    </p>
                  )}
                  {comp.niceToHaves.length > 0 && (
                    <p>
                      <span className="text-[#717171]">Nice-to-haves:</span>{' '}
                      {formatPriorityList(comp.niceToHaves)}
                    </p>
                  )}
                  {comp.dealBreakers && (
                    <p className="text-[#E84B50] font-medium">
                      Deal-breaker: {comp.dealBreakers}
                    </p>
                  )}
                  {comp.concerns && (
                    <p className="text-[#717171] italic">“{comp.concerns}”</p>
                  )}
                </div>
              ) : (
                <p className="text-xs text-[#717171] pt-2 border-t border-[#EBEBEB]">
                  Waiting in draft. Click “Include” when you want their wishes factored into Stay Fit and trade-offs.
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Group Alignment Summary */}
      <div className="bg-white border border-[#EBEBEB] rounded-xl p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-[#EBEBEB] pb-3">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[#FF5A5F]" />
            <h3 className="text-base font-semibold text-[#222222]">
              How your group lines up
            </h3>
          </div>
          <span className="text-xs text-[#717171] tabular-nums">
            {alignment.respondedCount}/{alignment.totalParticipants} included
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Where travellers agree */}
          <div className="space-y-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-emerald-700 flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5" />
              Where your preferences match
            </h4>
            {alignment.sharedPriorities.length > 0 ? (
              <p className="text-sm text-[#222222] leading-relaxed">
                {formatPriorityList(alignment.sharedPriorities)}
              </p>
            ) : (
              <p className="text-sm text-[#717171]">
                Add another person’s wishes above and we’ll highlight where everyone already agrees.
              </p>
            )}
          </div>

          {/* Non-Negotiables & Deal-breakers */}
          <div className="space-y-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#717171] flex items-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5 text-[#FF5A5F]" />
              Deal-breakers & non-negotiables
            </h4>
            {alignment.nonNegotiables.length > 0 || allDealBreakers.length > 0 ? (
              <div className="space-y-1.5 text-sm text-[#222222]">
                {alignment.nonNegotiables.length > 0 && (
                  <p className="leading-relaxed">
                    {formatPriorityList(alignment.nonNegotiables)}
                  </p>
                )}
                {allDealBreakers.map((db, i) => (
                  <p key={i} className="text-xs text-[#E84B50]">
                    • <strong>{db.name}:</strong> {db.text}
                  </p>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[#717171]">
                No strict deal-breakers added yet—you have plenty of flexibility.
              </p>
            )}
          </div>

          {/* Where travellers disagree */}
          <div className="space-y-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-amber-700 flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5" />
              Where preferences differ — and that’s normal
            </h4>
            {alignment.conflicts.length > 0 ? (
              <ul className="space-y-1.5 text-sm text-[#222222]">
                {alignment.conflicts.map((conflict, idx) => (
                  <li key={idx} className="leading-relaxed">
                    • {conflict}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-[#717171]">
                No direct clashes right now among the people included.
              </p>
            )}
          </div>

          {/* Possible Compromises */}
          <div className="space-y-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#717171] flex items-center gap-1.5">
              <Lightbulb className="w-3.5 h-3.5 text-emerald-700" />
              Practical compromises to talk through
            </h4>
            {alignment.compromises.length > 0 ? (
              <ul className="space-y-1.5 text-sm text-[#222222]">
                {alignment.compromises.map((comp, idx) => (
                  <li key={idx} className="leading-relaxed">
                    • {comp}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-[#717171]">
                Everyone’s wishes fit comfortably together—no tricky trade-offs needed yet.
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
