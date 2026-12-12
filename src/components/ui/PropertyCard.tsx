import React from 'react';
import { Heart, Scale, Star } from 'lucide-react';
import { CurrencyCode, DemoProperty, StayFitEvaluation } from '../../types';
import { convertFromUsd, formatMoney, formatUsdInCurrency } from '../../utils/currency';
import { SafeImage } from './SafeImage';

interface PropertyCardProps {
  property: DemoProperty;
  currency: CurrencyCode;
  isSaved: boolean;
  isCompared: boolean;
  stayFit?: StayFitEvaluation | null;
  nights?: number | null;
  onToggleSave: () => void;
  onToggleCompare: () => void;
  onViewDetails: () => void;
}

export const PropertyCard: React.FC<PropertyCardProps> = ({
  property,
  currency,
  isSaved,
  isCompared,
  stayFit,
  nights,
  onToggleSave,
  onToggleCompare,
  onViewDetails,
}) => {
  const nightlyConverted = convertFromUsd(property.illustrativeNightlyUsd, currency);
  const nightlyFormatted = formatUsdInCurrency(property.illustrativeNightlyUsd, currency);
  const totalFormatted =
    nights && nights > 0 ? formatMoney(nightlyConverted * nights, currency) : null;
  const topAmenities = property.confirmedAmenities.slice(0, 2);

  return (
    <article className="group flex flex-col bg-white border border-[#EBEBEB] rounded-xl overflow-hidden transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative aspect-[4/3] w-full bg-[#F7F7F7] overflow-hidden">
        <button
          type="button"
          onClick={onViewDetails}
          className="absolute inset-0 block w-full h-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5A5F]"
          aria-label={`View details for ${property.name}`}
        >
          <SafeImage
            src={property.images[0]}
            alt={`${property.name} in ${property.city}, ${property.country}`}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
            fallbackLabel={property.name}
          />
        </button>

        <button
          type="button"
          onClick={onToggleSave}
          aria-label={isSaved ? `Remove ${property.name} from saved stays` : `Save ${property.name}`}
          className="absolute top-3 right-3 z-10 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full bg-white/95 text-[#222222] shadow-sm hover:scale-105 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5A5F]"
        >
          <Heart
            className={`w-4 h-4 ${isSaved ? 'fill-[#FF5A5F] text-[#FF5A5F]' : 'text-[#222222]'}`}
          />
        </button>
      </div>

      <div className="flex flex-col flex-1 p-4 gap-2.5">
        {/* Zero-pill quiet unboxed metadata kicker */}
        <div className="flex items-center justify-between gap-2 text-xs text-[#717171]">
          <span className="truncate">
            Sample stay · {property.propertyTypeLabel}
          </span>
          {property.sampleRating !== null && (
            <span
              className="inline-flex items-center gap-1 text-[#222222] font-medium tabular-nums shrink-0"
              title="Illustrative sample rating — not live Airbnb data"
            >
              <Star className="w-3.5 h-3.5 fill-[#222222] text-[#222222]" />
              {property.sampleRating.toFixed(1)} <span className="text-[#717171] font-normal">(sample)</span>
            </span>
          )}
        </div>

        <div>
          <button
            type="button"
            onClick={onViewDetails}
            className="text-left font-semibold text-base text-[#222222] hover:text-[#E84B50] transition-colors line-clamp-1 focus-visible:outline-none focus-visible:underline"
          >
            {property.name}
          </button>
          <p className="text-sm text-[#717171] line-clamp-1">
            {property.neighbourhood}, {property.city}, {property.country}
          </p>
        </div>

        <p className="text-xs text-[#717171] tabular-nums">
          {property.bedrooms} {property.bedrooms === 1 ? 'bedroom' : 'bedrooms'} ·{' '}
          {property.bathrooms} {property.bathrooms === 1 ? 'bath' : 'baths'} · Up to{' '}
          {property.guestCapacity} guests
        </p>

        {topAmenities.length > 0 && (
          <p className="text-xs text-[#717171] line-clamp-1">
            {topAmenities.join(' · ')}
          </p>
        )}

        {stayFit && (
          <div className="pt-2 border-t border-[#EBEBEB] flex items-center justify-between gap-2 text-xs">
            <span className="text-[#717171] shrink-0">Stay Fit</span>
            <span className="font-semibold text-[#222222] tabular-nums text-right truncate">
              {stayFit.isReliable && stayFit.overallScore !== null
                ? `${stayFit.overallScore}/100 · ${stayFit.confidenceLabel}`
                : stayFit.confidenceLabel}
            </span>
          </div>
        )}

        <div className="mt-auto pt-3 border-t border-[#EBEBEB] flex items-center justify-between gap-2">
          <div>
            <div>
              <span className="text-base font-semibold text-[#222222] tabular-nums">
                {nightlyFormatted}
              </span>
              <span className="text-xs text-[#717171]"> / night (sample)</span>
            </div>
            {totalFormatted && nights && (
              <p className="text-[11px] text-[#717171] tabular-nums">
                {totalFormatted} est. for {nights} {nights === 1 ? 'night' : 'nights'} (sample)
              </p>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onToggleCompare}
              aria-pressed={isCompared}
              className={`min-h-[38px] px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
                isCompared
                  ? 'bg-[#222222] text-white border-[#222222]'
                  : 'bg-white text-[#222222] border-[#EBEBEB] hover:bg-[#F7F7F7]'
              }`}
            >
              <Scale className="w-3.5 h-3.5" />
              {isCompared ? 'Comparing' : 'Compare'}
            </button>
            <button
              type="button"
              onClick={onViewDetails}
              className="min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#FF5A5F] text-white hover:bg-[#E84B50] transition-colors whitespace-nowrap"
            >
              See fit
            </button>
          </div>
        </div>
      </div>
    </article>
  );
};
