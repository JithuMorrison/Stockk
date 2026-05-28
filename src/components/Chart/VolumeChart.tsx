import { useRef, useState, useEffect, useMemo } from 'react';
import { formatVolume } from './chartMath';
import type { Candle } from '@/types/fyers';

interface VolumeChartProps {
  candles: Candle[];
  visibleRange: { start: number; end: number } | null;
}

const PADDING_LEFT = 5;
const PADDING_RIGHT = 65;
const PADDING_TOP = 4;
const PADDING_BOTTOM = 4;

export function VolumeChart({ candles, visibleRange }: VolumeChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(800);
  const [height, setHeight] = useState(60);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      const { width: w, height: h } = entries[0].contentRect;
      setWidth(Math.floor(w));
      setHeight(Math.floor(h));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const range = visibleRange || {
    start: Math.max(0, candles.length - 80),
    end: candles.length - 1,
  };
  const visibleCandles = candles.slice(range.start, range.end + 1);

  const chartWidth = width - PADDING_LEFT - PADDING_RIGHT;
  const chartHeight = height - PADDING_TOP - PADDING_BOTTOM;

  const maxVolume = useMemo(
    () => Math.max(...visibleCandles.map((c) => c.volume), 1),
    [visibleCandles]
  );

  const candleWidth = chartWidth / visibleCandles.length;
  const barWidth = Math.max(1, candleWidth * 0.7);

  return (
    <div ref={containerRef} className="w-full h-full">
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="block">
        {/* Volume label */}
        <text x={PADDING_LEFT + 4} y={12} fontSize="8" fill="#484f58" fontFamily="Inter, sans-serif">
          Volume
        </text>

        {/* Max volume label */}
        <text
          x={width - PADDING_RIGHT + 8}
          y={PADDING_TOP + 10}
          fontSize="9"
          fill="#484f58"
          fontFamily="JetBrains Mono, monospace"
        >
          {formatVolume(maxVolume)}
        </text>

        {/* Volume bars */}
        {visibleCandles.map((candle, i) => {
          const isUp = candle.close >= candle.open;
          const x = PADDING_LEFT + i * candleWidth + (candleWidth - barWidth) / 2;
          const barHeight = (candle.volume / maxVolume) * chartHeight;
          const y = PADDING_TOP + chartHeight - barHeight;

          return (
            <rect
              key={`vol-${i}`}
              x={x}
              y={y}
              width={barWidth}
              height={barHeight}
              fill={isUp ? 'rgba(34,197,94,0.35)' : 'rgba(239,68,68,0.35)'}
              rx="0.5"
            />
          );
        })}
      </svg>
    </div>
  );
}
