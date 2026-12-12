import React, { useEffect, useState } from 'react';
import { Check, Heart, Plus, Scale, Trash2 } from 'lucide-react';
import { DEMO_PROPERTIES } from '../data/properties';
import { CurrencyCode, TripBrief } from '../types';
import { convertFromUsd, formatMoney, formatUsdInCurrency } from '../utils/currency';
import { computeGroupAlignment } from '../utils/groupAlignment';
import { getNightsCount, getTotalTravellers } from '../utils/stayBriefSummary';
import { evaluateStayFit } from '../utils/stayFitEngine';
import { EmptyState } from './ui/EmptyState';
import { SafeImage } from './ui/SafeImage';

interface CompareStaysViewProps {
  comparePropertyIds: string[];
  savedPropertyIds: string[];
  currency: CurrencyCode;
  activeTrip: TripBrief | null;
  onToggleSave: (propertyId: string, name?: string) => void;
  onToggleCompare: (propertyId: string) => void;
  onRemoveFromCompare: (propertyId: string) => void;
  onClearCompare: () => void;
  onOpenProperty: (propertyId: string) => void;
  onSelectForTrip: (tripId: string, propertyId: string, propertyName: string) => void;
  onExploreStays: () => void;
}

export const CompareStaysView: React.FC<CompareStaysViewProps> = ({
  comparePropertyIds,
  savedPropertyIds,
  currency,
  activeTrip,
  onToggleSave,
  onToggleCompare,
  onRemoveFromCompare,
  onClearCompare,
  onOpenProperty,
  onSelectForTrip,
  onExploreStays,
}) => {
  const defaultNights = activeTrip
    ? getNightsCount(activeTrip.checkIn, activeTrip.checkOut, activeTrip.flexibleDates) ?? 5
    : 5;
  const defaultTravellers = activeTrip ? Math.max(1, getTotalTravellers(activeTrip)) : 2;

  const [nights, setNights] = useState<number>(defaultNights);
  const [groupSize, setGroupSize] = useState<number>(defaultTravellers);

  useEffect(() => {
    setNights(defaultNights);
  }, [defaultNights]);

  useEffect(() => {
    setGroupSize(defaultTravellers);
  }, [defaultTravellers]);

  const properties = DEMO_PROPERTIES.filter((p) => comparePropertyIds.includes(p.id));
  const remainingPool = DEMO_PROPERTIES.filter((p) => !comparePropertyIds.includes(p.id));

  const evaluations = properties.map((p) =>
    activeTrip ? evaluateStayFit(p, activeTrip) : null
  );
  const groupAlignment = activeTrip ? computeGroupAlignment(activeTrip) : null;

  if (properties.length === 0) {
    return (
      <div className="space-y-8">
        <div>
          <h1
            className="text-2xl sm:text-3xl font-semibold text-[#222222]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Compare stays side by side
          </h1>
          <p className="text-sm text-[#717171] mt-1">
            Line up 2 or 3 sample stays to see how they stack up on total cost, cost per person, bedrooms, accessibility, and trade-offs.
          </p>
        </div>

        <EmptyState
          icon={Scale}
          title="Nothing lined up to compare yet"
          description="Found a few favourites? Add up to 3 sample stays to weigh costs, bedrooms, distance, and trade-offs side by side—or pick a quick option below."
          primaryActionLabel="Browse sample stays"
          onPrimaryAction={onExploreStays}
        />

        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-[#222222]">Quick-add a sample stay to test comparison</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {DEMO_PROPERTIES.slice(0, 4).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onToggleCompare(p.id)}
                className="p-3 rounded-xl border border-[#EBEBEB] bg-white hover:bg-[#F7F7F7] text-left flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#222222] truncate">{p.name}</p>
                  <p className="text-xs text-[#717171] truncate">{p.city}</p>
                </div>
                <Plus className="w-4 h-4 text-[#FF5A5F] shrink-0" />
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Build balanced trade-off observations without declaring a single blind winner
  const sortedByTotal = [...properties].sort(
    (a, b) => a.illustrativeNightlyUsd - b.illustrativeNightlyUsd
  );
  const lowestCostProp = sortedByTotal[0];
  const highestCostProp = sortedByTotal[sortedByTotal.length - 1];
  const mostBedroomsProp = [...properties].sort((a, b) => b.bedrooms - a.bedrooms)[0];
  const flexiblePolicyProps = properties.filter((p) => p.cancellationPolicy === 'flexible');
  const stepFreeProps = properties.filter(
    (p) => p.capabilities.accessibilityStepFree === 'confirmed'
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#717171]">
            Side-by-side comparison · Up to 3 sample stays
          </p>
          <h1
            className="text-2xl sm:text-3xl font-semibold text-[#222222] mt-1"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Compare our favourites ({properties.length}/3)
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 bg-[#F7F7F7] border border-[#EBEBEB] rounded-lg px-2.5 py-1.5 text-xs">
            <label htmlFor="compare-nights" className="text-[#717171]">
              Nights:
            </label>
            <select
              id="compare-nights"
              value={nights}
              onChange={(e) => setNights(Number(e.target.value))}
              className="bg-white border border-[#EBEBEB] rounded px-1.5 py-0.5 font-semibold tabular-nums"
            >
              {[2, 3, 4, 5, 7, 10, 14].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>

            <label htmlFor="compare-guests" className="text-[#717171] ml-1">
              Travellers:
            </label>
            <select
              id="compare-guests"
              value={groupSize}
              onChange={(e) => setGroupSize(Number(e.target.value))}
              className="bg-white border border-[#EBEBEB] rounded px-1.5 py-0.5 font-semibold tabular-nums"
            >
              {[1, 2, 3, 4, 5, 6, 8].map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>

          {properties.length < 3 && remainingPool.length > 0 && (
            <select
              defaultValue=""
              onChange={(e) => {
                if (e.target.value) onToggleCompare(e.target.value);
              }}
              aria-label="Add another stay to comparison"
              className="min-h-[40px] px-3 py-2 rounded-lg border border-[#EBEBEB] bg-white text-xs font-medium"
            >
              <option value="" disabled>
                + Add another stay...
              </option>
              {remainingPool.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.city})
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={onClearCompare}
            className="text-xs font-medium text-[#717171] hover:text-[#222222]"
          >
            Clear all
          </button>
        </div>
      </div>

      {/* Desktop / Tablet Side-by-Side Comparison */}
      <div className="hidden md:block overflow-x-auto bg-white border border-[#EBEBEB] rounded-2xl">
        <table className="w-full text-left border-collapse table-fixed">
          <thead>
            <tr className="border-b border-[#EBEBEB] align-top">
              <th className="w-48 p-5 text-xs font-semibold uppercase tracking-wider text-[#717171]">
                What you’re weighing
              </th>
              {properties.map((prop) => {
                const saved = savedPropertyIds.includes(prop.id);
                const selectedForTrip = activeTrip?.selectedPropertyId === prop.id;
                return (
                  <th key={prop.id} className="p-5 font-normal align-top">
                    <div className="space-y-3">
                      <div className="aspect-[4/3] w-full rounded-xl overflow-hidden bg-[#F7F7F7] border border-[#EBEBEB]">
                        <SafeImage
                          src={prop.images[0]}
                          alt={prop.name}
                          fallbackLabel={prop.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div>
                        <p className="text-xs text-[#717171]">
                          {prop.propertyTypeLabel} · {prop.city}
                        </p>
                        <button
                          type="button"
                          onClick={() => onOpenProperty(prop.id)}
                          className="text-base font-semibold text-[#222222] hover:text-[#E84B50] text-left mt-0.5"
                        >
                          {prop.name}
                        </button>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onToggleSave(prop.id, prop.name)}
                          className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[#EBEBEB] text-xs font-medium inline-flex items-center gap-1 hover:bg-[#F7F7F7]"
                        >
                          <Heart
                            className={`w-3.5 h-3.5 ${
                              saved ? 'fill-[#FF5A5F] text-[#FF5A5F]' : ''
                            }`}
                          />
                          <span>{saved ? 'Saved' : 'Save stay'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveFromCompare(prop.id)}
                          className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[#EBEBEB] text-xs text-[#717171] hover:text-[#E84B50] inline-flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Remove</span>
                        </button>
                      </div>
                      {activeTrip && (
                        <button
                          type="button"
                          onClick={() => onSelectForTrip(activeTrip.id, prop.id, prop.name)}
                          className={`w-full min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
                            selectedForTrip
                              ? 'bg-[#222222] text-white'
                              : 'bg-[#FF5A5F] hover:bg-[#E84B50] text-white'
                          }`}
                        >
                          {selectedForTrip && <Check className="w-3.5 h-3.5" />}
                          <span>{selectedForTrip ? 'Preferred stay' : 'Choose preferred'}</span>
                        </button>
                      )}
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody className="divide-y divide-[#EBEBEB] text-sm">
            {activeTrip && (
              <tr className="bg-[#F7F7F7]">
                <td className="p-4 font-semibold text-[#222222]">Stay Fit score</td>
                {evaluations.map((ev, i) => (
                  <td key={properties[i].id} className="p-4">
                    <span className="text-lg font-bold text-[#222222] tabular-nums">
                      {ev?.isReliable && ev.overallScore !== null ? `${ev.overallScore}/100` : 'Unscored'}
                    </span>
                    <p className="text-xs text-[#717171] mt-0.5">{ev?.confidenceLabel}</p>
                  </td>
                ))}
              </tr>
            )}

            <tr>
              <td className="p-4 font-medium text-[#717171]">Area & distance</td>
              {properties.map((p) => (
                <td key={p.id} className="p-4 text-[#222222] align-top">
                  <p className="font-medium">
                    {p.neighbourhood}, {p.city}, {p.country}
                  </p>
                  <p className="text-xs text-[#717171] mt-1">{p.distanceToCenterNote}</p>
                </td>
              ))}
            </tr>

            <tr>
              <td className="p-4 font-medium text-[#717171]">Sample nightly rate</td>
              {properties.map((p) => (
                <td key={p.id} className="p-4 font-semibold text-[#222222] tabular-nums">
                  {formatUsdInCurrency(p.illustrativeNightlyUsd, currency)} / night
                </td>
              ))}
            </tr>

            <tr>
              <td className="p-4 font-medium text-[#717171]">
                Estimated total ({nights} nights)
              </td>
              {properties.map((p) => {
                const total = convertFromUsd(p.illustrativeNightlyUsd, currency) * nights;
                return (
                  <td key={p.id} className="p-4 font-semibold text-[#222222] tabular-nums">
                    {formatMoney(total, currency)}
                    <span className="block text-[11px] font-normal text-[#717171]">
                      Sample estimate
                    </span>
                  </td>
                );
              })}
            </tr>

            {groupSize > 1 && (
              <tr>
                <td className="p-4 font-medium text-[#717171]">
                  Split between {groupSize} travellers
                </td>
                {properties.map((p) => {
                  const total = convertFromUsd(p.illustrativeNightlyUsd, currency) * nights;
                  const perPerson = Math.round(total / groupSize);
                  return (
                    <td key={p.id} className="p-4 font-medium text-[#222222] tabular-nums">
                      {formatMoney(perPerson, currency)} each
                      <span className="block text-[11px] font-normal text-[#717171]">
                        Sample split
                      </span>
                    </td>
                  );
                })}
              </tr>
            )}

            <tr>
              <td className="p-4 font-medium text-[#717171]">Space & sleeping</td>
              {properties.map((p) => (
                <td key={p.id} className="p-4 text-[#222222] tabular-nums">
                  {p.bedrooms} bed · {p.bathrooms} bath · up to {p.guestCapacity} guests
                </td>
              ))}
            </tr>

            <tr>
              <td className="p-4 font-medium text-[#717171]">What’s confirmed</td>
              {properties.map((p) => (
                <td key={p.id} className="p-4 text-xs text-[#222222] align-top">
                  <ul className="space-y-1">
                    {p.confirmedAmenities.slice(0, 4).map((a, idx) => (
                      <li key={idx}>• {a}</li>
                    ))}
                  </ul>
                </td>
              ))}
            </tr>

            <tr>
              <td className="p-4 font-medium text-[#717171]">Accessibility</td>
              {properties.map((p) => (
                <td key={p.id} className="p-4 text-xs text-[#222222] align-top leading-relaxed">
                  {p.accessibilitySummary ?? 'Not listed in this sample.'}
                </td>
              ))}
            </tr>

            <tr>
              <td className="p-4 font-medium text-[#717171]">Cancellation</td>
              {properties.map((p) => (
                <td key={p.id} className="p-4 text-xs text-[#222222] align-top leading-relaxed">
                  <span className="font-semibold capitalize">{p.cancellationPolicy}:</span>{' '}
                  {p.cancellationNote}
                </td>
              ))}
            </tr>

            <tr>
              <td className="p-4 font-medium text-[#717171]">What works well</td>
              {properties.map((p, i) => {
                const items = evaluations[i]?.works ?? p.confirmedAmenities.slice(0, 3);
                return (
                  <td key={p.id} className="p-4 text-xs text-[#222222] align-top">
                    <ul className="space-y-1">
                      {items.slice(0, 3).map((w, idx) => (
                        <li key={idx}>• {w}</li>
                      ))}
                    </ul>
                  </td>
                );
              })}
            </tr>

            <tr>
              <td className="p-4 font-medium text-[#717171]">Trade-offs & gaps</td>
              {properties.map((p, i) => {
                const items = [
                  ...(evaluations[i]?.mismatches ?? []),
                  ...(evaluations[i]?.tradeOffs ?? p.tradeOffNotes),
                ];
                return (
                  <td key={p.id} className="p-4 text-xs text-[#222222] align-top">
                    <ul className="space-y-1">
                      {items.slice(0, 3).map((m, idx) => (
                        <li key={idx}>• {m}</li>
                      ))}
                    </ul>
                  </td>
                );
              })}
            </tr>

            <tr>
              <td className="p-4 font-medium text-[#717171]">Still unknown</td>
              {properties.map((p, i) => {
                const items = evaluations[i]?.unknowns ?? p.unknownDetails;
                return (
                  <td key={p.id} className="p-4 text-xs text-[#717171] align-top">
                    <ul className="space-y-1">
                      {items.slice(0, 3).map((u, idx) => (
                        <li key={idx}>• {u}</li>
                      ))}
                    </ul>
                  </td>
                );
              })}
            </tr>
          </tbody>
        </table>
      </div>

      {/* Mobile Stacked Comparison Cards */}
      <div className="md:hidden space-y-5">
        {properties.map((prop, i) => {
          const ev = evaluations[i];
          const saved = savedPropertyIds.includes(prop.id);
          const selectedForTrip = activeTrip?.selectedPropertyId === prop.id;
          const total = convertFromUsd(prop.illustrativeNightlyUsd, currency) * nights;
          const perPerson = Math.round(total / groupSize);
          return (
            <div
              key={prop.id}
              className="bg-white border border-[#EBEBEB] rounded-2xl p-4 space-y-4"
            >
              <div className="flex gap-3">
                <div className="w-24 h-20 rounded-xl overflow-hidden shrink-0 bg-[#F7F7F7]">
                  <SafeImage
                    src={prop.images[0]}
                    alt={prop.name}
                    fallbackLabel={prop.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-[#717171]">
                    {prop.propertyTypeLabel} · {prop.city}
                  </p>
                  <button
                    type="button"
                    onClick={() => onOpenProperty(prop.id)}
                    className="text-base font-semibold text-[#222222] text-left"
                  >
                    {prop.name}
                  </button>
                  <p className="text-sm font-semibold text-[#222222] mt-1 tabular-nums">
                    {formatUsdInCurrency(prop.illustrativeNightlyUsd, currency)} / night ·{' '}
                    {formatMoney(total, currency)} ({nights}n sample)
                  </p>
                  {groupSize > 1 && (
                    <p className="text-xs text-[#717171] tabular-nums">
                      ~{formatMoney(perPerson, currency)} each ({groupSize} travellers · sample)
                    </p>
                  )}
                </div>
              </div>

              {ev && (
                <div className="bg-[#F7F7F7] rounded-xl p-3 flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#717171] shrink-0">Stay Fit</span>
                  <span className="text-sm font-bold text-[#222222] tabular-nums text-right">
                    {ev.isReliable && ev.overallScore !== null
                      ? `${ev.overallScore}/100 · ${ev.confidenceLabel}`
                      : ev.confidenceLabel}
                  </span>
                </div>
              )}

              <div className="text-xs space-y-2">
                <p className="tabular-nums text-[#222222]">
                  <strong>Space:</strong> {prop.bedrooms} bed · {prop.bathrooms} bath · up to{' '}
                  {prop.guestCapacity} guests
                </p>
                <p className="text-[#222222]">
                  <strong>Area:</strong> {prop.distanceToCenterNote}
                </p>
                <p className="text-[#222222]">
                  <strong>Accessibility:</strong>{' '}
                  {prop.accessibilitySummary ?? 'Not listed in this sample.'}
                </p>
                <p className="text-[#222222]">
                  <strong>Cancellation:</strong>{' '}
                  <span className="capitalize">{prop.cancellationPolicy}</span> — {prop.cancellationNote}
                </p>
                <div>
                  <strong className="text-[#222222]">What works well:</strong>
                  <ul className="mt-1 space-y-0.5 text-[#222222]">
                    {(ev?.works ?? prop.confirmedAmenities).slice(0, 3).map((w, idx) => (
                      <li key={idx}>• {w}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <strong className="text-[#222222]">Trade-offs & gaps:</strong>
                  <ul className="mt-1 space-y-0.5 text-[#717171]">
                    {[...(ev?.mismatches ?? []), ...prop.tradeOffNotes]
                      .slice(0, 2)
                      .map((m, idx) => (
                        <li key={idx}>• {m}</li>
                      ))}
                  </ul>
                </div>
                <div>
                  <strong className="text-[#222222]">Still unknown:</strong>
                  <ul className="mt-1 space-y-0.5 text-[#717171]">
                    {(ev?.unknowns ?? prop.unknownDetails).slice(0, 2).map((u, idx) => (
                      <li key={idx}>• {u}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-2 border-t border-[#EBEBEB]">
                <button
                  type="button"
                  onClick={() => onToggleSave(prop.id, prop.name)}
                  className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[#EBEBEB] text-xs font-medium inline-flex items-center gap-1.5"
                >
                  <Heart className={`w-3.5 h-3.5 ${saved ? 'fill-[#FF5A5F] text-[#FF5A5F]' : ''}`} />
                  <span>{saved ? 'Saved' : 'Save stay'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveFromCompare(prop.id)}
                  className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[#EBEBEB] text-xs text-[#717171]"
                >
                  Remove
                </button>
                {activeTrip && (
                  <button
                    type="button"
                    onClick={() => onSelectForTrip(activeTrip.id, prop.id, prop.name)}
                    className={`flex-1 min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold ${
                      selectedForTrip
                        ? 'bg-[#222222] text-white'
                        : 'bg-[#FF5A5F] text-white'
                    }`}
                  >
                    {selectedForTrip ? 'Preferred stay' : 'Choose preferred'}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Group Trade-Off Summary (Balanced guidance without blind winner picking) */}
      {properties.length >= 2 && (
        <section className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-2xl p-6 space-y-3">
          <h2 className="text-base font-semibold text-[#222222]">
            How these stays compare for your group
          </h2>
          <p className="text-xs text-[#717171]">
            Every stay brings its own trade-off between budget, space, flexibility, and location—talk through what matters most before you pick a favourite.
          </p>
          <ul className="space-y-2 text-sm text-[#222222]">
            {lowestCostProp.id !== highestCostProp.id && (
              <li>
                • <strong>Budget:</strong> <strong>{lowestCostProp.name}</strong> has the lowest {nights}-night total (
                {formatMoney(convertFromUsd(lowestCostProp.illustrativeNightlyUsd, currency) * nights, currency)}
                ), saving{' '}
                {formatMoney(
                  (highestCostProp.illustrativeNightlyUsd - lowestCostProp.illustrativeNightlyUsd) *
                    nights *
                    convertFromUsd(1, currency),
                  currency
                )}{' '}
                compared with <strong>{highestCostProp.name}</strong>.
              </li>
            )}
            <li>
              • <strong>Bedrooms:</strong> <strong>{mostBedroomsProp.name}</strong> gives you the most separate sleeping rooms ({mostBedroomsProp.bedrooms}{' '}
              {mostBedroomsProp.bedrooms === 1 ? 'bedroom' : 'bedrooms'}, up to {mostBedroomsProp.guestCapacity} guests).
            </li>
            <li>
              • <strong>Flexibility & access:</strong>{' '}
              {flexiblePolicyProps.length > 0
                ? `${flexiblePolicyProps.map((p) => p.name).join(' and ')} ${
                    flexiblePolicyProps.length === 1 ? 'offers' : 'offer'
                  } flexible cancellation.`
                : 'None of these stays have flexible cancellation terms.'}{' '}
              {stepFreeProps.length > 0
                ? `${stepFreeProps.map((p) => p.name).join(' and ')} ${
                    stepFreeProps.length === 1 ? 'lists' : 'list'
                  } step-free or lift access.`
                : 'None of these sample stays list step-free access.'}
            </li>
            {groupAlignment && groupAlignment.conflicts.length > 0 && (
              <li>
                • <strong>Group note:</strong> {groupAlignment.conflicts[0]}
              </li>
            )}
          </ul>
        </section>
      )}
    </div>
  );
};
