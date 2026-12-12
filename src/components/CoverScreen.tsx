import React from 'react';
import { ArrowRight } from 'lucide-react';
import { HERO_COVER_IMAGE } from '../data/properties';
import { SafeImage } from './ui/SafeImage';

interface CoverScreenProps {
  onStartTrip: () => void;
  onExploreExperience: () => void;
}

export const CoverScreen: React.FC<CoverScreenProps> = ({
  onStartTrip,
  onExploreExperience,
}) => {
  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#181818] text-white flex flex-col justify-between">
      {/* Full-screen destination backdrop */}
      <div className="absolute inset-0">
        <SafeImage
          src={HERO_COVER_IMAGE}
          alt="Mediterranean coastal villa overlooking ocean cliffs at golden hour"
          className="w-full h-full object-cover object-center"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/35"
          aria-hidden="true"
        />
      </div>

      {/* Top minimal wordmark */}
      <header className="relative z-10 max-w-[1200px] w-full mx-auto px-6 sm:px-8 pt-8 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-sm font-bold tracking-[0.18em] uppercase text-white">
            SAME TRIP
          </span>
        </div>
        <span className="text-[11px] tracking-wider uppercase text-white/80 hidden sm:inline">
          Independent concept · Not affiliated with Airbnb
        </span>
      </header>

      {/* Main editorial centerpiece */}
      <main className="relative z-10 max-w-[1200px] w-full mx-auto px-6 sm:px-8 py-12 my-auto">
        <div className="max-w-2xl space-y-6">
          <p className="text-xs sm:text-sm font-semibold tracking-[0.14em] uppercase text-white/85">
            Everyone’s on the same trip
          </p>

          <h1
            className="text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight text-white leading-[1.08]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Find a place that feels right for everyone.
          </h1>

          <p className="text-base sm:text-lg text-white/90 max-w-xl leading-relaxed">
            Everyone has a different idea of the right stay. Put your group’s budgets, needs, and honest trade-offs in one place—and decide together without the usual stress.
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={onStartTrip}
              className="min-h-[48px] px-7 py-3.5 rounded-xl bg-[#FF5A5F] hover:bg-[#E84B50] text-white text-sm font-semibold tracking-wide transition-all inline-flex items-center gap-2.5 shadow-lg shadow-black/25 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <span>Plan our trip</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onExploreExperience}
              className="min-h-[44px] px-4 py-2.5 text-sm font-medium text-white/95 hover:text-white underline underline-offset-4 decoration-white/50 hover:decoration-white transition-colors"
            >
              Browse sample stays
            </button>
          </div>
        </div>
      </main>

      {/* Footer legal positioning */}
      <footer className="relative z-10 max-w-[1200px] w-full mx-auto px-6 sm:px-8 pb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-white/75">
        <p className="tracking-wide uppercase">
          INDEPENDENT CONCEPT EXPERIENCE · NOT AFFILIATED WITH AIRBNB.
        </p>
        <p className="text-white/65">
          Stay Brief · Group Preferences · Stay Fit
        </p>
      </footer>
    </div>
  );
};
