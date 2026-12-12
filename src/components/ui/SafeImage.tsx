import React, { useEffect, useRef, useState } from 'react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  aspectClassName?: string;
  fallbackLabel?: string;
  eager?: boolean;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  className = 'w-full h-full object-cover',
  aspectClassName = '',
  fallbackLabel,
  eager = true,
}) => {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setFailed(false);
    const el = imgRef.current;
    if (el && el.complete) {
      if (el.naturalWidth > 0) {
        setLoaded(true);
      } else {
        setFailed(true);
      }
    } else {
      setLoaded(false);
    }
  }, [src]);

  if (failed || !src) {
    return (
      <div
        className={`relative flex flex-col items-center justify-center w-full h-full overflow-hidden bg-gradient-to-br from-[#FBF6F4] via-[#F7F7F7] to-[#EFE8E4] border border-[#EBEBEB] text-[#717171] p-4 ${aspectClassName}`}
        role="img"
        aria-label={alt}
      >
        <svg
          viewBox="0 0 120 72"
          className="w-20 h-12 text-[#D8CCC5] mb-2 shrink-0"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M14 54V32L48 14L82 32V54"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M72 54V38L92 28L108 38V54"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <rect x="38" y="37" width="20" height="17" rx="2" stroke="currentColor" strokeWidth="2" />
          <path d="M8 54H112" stroke="#FF5A5F" strokeOpacity="0.45" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
        <span className="text-[11px] font-medium uppercase tracking-wider text-[#717171]">
          Sample stay preview
        </span>
        {fallbackLabel && (
          <span className="text-xs font-medium text-center text-[#222222] line-clamp-1 mt-0.5 max-w-full">
            {fallbackLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <div className={`relative w-full h-full overflow-hidden bg-[#F3EFEC] ${aspectClassName}`}>
      {!loaded && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-[#FAF6F4] via-[#F3EFEC] to-[#EBE6E2]"
        />
      )}
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        fetchPriority={eager ? 'high' : 'auto'}
        referrerPolicy="no-referrer"
        onLoad={() => {
          setFailed(false);
          setLoaded(true);
        }}
        onError={() => setFailed(true)}
        className={`${className} transition-opacity duration-150 ${loaded ? 'opacity-100' : 'opacity-0'}`}
      />
    </div>
  );
};
