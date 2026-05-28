import { useRef, useState, useEffect, useMemo } from 'react';
import type { Candle } from '@/types/fyers';

interface IndicatorChartProps {
  type: 'rsi' | 'macd';
  data?: number[];
  macdData?: { macd: number[]; signal: number[]; histogram: number[] };
  candles: Candle[];
  visibleRange: { start: number; end: number } | null;
}

const PADDING_LEFT = 5;
const PADDING_RIGHT = 65;
const PADDING_TOP = 8;
const PADDING_BOTTOM = 4;

export function IndicatorChart({ type, data, macdData, candles, visibleRange }: IndicatorChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(800);
  const [height, setHeight] = useState(80);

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
  const visibleCount = range.end - range.start + 1;
  const chartWidth = width - PADDING_LEFT - PADDING_RIGHT;
  const chartHeight = height - PADDING_TOP - PADDING_BOTTOM;
  const candleWidth = chartWidth / visibleCount;

  const indexToX = (i: number) => PADDING_LEFT + i * candleWidth + candleWidth / 2;

  if (type === 'rsi' && data) {
    return (
      <div ref={containerRef} className="w-full h-full">
        <RSISubChart
          data={data}
          range={range}
          width={width}
          height={height}
          chartWidth={chartWidth}
          chartHeight={chartHeight}
          indexToX={indexToX}
          visibleCount={visibleCount}
        />
      </div>
    );
  }

  if (type === 'macd' && macdData) {
    return (
      <div ref={containerRef} className="w-full h-full">
        <MACDSubChart
          data={macdData}
          range={range}
          width={width}
          height={height}
          chartWidth={chartWidth}
          chartHeight={chartHeight}
          indexToX={indexToX}
          visibleCount={visibleCount}
          candleWidth={candleWidth}
        />
      </div>
    );
  }

  return <div ref={containerRef} className="w-full h-full" />;
}

// ── RSI Sub-Chart ─────────────────────────────────────────────

function RSISubChart({
  data,
  range,
  width,
  height,
  chartHeight,
  indexToX,
  visibleCount,
}: {
  data: number[];
  range: { start: number; end: number };
  width: number;
  height: number;
  chartWidth: number;
  chartHeight: number;
  indexToX: (i: number) => number;
  visibleCount: number;
}) {
  const valToY = (val: number) => PADDING_TOP + ((100 - val) / 100) * chartHeight;

  const points = useMemo(() => {
    const pts: string[] = [];
    for (let i = 0; i < visibleCount; i++) {
      const val = data[range.start + i];
      if (isNaN(val)) continue;
      pts.push(`${indexToX(i)},${valToY(val)}`);
    }
    return pts.join(' ');
  }, [data, range.start, visibleCount, indexToX]);

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="block">
      {/* Label */}
      <text x={PADDING_LEFT + 4} y={PADDING_TOP + 8} fontSize="8" fill="#484f58">
        RSI (14)
      </text>

      {/* Overbought line (70) */}
      <line
        x1={PADDING_LEFT} y1={valToY(70)}
        x2={width - PADDING_RIGHT} y2={valToY(70)}
        stroke="rgba(239,68,68,0.3)" strokeWidth="0.5" strokeDasharray="3,3"
      />
      <text x={width - PADDING_RIGHT + 4} y={valToY(70) + 3} fontSize="8" fill="#ef4444" opacity="0.6">
        70
      </text>

      {/* Oversold line (30) */}
      <line
        x1={PADDING_LEFT} y1={valToY(30)}
        x2={width - PADDING_RIGHT} y2={valToY(30)}
        stroke="rgba(34,197,94,0.3)" strokeWidth="0.5" strokeDasharray="3,3"
      />
      <text x={width - PADDING_RIGHT + 4} y={valToY(30) + 3} fontSize="8" fill="#22c55e" opacity="0.6">
        30
      </text>

      {/* Mid line (50) */}
      <line
        x1={PADDING_LEFT} y1={valToY(50)}
        x2={width - PADDING_RIGHT} y2={valToY(50)}
        stroke="rgba(255,255,255,0.04)" strokeWidth="0.5"
      />

      {/* RSI line */}
      <polyline
        points={points}
        fill="none"
        stroke="#ec4899"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// ── MACD Sub-Chart ────────────────────────────────────────────

function MACDSubChart({
  data,
  range,
  width,
  height,
  chartHeight,
  indexToX,
  visibleCount,
  candleWidth,
}: {
  data: { macd: number[]; signal: number[]; histogram: number[] };
  range: { start: number; end: number };
  width: number;
  height: number;
  chartWidth: number;
  chartHeight: number;
  indexToX: (i: number) => number;
  visibleCount: number;
  candleWidth: number;
}) {
  // Find range of MACD values
  const { minVal, maxVal } = useMemo(() => {
    let min = Infinity;
    let max = -Infinity;
    for (let i = 0; i < visibleCount; i++) {
      const idx = range.start + i;
      const vals = [data.macd[idx], data.signal[idx], data.histogram[idx]];
      vals.forEach(v => {
        if (!isNaN(v)) {
          min = Math.min(min, v);
          max = Math.max(max, v);
        }
      });
    }
    const padding = (max - min) * 0.1;
    return { minVal: min - padding, maxVal: max + padding };
  }, [data, range.start, visibleCount]);

  const valRange = maxVal - minVal || 1;
  const valToY = (val: number) => PADDING_TOP + ((maxVal - val) / valRange) * chartHeight;
  const zeroY = valToY(0);
  const barWidth = Math.max(1, candleWidth * 0.6);

  const macdPoints = useMemo(() => {
    const pts: string[] = [];
    for (let i = 0; i < visibleCount; i++) {
      const val = data.macd[range.start + i];
      if (isNaN(val)) continue;
      pts.push(`${indexToX(i)},${valToY(val)}`);
    }
    return pts.join(' ');
  }, [data.macd, range.start, visibleCount, indexToX]);

  const signalPoints = useMemo(() => {
    const pts: string[] = [];
    for (let i = 0; i < visibleCount; i++) {
      const val = data.signal[range.start + i];
      if (isNaN(val)) continue;
      pts.push(`${indexToX(i)},${valToY(val)}`);
    }
    return pts.join(' ');
  }, [data.signal, range.start, visibleCount, indexToX]);

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="block">
      {/* Label */}
      <text x={PADDING_LEFT + 4} y={PADDING_TOP + 8} fontSize="8" fill="#484f58">
        MACD (12,26,9)
      </text>

      {/* Zero line */}
      <line
        x1={PADDING_LEFT} y1={zeroY}
        x2={width - PADDING_RIGHT} y2={zeroY}
        stroke="rgba(255,255,255,0.06)" strokeWidth="0.5"
      />

      {/* Histogram bars */}
      {Array.from({ length: visibleCount }).map((_, i) => {
        const val = data.histogram[range.start + i];
        if (isNaN(val)) return null;
        const x = indexToX(i) - barWidth / 2;
        const isPositive = val >= 0;
        const barHeight = Math.abs(valToY(0) - valToY(val));
        const y = isPositive ? valToY(val) : zeroY;

        return (
          <rect
            key={`hist-${i}`}
            x={x}
            y={y}
            width={barWidth}
            height={Math.max(0.5, barHeight)}
            fill={isPositive ? 'rgba(34,197,94,0.4)' : 'rgba(239,68,68,0.4)'}
            rx="0.5"
          />
        );
      })}

      {/* MACD line */}
      <polyline points={macdPoints} fill="none" stroke="#3b82f6" strokeWidth="1" />

      {/* Signal line */}
      <polyline points={signalPoints} fill="none" stroke="#f59e0b" strokeWidth="1" />
    </svg>
  );
}
