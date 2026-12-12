import React, { useEffect, useMemo, useState } from 'react';
import {
  BookmarkPlus,
  Check,
  CheckCircle2,
  Heart,
  HelpCircle,
  MapPin,
  Scale,
  Shield,
  Sparkles,
  Star,
} from 'lucide-react';
import { DEMO_PROPERTIES } from '../data/properties';
import { CurrencyCode, TripBrief } from '../types';
import { convertFromUsd, formatMoney, formatUsdInCurrency } from '../utils/currency';
import { getNightsCount } from '../utils/stayBriefSummary';
import { evaluateStayFit } from '../utils/stayFitEngine';
import { SafeImage } from './ui/SafeImage';
import { StayFitPanel } from './ui/StayFitPanel';

interface PropertyDetailViewProps {
  propertyId: string;
  currency: CurrencyCode;
  trips: TripBrief[];
  activeTrip: TripBrief | null;
  isSaved: boolean;
  isCompared: boolean;
  onToggleSave: (propertyId: string, name?: string) => void;
  onToggleCompare: (propertyId: string) => void;
  onToggleCandidateForTrip: (tripId: string, propertyId: string, propertyName: string) => void;
  onSelectForTrip: (tripId: string, propertyId: string, propertyName: string) => void;
  onStartNewTrip: () => void;
  onOpenCompare: () => void;
}

export const PropertyDetailView: React.FC<PropertyDetailViewProps> = ({
  propertyId,
  currency,
  trips,
  activeTrip,
  isSaved,
  isCompared,
  onToggleSave,
  onToggleCompare,
  onToggleCandidateForTrip,
  onSelectForTrip,
  onStartNewTrip,
  onOpenCompare,
}) => {
  const property = DEMO_PROPERTIES.find((p) => p.id === propertyId) ?? DEMO_PROPERTIES[0];
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [evalTripId, setEvalTripId] = useState<string>(activeTrip?.id ?? trips[0]?.id ?? '');
  const [showEvaluation, setShowEvaluation] = useState<boolean>(Boolean(activeTrip));

  useEffect(() => {
    setActiveImageIdx(0);
  }, [propertyId]);

  useEffect(() => {
    if (activeTrip?.id) {
      setEvalTripId(activeTrip.id);
      setShowEvaluation(true);
    } else if (trips.length > 0 && !trips.some((t) => t.id === evalTripId)) {
      setEvalTripId(trips[0].id);
    }
  }, [activeTrip?.id, trips, evalTripId]);

  const selectedEvalTrip = trips.find((t) => t.id === evalTripId) ?? activeTrip ?? null;

  const derivedNights = selectedEvalTrip
    ? getNightsCount(
        selectedEvalTrip.checkIn,
        selectedEvalTrip.checkOut,
        selectedEvalTrip.flexibleDates
      ) ?? 5
    : 5;

  const [sampleNights, setSampleNights] = useState<number>(derivedNights);

  useEffect(() => {
    setSampleNights(derivedNights);
  }, [derivedNights]);

  const nightlyConverted = convertFromUsd(property.illustrativeNightlyUsd, currency);
  const estimatedTotal = nightlyConverted * sampleNights;

  const evaluation = useMemo(() => {
    if (!selectedEvalTrip) return null;
    return evaluateStayFit(property, selectedEvalTrip);
  }, [property, selectedEvalTrip]);

  const isSelectedForActiveTrip =
    selectedEvalTrip?.selectedPropertyId === property.id;
  const isShortlistedForTrip =
    selectedEvalTrip?.candidatePropertyIds.includes(property.id) ?? false;

  return (
    <div className="space-y-8">
      {/* Header & Gallery */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#717171]">
              Sample stay · {property.propertyTypeLabel}
            </p>
            <h1
              className="text-2xl sm:text-3xl font-semibold text-[#222222] mt-1"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {property.name}
            </h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[#717171] mt-1.5">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#222222]" />
                {property.neighbourhood}, {property.city}, {property.country}
              </span>
              {property.sampleRating !== null && (
                <span className="inline-flex items-center gap-1 text-[#222222] font-medium tabular-nums">
                  <Star className="w-4 h-4 fill-[#222222]" />
                  {property.sampleRating.toFixed(1)} (sample rating)
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onToggleSave(property.id, property.name)}
              className="min-h-[42px] px-4 py-2 rounded-lg border border-[#EBEBEB] hover:bg-[#F7F7F7] text-xs font-semibold text-[#222222] inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Heart className={`w-4 h-4 ${isSaved ? 'fill-[#FF5A5F] text-[#FF5A5F]' : ''}`} />
              <span>{isSaved ? 'Saved' : 'Save stay'}</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleCompare(property.id)}
              className={`min-h-[42px] px-4 py-2 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap ${
                isCompared
                  ? 'bg-[#222222] text-white border-[#222222]'
                  : 'border-[#EBEBEB] bg-white hover:bg-[#F7F7F7] text-[#222222]'
              }`}
            >
              <Scale className="w-4 h-4" />
              <span>{isCompared ? 'In compare' : 'Compare'}</span>
            </button>

            {isCompared && (
              <button
                type="button"
                onClick={onOpenCompare}
                className="min-h-[42px] px-3 py-2 text-xs font-semibold text-[#FF5A5F] hover:text-[#E84B50] whitespace-nowrap"
              >
                See comparison
              </button>
            )}
          </div>
        </div>

        {/* Image Gallery */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          <div className="lg:col-span-9 aspect-[16/10] bg-[#F7F7F7] rounded-2xl overflow-hidden border border-[#EBEBEB]">
            <SafeImage
              src={property.images[activeImageIdx] ?? property.images[0]}
              alt={`${property.name} view ${activeImageIdx + 1}`}
              className="w-full h-full object-cover"
              fallbackLabel={property.name}
            />
          </div>

          <div className="lg:col-span-3 grid grid-cols-3 lg:grid-cols-1 gap-3">
            {property.images.map((img, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setActiveImageIdx(idx)}
                className={`block w-full aspect-[4/3] lg:aspect-[16/10] rounded-xl overflow-hidden border transition-opacity ${
                  activeImageIdx === idx
                    ? 'border-[#222222] ring-2 ring-[#222222]'
                    : 'border-[#EBEBEB] opacity-80 hover:opacity-100'
                }`}
              >
                <SafeImage
                  src={img}
                  alt={`${property.name} thumbnail ${idx + 1}`}
                  fallbackLabel={property.name}
                  className="w-full h-full object-cover"
                />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content + Illustrative Estimate Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Details Column */}
        <div className="lg:col-span-8 space-y-8">
          <section className="pb-6 border-b border-[#EBEBEB] space-y-3">
            <p className="text-sm font-medium text-[#222222] tabular-nums">
              Up to {property.guestCapacity} guests · {property.bedrooms}{' '}
              {property.bedrooms === 1 ? 'bedroom' : 'bedrooms'} · {property.bathrooms}{' '}
              {property.bathrooms === 1 ? 'bathroom' : 'bathrooms'}
            </p>
            <p className="text-base text-[#222222] leading-relaxed">{property.description}</p>
          </section>

          {/* Confirmed Amenities vs Unknowns */}
          <section className="pb-6 border-b border-[#EBEBEB] grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="space-y-3">
              <h2 className="text-base font-semibold text-[#222222] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                What’s included in this sample
              </h2>
              <ul className="space-y-2 text-sm text-[#222222]">
                {property.confirmedAmenities.map((item, idx) => (
                  <li key={idx}>• {item}</li>
                ))}
              </ul>
            </div>

            <div className="space-y-3">
              <h2 className="text-base font-semibold text-[#222222] flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-[#717171]" />
                Details not listed in this sample
              </h2>
              <ul className="space-y-2 text-sm text-[#717171]">
                {property.unknownDetails.map((item, idx) => (
                  <li key={idx}>• {item}</li>
                ))}
              </ul>
            </div>
          </section>

          {/* Location, Accessibility, House Rules & Cancellation */}
          <section className="space-y-5">
            <div>
              <h2 className="text-base font-semibold text-[#222222]">Where it sits & how far things are</h2>
              <p className="text-xs font-medium text-[#222222] mt-1">
                {property.distanceToCenterNote}
              </p>
              <p className="text-sm text-[#717171] mt-1 leading-relaxed">
                {property.locationSummary}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <h3 className="text-sm font-semibold text-[#222222]">Accessibility notes</h3>
                <p className="text-sm text-[#717171] mt-1 leading-relaxed">
                  {property.accessibilitySummary ??
                    'Accessibility details aren’t listed for this sample stay.'}
                </p>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-[#222222] flex items-center gap-1.5">
                  <Shield className="w-4 h-4 text-[#222222]" />
                  Cancellation terms (sample)
                </h3>
                <p className="text-sm text-[#717171] mt-1 leading-relaxed">
                  {property.cancellationNote}
                </p>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-[#222222]">House rules (sample)</h3>
              <ul className="mt-1.5 space-y-1 text-sm text-[#717171]">
                {property.houseRules.map((rule, idx) => (
                  <li key={idx}>• {rule}</li>
                ))}
              </ul>
            </div>
          </section>
        </div>

        {/* Right Sticky Planning Summary Module */}
        <aside className="lg:col-span-4 bg-white border border-[#EBEBEB] rounded-2xl p-6 space-y-5 lg:sticky lg:top-24">
          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-bold text-[#222222] tabular-nums">
                {formatUsdInCurrency(property.illustrativeNightlyUsd, currency)}
              </span>
              <span className="text-sm text-[#717171]">/ night (sample)</span>
            </div>
            <p className="text-xs text-[#717171] mt-0.5">
              Sample estimate only — not live availability or pricing
            </p>
          </div>

          <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="estimate-nights" className="font-medium text-[#717171]">
                Length of stay
              </label>
              <select
                id="estimate-nights"
                value={sampleNights}
                onChange={(e) => setSampleNights(Number(e.target.value))}
                className="px-2 py-1 rounded-md border border-[#EBEBEB] bg-white text-xs font-semibold tabular-nums"
              >
                {[2, 3, 4, 5, 7, 10, 14].map((n) => (
                  <option key={n} value={n}>
                    {n} nights
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center justify-between text-sm font-semibold text-[#222222] pt-2 border-t border-[#EBEBEB]">
              <span>Estimated total</span>
              <span className="tabular-nums">{formatMoney(estimatedTotal, currency)}</span>
            </div>
          </div>

          {/* Evaluate against Stay Brief CTA */}
          {trips.length > 0 ? (
            <div className="space-y-3">
              {trips.length > 1 && (
                <div>
                  <label className="block text-xs font-medium text-[#717171] mb-1">
                    Stay Brief to check against
                  </label>
                  <select
                    value={selectedEvalTrip?.id ?? ''}
                    onChange={(e) => setEvalTripId(e.target.value)}
                    className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#EBEBEB] bg-white text-xs font-medium"
                  >
                    {trips.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  setShowEvaluation(true);
                  document
                    .getElementById('stay-fit-result-anchor')
                    ?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="w-full min-h-[46px] px-5 py-3 rounded-xl bg-[#FF5A5F] hover:bg-[#E84B50] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <Sparkles className="w-4 h-4" />
                <span>Check Stay Fit for our group</span>
              </button>

              {selectedEvalTrip && (
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() =>
                      onToggleCandidateForTrip(selectedEvalTrip.id, property.id, property.name)
                    }
                    className={`w-full min-h-[42px] px-4 py-2 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                      isShortlistedForTrip
                        ? 'bg-[#F7F7F7] text-[#222222] border-[#222222]'
                        : 'bg-white text-[#222222] border-[#EBEBEB] hover:bg-[#F7F7F7]'
                    }`}
                  >
                    <BookmarkPlus className="w-4 h-4" />
                    <span>
                      {isShortlistedForTrip ? 'On our shortlist (remove)' : 'Add to our shortlist'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onSelectForTrip(selectedEvalTrip.id, property.id, property.name)
                    }
                    className={`w-full min-h-[44px] px-4 py-2.5 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                      isSelectedForActiveTrip
                        ? 'bg-[#222222] text-white border-[#222222]'
                        : 'bg-white text-[#222222] border-[#EBEBEB] hover:bg-[#F7F7F7]'
                    }`}
                  >
                    {isSelectedForActiveTrip && <Check className="w-4 h-4" />}
                    <span>
                      {isSelectedForActiveTrip
                        ? 'Our preferred stay'
                        : 'Choose as our preferred stay'}
                    </span>
                  </button>
                </div>
              )}
              <p className="text-[11px] text-[#717171] leading-relaxed">
                Choosing a preferred stay helps your group narrow down options—it isn’t a real booking.
              </p>
            </div>
          ) : (
            <div className="space-y-3 pt-1">
              <p className="text-xs text-[#717171] leading-relaxed">
                Create a Stay Brief to see how well this sample stay works for your group’s budget, space, and non-negotiables.
              </p>
              <button
                type="button"
                onClick={onStartNewTrip}
                className="w-full min-h-[44px] px-5 py-2.5 rounded-xl bg-[#FF5A5F] hover:bg-[#E84B50] text-white text-sm font-semibold"
              >
                Start our Stay Brief
              </button>
            </div>
          )}
        </aside>
      </div>

      {/* Stay Fit Evaluation Output */}
      <div id="stay-fit-result-anchor">
        {showEvaluation && evaluation && selectedEvalTrip && (
          <StayFitPanel evaluation={evaluation} tripName={selectedEvalTrip.name} />
        )}
      </div>
    </div>
  );
};
