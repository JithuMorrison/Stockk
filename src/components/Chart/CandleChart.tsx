import { useRef, useState, useCallback, useEffect, useMemo } from 'react';
import { Crosshair } from './Crosshair';
import { formatPrice } from './chartMath';
import type { Candle, ChartType, IndicatorData, IndicatorType } from '@/types/fyers';

interface CandleChartProps {
  candles: Candle[];
  chartType: ChartType;
  indicators: IndicatorData;
  activeIndicators: Set<IndicatorType>;
  visibleRange: { start: number; end: number } | null;
  onVisibleRangeChange: (range: { start: number; end: number }) => void;
}

const PADDING_TOP = 20;
const PADDING_BOTTOM = 30;
const PADDING_RIGHT = 65;
const PADDING_LEFT = 5;
const MIN_CANDLES = 10;
const MAX_CANDLES = 500;
const CANDLE_GAP_RATIO = 0.3;

const UP_COLOR = '#22c55e';
const DOWN_COLOR = '#ef4444';
const GRID_COLOR = 'rgba(255,255,255,0.04)';
const AXIS_COLOR = 'rgba(255,255,255,0.06)';

export function CandleChart({
  candles,
  chartType,
  indicators,
  activeIndicators,
  visibleRange,
  onVisibleRangeChange,
}: CandleChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 800, height: 400 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStartX, setDragStartX] = useState(0);
  const [dragStartRange, setDragStartRange] = useState<{ start: number; end: number } | null>(null);
  const [mousePos, setMousePos] = useState<{ x: number; y: number } | null>(null);
  const [hoveredCandle, setHoveredCandle] = useState<Candle | null>(null);

  // Observe container size
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new ResizeObserver((entries) => {
      const { width, height } = entries[0].contentRect;
      setDimensions({ width: Math.floor(width), height: Math.floor(height) });
    });

    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  // Initialize visible range
  useEffect(() => {
    if (!visibleRange && candles.length > 0) {
      const defaultVisible = Math.min(80, candles.length);
      onVisibleRangeChange({
        start: candles.length - defaultVisible,
        end: candles.length - 1,
      });
    }
  }, [candles.length, visibleRange, onVisibleRangeChange]);

  const range = visibleRange || { start: Math.max(0, candles.length - 80), end: candles.length - 1 };
  const visibleCandles = candles.slice(range.start, range.end + 1);

  // Chart dimensions
  const chartWidth = dimensions.width - PADDING_LEFT - PADDING_RIGHT;
  const chartHeight = dimensions.height - PADDING_TOP - PADDING_BOTTOM;

  // Price range with 5% padding
  const priceData = useMemo(() => {
    if (visibleCandles.length === 0) return { min: 0, max: 100, range: 100 };
    let min = Infinity;
    let max = -Infinity;

    visibleCandles.forEach((c) => {
      min = Math.min(min, c.low);
      max = Math.max(max, c.high);
    });

    // Include Bollinger Bands in range if active
    if (activeIndicators.has('bb') && indicators.bb) {
      for (let i = range.start; i <= range.end; i++) {
        const upper = indicators.bb.upper[i];
        const lower = indicators.bb.lower[i];
        if (!isNaN(upper)) max = Math.max(max, upper);
        if (!isNaN(lower)) min = Math.min(min, lower);
      }
    }

    const padding = (max - min) * 0.05;
    min -= padding;
    max += padding;
    return { min, max, range: max - min };
  }, [visibleCandles, indicators.bb, activeIndicators, range.start, range.end]);

  // Candle geometry
  const candleWidth = chartWidth / visibleCandles.length;
  const bodyWidth = Math.max(1, candleWidth * (1 - CANDLE_GAP_RATIO));
  const wickWidth = Math.max(0.5, bodyWidth * 0.12);

  // Price to Y coordinate
  const priceToY = useCallback(
    (price: number): number => {
      if (priceData.range === 0) return PADDING_TOP + chartHeight / 2;
      return PADDING_TOP + ((priceData.max - price) / priceData.range) * chartHeight;
    },
    [priceData, chartHeight]
  );

  // Index to X coordinate (center of candle)
  const indexToX = useCallback(
    (i: number): number => {
      return PADDING_LEFT + i * candleWidth + candleWidth / 2;
    },
    [candleWidth]
  );

  // Mouse to candle index
  const mouseToIndex = useCallback(
    (clientX: number): number => {
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return 0;
      const x = clientX - rect.left - PADDING_LEFT;
      return Math.max(0, Math.min(Math.floor(x / candleWidth), visibleCandles.length - 1));
    },
    [candleWidth, visibleCandles.length]
  );

  // ── Block mouse wheel zoom — prevent scroll/trackpad from zooming the chart ──
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', onWheel);
    };
  }, []);

  // ── Arrow Up/Down keyboard zoom ──
  useEffect(() => {
    if (candles.length === 0) return;

    const handleZoomKey = (e: KeyboardEvent) => {
      const activeEl = document.activeElement;
      if (
        activeEl &&
        (activeEl.tagName === 'INPUT' ||
         activeEl.tagName === 'TEXTAREA' ||
         activeEl.tagName === 'SELECT' ||
         activeEl.getAttribute('contenteditable') === 'true')
      ) {
        return;
      }

      if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
      e.preventDefault();

      // ArrowUp = zoom in (fewer candles), ArrowDown = zoom out (more candles)
      const delta = e.key === 'ArrowUp' ? -5 : 5;
      const currentCount = range.end - range.start + 1;
      let newCount = Math.max(MIN_CANDLES, Math.min(MAX_CANDLES, currentCount + delta));
      newCount = Math.min(newCount, candles.length);
      if (newCount <= 0 || newCount === currentCount) return;

      // Center the zoom around the middle of the current visible range
      const mid = (range.start + range.end) / 2;
      let newStart = Math.round(mid - newCount / 2);
      let newEnd = newStart + newCount - 1;

      if (newStart < 0) {
        newStart = 0;
        newEnd = newCount - 1;
      }
      if (newEnd >= candles.length) {
        newEnd = candles.length - 1;
        newStart = Math.max(0, newEnd - newCount + 1);
      }

      onVisibleRangeChange({ start: newStart, end: newEnd });
    };

    window.addEventListener('keydown', handleZoomKey);
    return () => {
      window.removeEventListener('keydown', handleZoomKey);
    };
  }, [range, candles.length, onVisibleRangeChange]);

  // ── Pan (click-drag) ──
  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (e.button !== 0) return;
      setIsDragging(true);
      setDragStartX(e.clientX);
      setDragStartRange({ ...range });
    },
    [range]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      // Update crosshair position
      const rect = containerRef.current?.getBoundingClientRect();
      if (rect) {
        setMousePos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
        const idx = mouseToIndex(e.clientX);
        if (visibleCandles[idx]) {
          setHoveredCandle(visibleCandles[idx]);
        }
      }

      // Handle panning
      if (!isDragging || !dragStartRange) return;
      const dx = e.clientX - dragStartX;
      const candleShift = Math.round(-dx / candleWidth);
      const count = dragStartRange.end - dragStartRange.start;

      let newStart = dragStartRange.start + candleShift;
      let newEnd = dragStartRange.end + candleShift;

      if (newStart < 0) {
        newStart = 0;
        newEnd = count;
      }
      if (newEnd >= candles.length) {
        newEnd = candles.length - 1;
        newStart = newEnd - count;
      }

      onVisibleRangeChange({ start: Math.max(0, newStart), end: newEnd });
    },
    [isDragging, dragStartX, dragStartRange, candleWidth, candles.length, mouseToIndex, visibleCandles, onVisibleRangeChange]
  );

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  const handleMouseLeave = useCallback(() => {
    setMousePos(null);
    setHoveredCandle(null);
    setIsDragging(false);
  }, []);

  // ── Y-axis grid lines and labels ──
  const yAxisLines = useMemo(() => {
    const count = 5;
    const lines: { y: number; price: number }[] = [];
    for (let i = 0; i <= count; i++) {
      const price = priceData.min + (priceData.range * i) / count;
      lines.push({ y: priceToY(price), price });
    }
    return lines;
  }, [priceData, priceToY]);

  // ── X-axis time labels ──
  const xAxisLabels = useMemo(() => {
    if (visibleCandles.length === 0) return [];
    const labelCount = Math.min(8, Math.floor(chartWidth / 80));
    const step = Math.max(1, Math.floor(visibleCandles.length / labelCount));
    const labels: { x: number; label: string }[] = [];

    for (let i = 0; i < visibleCandles.length; i += step) {
      const candle = visibleCandles[i];
      const date = new Date(candle.timestamp * 1000);
      const label = date.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
      });
      labels.push({ x: indexToX(i), label });
    }
    return labels;
  }, [visibleCandles, chartWidth, indexToX]);

  // ── Render indicator overlay lines ──
  const renderIndicatorLine = (
    data: number[] | undefined,
    color: string,
    isDashed: boolean = false
  ) => {
    if (!data) return null;
    const points: string[] = [];
    for (let i = 0; i < visibleCandles.length; i++) {
      const dataIdx = range.start + i;
      const val = data[dataIdx];
      if (isNaN(val)) continue;
      points.push(`${indexToX(i)},${priceToY(val)}`);
    }
    if (points.length < 2) return null;
    return (
      <polyline
        points={points.join(' ')}
        fill="none"
        stroke={color}
        strokeWidth="1.2"
        strokeDasharray={isDashed ? '4,3' : undefined}
        opacity="0.8"
      />
    );
  };

  // ── Render Bollinger Bands (shaded area) ──
  const renderBB = () => {
    if (!indicators.bb || !activeIndicators.has('bb')) return null;
    const { upper, lower } = indicators.bb;
    const upperPoints: string[] = [];
    const lowerPoints: string[] = [];

    for (let i = 0; i < visibleCandles.length; i++) {
      const dataIdx = range.start + i;
      const u = upper[dataIdx];
      const l = lower[dataIdx];
      if (isNaN(u) || isNaN(l)) continue;
      const x = indexToX(i);
      upperPoints.push(`${x},${priceToY(u)}`);
      lowerPoints.push(`${x},${priceToY(l)}`);
    }

    if (upperPoints.length < 2) return null;

    const pathD = `M${upperPoints.join(' L')} L${lowerPoints.reverse().join(' L')}Z`;

    return (
      <>
        <path d={pathD} fill="#6366f1" opacity="0.06" />
        <polyline points={upperPoints.join(' ')} fill="none" stroke="#6366f1" strokeWidth="0.8" opacity="0.4" />
        <polyline points={lowerPoints.reverse().join(' ')} fill="none" stroke="#6366f1" strokeWidth="0.8" opacity="0.4" />
      </>
    );
  };

  return (
    <div
      ref={containerRef}
      className="w-full h-full relative select-none"
      style={{ cursor: isDragging ? 'grabbing' : 'crosshair' }}
    >
      <svg
        width={dimensions.width}
        height={dimensions.height}
        viewBox={`0 0 ${dimensions.width} ${dimensions.height}`}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseLeave}
        className="block"
      >
        {/* Grid lines */}
        {yAxisLines.map(({ y }, i) => (
          <line
            key={`grid-${i}`}
            x1={PADDING_LEFT}
            y1={y}
            x2={dimensions.width - PADDING_RIGHT}
            y2={y}
            stroke={GRID_COLOR}
            strokeWidth="1"
          />
        ))}

        {/* Y-axis labels (price) */}
        {yAxisLines.map(({ y, price }, i) => (
          <text
            key={`ylabel-${i}`}
            x={dimensions.width - PADDING_RIGHT + 8}
            y={y + 3}
            fontSize="10"
            fill="#8b949e"
            fontFamily="JetBrains Mono, monospace"
          >
            {formatPrice(price)}
          </text>
        ))}

        {/* X-axis labels */}
        {xAxisLabels.map(({ x, label }, i) => (
          <text
            key={`xlabel-${i}`}
            x={x}
            y={dimensions.height - 8}
            fontSize="9"
            fill="#484f58"
            textAnchor="middle"
            fontFamily="Inter, sans-serif"
          >
            {label}
          </text>
        ))}

        {/* X-axis line */}
        <line
          x1={PADDING_LEFT}
          y1={dimensions.height - PADDING_BOTTOM}
          x2={dimensions.width - PADDING_RIGHT}
          y2={dimensions.height - PADDING_BOTTOM}
          stroke={AXIS_COLOR}
          strokeWidth="1"
        />

        {/* Y-axis line */}
        <line
          x1={dimensions.width - PADDING_RIGHT}
          y1={PADDING_TOP}
          x2={dimensions.width - PADDING_RIGHT}
          y2={dimensions.height - PADDING_BOTTOM}
          stroke={AXIS_COLOR}
          strokeWidth="1"
        />

        {/* Bollinger Bands (behind candles) */}
        {renderBB()}

        {/* Candles or Line chart */}
        {chartType === 'line' ? (
          // Line chart mode
          <polyline
            points={visibleCandles
              .map((c, i) => `${indexToX(i)},${priceToY(c.close)}`)
              .join(' ')}
            fill="none"
            stroke="#3b82f6"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        ) : (
          // Candlestick mode
          visibleCandles.map((candle, i) => {
            const isUpCandle = candle.close >= candle.open;
            const color = isUpCandle ? UP_COLOR : DOWN_COLOR;
            const x = indexToX(i);
            const bodyTop = priceToY(Math.max(candle.open, candle.close));
            const bodyBottom = priceToY(Math.min(candle.open, candle.close));
            const bodyHeight = Math.max(1, bodyBottom - bodyTop);
            const wickTop = priceToY(candle.high);
            const wickBottom = priceToY(candle.low);

            return (
              <g key={`candle-${i}`}>
                {/* Wick */}
                <line
                  x1={x}
                  y1={wickTop}
                  x2={x}
                  y2={wickBottom}
                  stroke={color}
                  strokeWidth={wickWidth}
                />
                {/* Body */}
                <rect
                  x={x - bodyWidth / 2}
                  y={bodyTop}
                  width={bodyWidth}
                  height={bodyHeight}
                  fill={color}
                  rx="0.5"
                />
              </g>
            );
          })
        )}

        {/* Indicator overlay lines */}
        {activeIndicators.has('ema9') && renderIndicatorLine(indicators.ema9, '#3b82f6')}
        {activeIndicators.has('ema21') && renderIndicatorLine(indicators.ema21, '#f59e0b')}
        {activeIndicators.has('vwap') && renderIndicatorLine(indicators.vwap, '#a855f7', true)}

        {/* Crosshair */}
        {mousePos && hoveredCandle && (
          <Crosshair
            x={mousePos.x}
            y={mousePos.y}
            width={dimensions.width}
            height={dimensions.height}
            paddingRight={PADDING_RIGHT}
            paddingTop={PADDING_TOP}
            paddingBottom={PADDING_BOTTOM}
            candle={hoveredCandle}
            priceAtY={priceData.max - ((mousePos.y - PADDING_TOP) / chartHeight) * priceData.range}
          />
        )}
      </svg>
    </div>
  );
}
