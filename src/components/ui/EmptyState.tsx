import React from 'react';
import { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  primaryActionLabel?: string;
  onPrimaryAction?: () => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon,
  title,
  description,
  primaryActionLabel,
  onPrimaryAction,
  secondaryActionLabel,
  onSecondaryAction,
}) => {
  return (
    <div className="bg-[#F7F7F7] border border-[#EBEBEB] rounded-xl p-8 text-center flex flex-col items-center justify-center max-w-xl mx-auto">
      <div className="w-12 h-12 rounded-full bg-white border border-[#EBEBEB] flex items-center justify-center text-[#222222] mb-4">
        <Icon className="w-5 h-5" strokeWidth={1.75} />
      </div>
      <h3 className="text-lg font-semibold text-[#222222] mb-1.5">{title}</h3>
      <p className="text-sm text-[#717171] max-w-md mb-6 leading-relaxed">{description}</p>
      {(primaryActionLabel || secondaryActionLabel) && (
        <div className="flex flex-wrap items-center justify-center gap-3">
          {primaryActionLabel && onPrimaryAction && (
            <button
              type="button"
              onClick={onPrimaryAction}
              className="min-h-[44px] px-5 py-2.5 rounded-lg bg-[#FF5A5F] hover:bg-[#E84B50] text-white text-sm font-semibold transition-colors whitespace-nowrap"
            >
              {primaryActionLabel}
            </button>
          )}
          {secondaryActionLabel && onSecondaryAction && (
            <button
              type="button"
              onClick={onSecondaryAction}
              className="min-h-[44px] px-5 py-2.5 rounded-lg bg-white border border-[#EBEBEB] hover:bg-[#F7F7F7] text-[#222222] text-sm font-medium transition-colors whitespace-nowrap"
            >
              {secondaryActionLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
};
