import { useState, useCallback, useMemo, useEffect } from 'react';
import { CandleChart } from './CandleChart';
import { VolumeChart } from './VolumeChart';
import { IndicatorChart } from './IndicatorChart';
import { useFyersHistory } from '@/hooks/useFyersHistory';
import { useIndicators } from '@/hooks/useIndicators';
import { useSymbolTick, useTickStore } from '@/store/tickStore';
import { getSymbolInfo } from '@/api/fyers';
import {
  formatPrice,
  formatPriceINR,
  formatVolume,
  formatChangePercent,
  extractDisplayName,
  extractExchange,
  toHeikinAshi,
} from './chartMath';
import type { Resolution, ChartType, IndicatorType, Candle } from '@/types/fyers';

interface ChartPanelProps {
  symbol: string;
  resolution: Resolution;
  chartType: ChartType;
  onResolutionChange: (res: Resolution) => void;
  onChartTypeChange: (type: ChartType) => void;
}

const RESOLUTIONS: { key: Resolution; label: string }[] = [
  { key: '1', label: '1m' },
  { key: '5', label: '5m' },
  { key: '15', label: '15m' },
  { key: '60', label: '1h' },
  { key: 'D', label: 'D' },
  { key: 'W', label: 'W' },
];

const CHART_TYPES: { key: ChartType; label: string }[] = [
  { key: 'candle', label: 'Candle' },
  { key: 'heikin-ashi', label: 'H-Ashi' },
  { key: 'line', label: 'Line' },
];

const ALL_INDICATORS: { key: IndicatorType; label: string; color: string }[] = [
  { key: 'ema9', label: 'EMA 9', color: '#3b82f6' },
  { key: 'ema21', label: 'EMA 21', color: '#f59e0b' },
  { key: 'macd', label: 'MACD', color: '#a855f7' },
  { key: 'rsi', label: 'RSI', color: '#ec4899' },
  { key: 'bb', label: 'BB', color: '#6366f1' },
  { key: 'vwap', label: 'VWAP', color: '#a855f7' },
];

export function ChartPanel({
  symbol,
  resolution,
  chartType,
  onResolutionChange,
  onChartTypeChange,
}: ChartPanelProps) {
  const [activeIndicators, setActiveIndicators] = useState<Set<IndicatorType>>(
    new Set(['ema9', 'ema21'])
  );
  const [visibleRange, setVisibleRange] = useState<{ start: number; end: number } | null>(null);
  const setHasNewDataGlobal = useTickStore((s) => s.setHasNewData);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [viewMode, setViewMode] = useState<'chart' | 'table'>('chart');

  // Reset custom dates and clear global "New Data Loaded" status on symbol change
  useEffect(() => {
    setStartDate('');
    setEndDate('');
    setHasNewDataGlobal(false);
  }, [symbol, setHasNewDataGlobal]);

  // Fetch history with custom date ranges
  const { data: rawCandles = [], isLoading, refetch } = useFyersHistory({
    symbol,
    resolution,
    startDate: startDate || undefined,
    endDate: endDate || undefined,
  });

  // Get live tick
  const tick = useSymbolTick(symbol);
  const symbolInfo = getSymbolInfo(symbol);

  // Transform candles based on chart type and inject the live tick locally for real-time motion
  const candles: Candle[] = useMemo(() => {
    let list = rawCandles;
    if (chartType === 'heikin-ashi') {
      list = toHeikinAshi(rawCandles);
    }

    if (list.length > 0 && tick && tick.ltp > 0 && tick.symbol === symbol) {
      const updatedList = [...list];
      const lastIdx = updatedList.length - 1;
      const last = updatedList[lastIdx];
      
      updatedList[lastIdx] = {
        ...last,
        close: tick.ltp,
        high: Math.max(last.high, tick.ltp),
        low: Math.min(last.low, tick.ltp),
        volume: tick.volume > 0 ? tick.volume : last.volume,
      };
      return updatedList;
    }

    return list;
  }, [rawCandles, chartType, tick, symbol]);

  // Calculate indicators
  const indicators = useIndicators(candles, activeIndicators);

  const displayName = extractDisplayName(symbol);
  const exchange = extractExchange(symbol);
  const ltp = tick?.ltp || candles[candles.length - 1]?.close || 0;
  const change = tick?.change || 0;
  const changePercent = tick?.changePercent || 0;
  const isUp = changePercent >= 0;

  // Track if new data is available globally (checks symbol match)
  useEffect(() => {
    if (tick?.timestamp && rawCandles.length > 0 && tick.symbol === symbol) {
      setHasNewDataGlobal(true);
    }
  }, [tick?.timestamp, rawCandles.length, symbol, setHasNewDataGlobal]);

  const handleRefresh = useCallback(() => {
    refetch();
    setHasNewDataGlobal(false);
  }, [refetch, setHasNewDataGlobal]);

  // Listen for global refresh trigger from TopBar
  useEffect(() => {
    const onRefresh = () => handleRefresh();
    window.addEventListener('refresh-chart', onRefresh);
    return () => window.removeEventListener('refresh-chart', onRefresh);
  }, [handleRefresh]);

  const handleKeyboardPan = useCallback((shift: number) => {
    if (candles.length === 0) return;

    const currentRange = visibleRange || {
      start: Math.max(0, candles.length - 80),
      end: candles.length - 1,
    };

    const count = currentRange.end - currentRange.start;
    let newStart = currentRange.start + shift;
    let newEnd = currentRange.end + shift;

    if (newStart < 0) {
      newStart = 0;
      newEnd = count;
    }
    if (newEnd >= candles.length) {
      newEnd = candles.length - 1;
      newStart = newEnd - count;
    }

    setVisibleRange({ start: newStart, end: newEnd });
  }, [visibleRange, candles.length]);

  // Hook up physical keyboard arrow keys for panning the chart left/right
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement;
      if (
        activeEl &&
        (activeEl.tagName === 'INPUT' ||
         activeEl.tagName === 'TEXTAREA' ||
         activeEl.getAttribute('contenteditable') === 'true')
      ) {
        return;
      }

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleKeyboardPan(-5);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleKeyboardPan(5);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [handleKeyboardPan]);

  // OHLC strip data
  const lastCandle = candles[candles.length - 1];
  const ohlcData = {
    open: tick?.open || lastCandle?.open || 0,
    high: tick?.high || lastCandle?.high || 0,
    low: tick?.low || lastCandle?.low || 0,
    prevClose: tick?.prevClose || 0,
    volume: tick?.volume || lastCandle?.volume || 0,
  };

  const toggleIndicator = useCallback((ind: IndicatorType) => {
    setActiveIndicators((prev) => {
      const next = new Set(prev);
      if (next.has(ind)) {
        next.delete(ind);
      } else {
        next.add(ind);
      }
      return next;
    });
  }, []);

  const showRSI = activeIndicators.has('rsi');
  const showMACD = activeIndicators.has('macd');

  return (
    <div className="flex flex-col h-full bg-terminal-bg overflow-hidden">
      {/* Chart header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-terminal-border">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-base font-semibold text-txt-primary">{displayName}</span>
            <span className="text-xs text-txt-tertiary">{exchange} · {symbolInfo?.segment || 'EQ'}</span>
          </div>
          <div className="flex items-center gap-2 mt-0.5">
            <span className="text-xl font-mono font-semibold text-txt-primary tabular-nums">
              {formatPriceINR(ltp)}
            </span>
            <span
              className={`inline-flex items-center gap-1 px-[5px] py-0.5 rounded-[5px] text-xs font-medium max-w-[111px] truncate
                         ${isUp ? 'bg-up-bg text-up' : 'bg-down-bg text-down'}`}
            >
              {isUp ? '▲' : '▼'} {formatPrice(Math.abs(change))} ({formatChangePercent(changePercent)})
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1">
          {/* Custom Date Filters */}
          <div className="flex items-center gap-1.5 border-l border-terminal-border pl-1">
            <span className="text-2xs text-txt-tertiary font-medium uppercase tracking-wider">Date:</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="bg-terminal-card border border-terminal-border text-txt-primary text-xs rounded px-1.5 py-0.5 focus:outline-none focus:border-accent-blue font-mono"
            />
            <span className="text-txt-tertiary text-xs font-mono">—</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="bg-terminal-card border border-terminal-border text-txt-primary text-xs rounded px-1.5 py-0.5 focus:outline-none focus:border-accent-blue font-mono"
            />
            {(startDate || endDate) && (
              <button
                onClick={() => {
                  setStartDate('');
                  setEndDate('');
                }}
                className="text-txt-tertiary hover:text-txt-primary text-xs font-bold px-1 hover:bg-terminal-card rounded transition-colors"
                title="Reset Date Range"
              >
                ×
              </button>
            )}
          </div>

          {/* View mode toggle */}
          <div className="flex items-center gap-1 border-l border-terminal-border pl-1">
            <button
              onClick={() => setViewMode('chart')}
              className={`px-2 py-1 text-2xs rounded-md transition-all duration-200 ${
                viewMode === 'chart'
                  ? 'bg-accent-blue-bg text-accent-blue font-medium'
                  : 'text-txt-tertiary hover:text-txt-secondary hover:bg-terminal-card'
              }`}
            >
              Chart
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`px-2 py-1 text-2xs rounded-md transition-all duration-200 ${
                viewMode === 'table'
                  ? 'bg-accent-blue-bg text-accent-blue font-medium'
                  : 'text-txt-tertiary hover:text-txt-secondary hover:bg-terminal-card'
              }`}
            >
              Table
            </button>
          </div>

          {/* Chart type toggle */}
          {viewMode === 'chart' && (
            <div className="flex items-center gap-1 border-l border-terminal-border pl-1">
              {CHART_TYPES.map(({ key, label }) => (
                <button
                  key={key}
                  onClick={() => onChartTypeChange(key)}
                  className={`px-2 py-1 text-2xs rounded-md transition-all duration-200 ${
                    chartType === key
                      ? 'bg-accent-blue-bg text-accent-blue font-medium'
                      : 'text-txt-tertiary hover:text-txt-secondary hover:bg-terminal-card'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          {/* Resolution buttons */}
          <div className="flex items-center gap-1">
            {RESOLUTIONS.map(({ key, label }) => (
              <button
                key={key}
                onClick={() => onResolutionChange(key)}
                className={`px-2.5 py-1 text-xs rounded-md border transition-all duration-200 ${
                  resolution === key
                    ? 'bg-accent-blue-bg text-accent-blue border-accent-blue/30 font-medium'
                    : 'border-terminal-border text-txt-secondary hover:text-txt-primary hover:bg-terminal-card'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* OHLC strip */}
      <div className="flex items-center gap-5 px-3 py-1.5 border-b border-terminal-border">
        {[
          { label: 'Open', value: formatPrice(ohlcData.open) },
          { label: 'High', value: formatPrice(ohlcData.high), className: 'text-up' },
          { label: 'Low', value: formatPrice(ohlcData.low), className: 'text-down' },
          { label: 'Prev Close', value: formatPrice(ohlcData.prevClose) },
          { label: 'Volume', value: formatVolume(ohlcData.volume) },
        ].map(({ label, value, className }) => (
          <div key={label} className="flex flex-col">
            <span className="text-2xs text-txt-tertiary uppercase tracking-wider">{label}</span>
            <span className={`text-xs font-mono font-medium tabular-nums ${className || 'text-txt-primary'}`}>
              {value}
            </span>
          </div>
        ))}
      </div>

      {/* Main chart or Table view */}
      {viewMode === 'chart' ? (
        <>
          <div className="flex-1 relative min-h-0">
            {isLoading ? (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-6 h-6 border-2 border-accent-blue border-t-transparent rounded-full animate-spin" />
              </div>
            ) : candles.length > 0 ? (
              <CandleChart
                candles={candles}
                chartType={chartType}
                indicators={indicators}
                activeIndicators={activeIndicators}
                visibleRange={visibleRange}
                onVisibleRangeChange={setVisibleRange}
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center text-txt-tertiary text-sm">
                No data available for {displayName}
              </div>
            )}
          </div>

          {/* Volume chart */}
          {candles.length > 0 && (
            <div className="h-[60px] border-t border-terminal-border">
              <VolumeChart candles={candles} visibleRange={visibleRange} />
            </div>
          )}

          {/* Indicator sub-charts */}
          {showRSI && indicators.rsi && candles.length > 0 && (
            <div className="h-[80px] border-t border-terminal-border">
              <IndicatorChart type="rsi" data={indicators.rsi} candles={candles} visibleRange={visibleRange} />
            </div>
          )}
          {showMACD && indicators.macd && candles.length > 0 && (
            <div className="h-[80px] border-t border-terminal-border">
              <IndicatorChart type="macd" macdData={indicators.macd} candles={candles} visibleRange={visibleRange} />
            </div>
          )}

          {/* Indicator toggle pills */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 border-t border-terminal-border">
            {ALL_INDICATORS.map(({ key, label, color }) => (
              <button
                key={key}
                onClick={() => toggleIndicator(key)}
                className={`px-2.5 py-1 text-2xs rounded-full border transition-all duration-200 ${
                  activeIndicators.has(key)
                    ? 'border-transparent font-medium'
                    : 'border-terminal-border text-txt-secondary hover:text-txt-primary'
                }`}
                style={
                  activeIndicators.has(key)
                    ? { backgroundColor: `${color}20`, color }
                    : undefined
                }
              >
                {label}
              </button>
            ))}
            <span className="ml-auto text-2xs text-txt-tertiary">+ Add indicator</span>
          </div>
        </>
      ) : (
        /* Table View */
        <div className="flex-1 overflow-auto p-4 bg-terminal-bg h-full min-h-0 scrollbar-thin">
          <div className="border border-terminal-border rounded-lg overflow-hidden max-h-full overflow-y-auto">
            <table className="w-full text-xs font-mono text-left select-text border-collapse">
              <thead className="bg-terminal-panel text-txt-secondary sticky top-0 border-b border-terminal-border z-10">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Date/Time</th>
                  <th className="px-4 py-2.5 font-medium text-right">Open</th>
                  <th className="px-4 py-2.5 font-medium text-right">High</th>
                  <th className="px-4 py-2.5 font-medium text-right">Low</th>
                  <th className="px-4 py-2.5 font-medium text-right">Close</th>
                  <th className="px-4 py-2.5 font-medium text-right">Change</th>
                  <th className="px-4 py-2.5 font-medium text-right">Volume</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-terminal-border bg-terminal-panel/25">
                {[...candles].reverse().map((candle, idx) => {
                  const isUp = candle.close >= candle.open;
                  const change = candle.close - candle.open;
                  const changePct = candle.open > 0 ? (change / candle.open) * 100 : 0;
                  const date = new Date(candle.timestamp * 1000).toLocaleString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  });

                  return (
                    <tr key={idx} className="hover:bg-terminal-card/30 transition-colors">
                      <td className="px-4 py-2 text-txt-secondary font-sans">{date}</td>
                      <td className="px-4 py-2 text-right tabular-nums text-txt-primary">{formatPrice(candle.open)}</td>
                      <td className="px-4 py-2 text-right tabular-nums text-up">{formatPrice(candle.high)}</td>
                      <td className="px-4 py-2 text-right tabular-nums text-down">{formatPrice(candle.low)}</td>
                      <td className="px-4 py-2 text-right tabular-nums text-txt-primary">{formatPrice(candle.close)}</td>
                      <td className={`px-4 py-2 text-right tabular-nums font-medium ${isUp ? 'text-up' : 'text-down'}`}>
                        {isUp ? '▲' : '▼'} {formatPrice(Math.abs(change))} ({changePct.toFixed(2)}%)
                      </td>
                      <td className="px-4 py-2 text-right tabular-nums text-txt-secondary">{formatVolume(candle.volume)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
