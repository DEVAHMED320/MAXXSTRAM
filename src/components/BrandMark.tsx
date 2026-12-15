import React from 'react';

interface BrandMarkProps {
  brandName?: string;
  size?: 'sm' | 'md';
}

export const BrandMark: React.FC<BrandMarkProps> = ({
  brandName = 'Maxxstram',
  size = 'md',
}) => {
  const imgHeight = size === 'sm' ? 'h-6 sm:h-7' : 'h-7 sm:h-8';
  const labelStyle =
    size === 'sm'
      ? 'text-[10px] sm:text-[9px] font-bold tracking-[0.18em] sm:tracking-[0.22em] text-zinc-800'
      : 'text-xs sm:text-[10.5px] font-extrabold tracking-[0.16em] sm:tracking-[0.24em] text-zinc-900';

  return (
    <span className="inline-flex flex-row sm:flex-col items-center justify-center gap-2 sm:gap-1 shrink-0 select-none">
      <span className="inline-flex items-center justify-center overflow-hidden rounded-lg sm:rounded-xl bg-[#090214] px-1 py-0.5 ring-1 ring-purple-500/35 shadow-[0_4px_12px_rgba(124,58,237,0.14)]">
        <img
          src="/assets/aistudio/image_29080f28.png"
          alt={brandName}
          className={`${imgHeight} w-auto rounded-[7px] sm:rounded-[9px] object-contain block`}
        />
      </span>
      <span
        className={`font-display uppercase leading-none text-center whitespace-nowrap ${labelStyle}`}
      >
        {brandName}
      </span>
    </span>
  );
};
