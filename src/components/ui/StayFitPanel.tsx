import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Info,
  Users,
  XCircle,
} from 'lucide-react';
import { StayFitEvaluation } from '../../types';

interface StayFitPanelProps {
  evaluation: StayFitEvaluation;
  tripName: string;
}

export const StayFitPanel: React.FC<StayFitPanelProps> = ({ evaluation, tripName }) => {
  const [showBreakdown, setShowBreakdown] = useState(true);

  return (
    <section
      aria-label="Stay Fit evaluation"
      className="bg-white border border-[#EBEBEB] rounded-xl p-6 space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#EBEBEB]">
        <div>
          <p className="text-xs font-medium text-[#717171]">
            Stay Fit · Checked against {tripName}
          </p>
          <h3 className="text-xl font-semibold text-[#222222] mt-1">
            {evaluation.confidenceLabel}
          </h3>
          <p className="text-xs text-[#717171] mt-1">
            Stay Fit checks this sample stay against your Stay Brief and included travellers’ preferences (never an official Airbnb rating).
          </p>
        </div>

        {evaluation.isReliable && evaluation.overallScore !== null ? (
          <div className="flex items-baseline gap-2 bg-[#F7F7F7] border border-[#EBEBEB] rounded-xl px-5 py-3 shrink-0">
            <span className="text-3xl font-bold text-[#222222] tabular-nums">
              {evaluation.overallScore}
            </span>
            <span className="text-sm text-[#717171] tabular-nums">/ 100</span>
          </div>
        ) : (
          <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-xl px-4 py-3 shrink-0">
            <p className="text-xs font-semibold text-[#222222]">Score withheld</p>
            <p className="text-[11px] text-[#717171] mt-0.5">Too many unverified details</p>
          </div>
        )}
      </div>

      {/* Travellers Included & Why This Score Was Assigned */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-[#F7F7F7] rounded-xl p-4 space-y-1.5">
          <p className="text-xs font-semibold text-[#222222] flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-[#222222]" />
            <span>Whose preferences were checked</span>
          </p>
          <p className="text-sm text-[#222222] leading-relaxed">
            {evaluation.consideredTravellers.join(', ')}
          </p>
          {evaluation.excludedTravellers.length > 0 && (
            <p className="text-xs text-[#717171]">
              Not included yet (still deciding): {evaluation.excludedTravellers.join(', ')}
            </p>
          )}
        </div>

        <div className="bg-[#F7F7F7] rounded-xl p-4 space-y-1.5">
          <p className="text-xs font-semibold text-[#222222]">Why this result was assigned</p>
          <p className="text-sm text-[#222222] leading-relaxed">{evaluation.scoreExplanation}</p>
        </div>
      </div>

      {/* The Quick Take */}
      <div className="bg-[#F7F7F7] rounded-xl p-4">
        <p className="text-xs font-semibold text-[#222222] mb-1">The quick take</p>
        <p className="text-sm text-[#222222] leading-relaxed">{evaluation.recommendation}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* B. What Works */}
        <div className="space-y-2.5">
          <h4 className="text-sm font-semibold text-[#222222] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            Preferences this stay satisfies
          </h4>
          {evaluation.works.length > 0 ? (
            <ul className="space-y-2 text-sm text-[#222222]">
              {evaluation.works.map((item, idx) => (
                <li key={idx} className="leading-relaxed pl-6 relative">
                  <span className="absolute left-2 top-2 w-1.5 h-1.5 rounded-full bg-emerald-700" />
                  {item}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-[#717171]">None of your top priorities are confirmed in this sample.</p>
          )}
        </div>

        {/* C. What Does Not Match */}
        <div className="space-y-2.5">
          <h4 className="text-sm font-semibold text-[#222222] flex items-center gap-2">
            <XCircle className="w-4 h-4 text-[#E84B50] shrink-0" />
            Preferences it does not satisfy
          </h4>
          {evaluation.mismatches.length > 0 ? (
            <ul className="space-y-2 text-sm text-[#222222]">
              {evaluation.mismatches.map((item, idx) => (
                <li key={idx} className="leading-relaxed pl-6 relative">
                  <span className="absolute left-2 top-2 w-1.5 h-1.5 rounded-full bg-[#E84B50]" />
                  {item}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-[#717171]">Nothing here clashes directly with your confirmed priorities.</p>
          )}
        </div>

        {/* D. What Is Unknown */}
        <div className="space-y-2.5">
          <h4 className="text-sm font-semibold text-[#222222] flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-[#717171] shrink-0" />
            Unverified details (0 points awarded)
          </h4>
          {evaluation.unknowns.length > 0 ? (
            <ul className="space-y-2 text-sm text-[#717171]">
              {evaluation.unknowns.map((item, idx) => (
                <li key={idx} className="leading-relaxed pl-6 relative">
                  <span className="absolute left-2 top-2 w-1.5 h-1.5 rounded-full bg-[#717171]" />
                  {item}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-[#717171]">Every priority you picked is covered in this sample.</p>
          )}
        </div>

        {/* E. Trade-Offs */}
        <div className="space-y-2.5">
          <h4 className="text-sm font-semibold text-[#222222] flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
            Trade-offs to weigh together
          </h4>
          {evaluation.tradeOffs.length > 0 ? (
            <ul className="space-y-2 text-sm text-[#222222]">
              {evaluation.tradeOffs.map((item, idx) => (
                <li key={idx} className="leading-relaxed pl-6 relative">
                  <span className="absolute left-2 top-2 w-1.5 h-1.5 rounded-full bg-amber-600" />
                  {item}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-[#717171]">No major trade-offs jump out for this Stay Brief.</p>
          )}
        </div>
      </div>

      {/* Transparent Point Allocation Breakdown */}
      <div className="pt-4 border-t border-[#EBEBEB]">
        <button
          type="button"
          onClick={() => setShowBreakdown((v) => !v)}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#222222] hover:text-[#E84B50] transition-colors min-h-[40px]"
        >
          <Info className="w-4 h-4" />
          <span>{showBreakdown ? 'Hide' : 'Show'} full point-by-point breakdown</span>
          {showBreakdown ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>

        {showBreakdown && (
          <div className="mt-4 overflow-x-auto border border-[#EBEBEB] rounded-xl">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#F7F7F7] border-b border-[#EBEBEB] text-xs text-[#717171]">
                  <th className="py-2.5 px-3 font-medium">Check</th>
                  <th className="py-2.5 px-3 font-medium">Weight</th>
                  <th className="py-2.5 px-3 font-medium">Whose preference</th>
                  <th className="py-2.5 px-3 font-medium">Why it scored this way</th>
                  <th className="py-2.5 px-3 font-medium text-right">Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EBEBEB]">
                {evaluation.breakdown.map((row, i) => (
                  <tr key={i} className="align-top">
                    <td className="py-3 px-3 font-medium text-[#222222] whitespace-nowrap">
                      {row.category}
                    </td>
                    <td className="py-3 px-3 text-xs text-[#717171] whitespace-nowrap">
                      {row.priorityWeightLabel}
                    </td>
                    <td className="py-3 px-3 text-xs text-[#717171]">
                      {row.requestedBy.join(', ')}
                    </td>
                    <td className="py-3 px-3 text-xs text-[#222222] min-w-[220px]">
                      <span className="font-medium capitalize">{row.status}</span> — {row.explanation}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-xs tabular-nums whitespace-nowrap text-[#222222]">
                      {row.earned} / {row.max}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
};
