import React, { useMemo } from 'react';

interface BinanceQrDisplayProps {
  payId: string;
  customQrUrl?: string;
  size?: number;
}

export const BinanceQrDisplay: React.FC<BinanceQrDisplayProps> = ({
  payId,
  customQrUrl,
  size = 188,
}) => {
  const matrix = useMemo(() => {
    const dim = 21;
    const grid: boolean[][] = Array.from({ length: dim }, () => Array(dim).fill(false));

    const drawFinder = (r0: number, c0: number) => {
      for (let r = 0; r < 7; r += 1) {
        for (let c = 0; c < 7; c += 1) {
          const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
          const isInner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          grid[r0 + r][c0 + c] = isBorder || isInner;
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(0, dim - 7);
    drawFinder(dim - 7, 0);

    // Deterministic data fill seeded by payId
    let seed = 2166136261;
    for (let i = 0; i < payId.length; i += 1) {
      seed ^= payId.charCodeAt(i);
      seed = Math.imul(seed, 16777619);
    }

    for (let r = 0; r < dim; r += 1) {
      for (let c = 0; c < dim; c += 1) {
        const inTopLeft = r < 8 && c < 8;
        const inTopRight = r < 8 && c >= dim - 8;
        const inBottomLeft = r >= dim - 8 && c < 8;
        const inCenterLogo = r >= 8 && r <= 12 && c >= 8 && c <= 12;
        if (inTopLeft || inTopRight || inBottomLeft || inCenterLogo) continue;

        seed ^= (r * 31 + c * 17) | 0;
        seed = Math.imul(seed, 16777619);
        grid[r][c] = (seed >>> 0) % 10 > 4;
      }
    }
    return grid;
  }, [payId]);

  if (customQrUrl) {
    return (
      <div className="inline-flex flex-col items-center rounded-xl border border-zinc-200 bg-[#181A20] p-2 shadow-sm">
        <img
          src={customQrUrl}
          alt={`Binance Pay QR — Maxstram (${payId})`}
          referrerPolicy="no-referrer"
          style={{ width: size }}
          className="h-auto max-h-[290px] rounded-lg object-contain"
        />
      </div>
    );
  }

  const cellSize = 8;
  const dim = 21;
  const svgSize = dim * cellSize;

  return (
    <div className="inline-flex flex-col items-center rounded-xl border border-zinc-200 bg-white p-3.5">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${svgSize} ${svgSize}`}
        role="img"
        aria-label={`رمز Binance Pay QR للمعرف ${payId}`}
        className="block"
      >
        <rect width={svgSize} height={svgSize} fill="#FFFFFF" />
        {matrix.map((row, r) =>
          row.map((filled, c) =>
            filled ? (
              <rect
                key={`${r}-${c}`}
                x={c * cellSize}
                y={r * cellSize}
                width={cellSize - 0.6}
                height={cellSize - 0.6}
                rx={1.5}
                fill="#111827"
              />
            ) : null,
          ),
        )}
        {/* Center Binance Pay emblem */}
        <rect x={68} y={68} width={32} height={32} rx={6} fill="#F59E0B" />
        <path
          d="M84 74L90 80L84 86L78 80L84 74ZM74 84L77 81L80 84L77 87L74 84ZM88 84L91 81L94 84L91 87L88 84ZM84 88L90 82L92 84L84 92L76 84L78 82L84 88Z"
          fill="#111827"
        />
      </svg>
    </div>
  );
};
