import { memo } from 'react';
import { formatPrice } from './chartMath';
import type { Candle } from '@/types/fyers';

interface CrosshairProps {
  x: number;
  y: number;
  width: number;
  height: number;
  paddingRight: number;
  paddingTop: number;
  paddingBottom: number;
  candle: Candle;
  priceAtY: number;
}

export const Crosshair = memo(function Crosshair({
  x,
  y,
  width,
  height,
  paddingRight,
  paddingTop,
  paddingBottom,
  candle,
  priceAtY,
}: CrosshairProps) {
  const chartRight = width - paddingRight;
  const chartBottom = height - paddingBottom;

  // Don't render if outside chart area
  if (x < 5 || x > chartRight || y < paddingTop || y > chartBottom) return null;

  const isUp = candle.close >= candle.open;
  const date = new Date(candle.timestamp * 1000);
  const dateStr = date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });

  // Tooltip position
  const tooltipWidth = 160;
  const tooltipHeight = 130;
  const tooltipX = x + 15 + tooltipWidth > chartRight ? x - tooltipWidth - 15 : x + 15;
  const tooltipY = Math.max(paddingTop, Math.min(y - tooltipHeight / 2, chartBottom - tooltipHeight));

  return (
    <g>
      {/* Vertical line */}
      <line
        x1={x}
        y1={paddingTop}
        x2={x}
        y2={chartBottom}
        stroke="rgba(255,255,255,0.2)"
        strokeWidth="0.5"
        strokeDasharray="3,3"
      />

      {/* Horizontal line */}
      <line
        x1={5}
        y1={y}
        x2={chartRight}
        y2={y}
        stroke="rgba(255,255,255,0.2)"
        strokeWidth="0.5"
        strokeDasharray="3,3"
      />

      {/* Price label on Y-axis */}
      <rect
        x={chartRight + 2}
        y={y - 9}
        width={60}
        height={18}
        rx="3"
        fill="#3b82f6"
      />
      <text
        x={chartRight + 32}
        y={y + 3}
        fontSize="9"
        fill="white"
        textAnchor="middle"
        fontFamily="JetBrains Mono, monospace"
      >
        {formatPrice(priceAtY)}
      </text>

      {/* Tooltip */}
      <foreignObject x={tooltipX} y={tooltipY} width={tooltipWidth} height={tooltipHeight}>
        <div className="bg-terminal-panel border border-terminal-border rounded-lg p-2 shadow-xl text-2xs">
          <div className="text-txt-tertiary mb-1">{dateStr}</div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-0.5">
            <span className="text-txt-secondary">Open</span>
            <span className="text-txt-primary font-mono tabular-nums text-right">{formatPrice(candle.open)}</span>
            <span className="text-txt-secondary">High</span>
            <span className="text-up font-mono tabular-nums text-right">{formatPrice(candle.high)}</span>
            <span className="text-txt-secondary">Low</span>
            <span className="text-down font-mono tabular-nums text-right">{formatPrice(candle.low)}</span>
            <span className="text-txt-secondary">Close</span>
            <span className={`font-mono tabular-nums text-right ${isUp ? 'text-up' : 'text-down'}`}>
              {formatPrice(candle.close)}
            </span>
            <span className="text-txt-secondary">Volume</span>
            <span className="text-txt-primary font-mono tabular-nums text-right">
              {candle.volume.toLocaleString('en-IN')}
            </span>
          </div>
        </div>
      </foreignObject>
    </g>
  );
});
