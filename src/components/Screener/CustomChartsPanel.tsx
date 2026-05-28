import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useWatchlistStore } from '@/store/watchlistStore';
import { fetchHistory, getSymbolInfo } from '@/api/fyers';
import { formatPrice, extractDisplayName } from '@/components/Chart/chartMath';
import type { CustomChartConfig, Candle } from '@/types/fyers';

const STORAGE_KEY = 'fyers_custom_charts';

// Seed initial custom charts if empty
const SAMPLE_CHARTS: CustomChartConfig[] = [
  {
    id: 'sample-1',
    name: 'Typical Price (H+L+C)/3',
    symbol: 'NSE:RELIANCE-EQ',
    chartType: 'line',
    wO: 0,
    wC: 0.3333,
    wH: 0.3333,
    wL: 0.3333,
  },
  {
    id: 'sample-2',
    name: 'Day Spread Range (High - Low)',
    symbol: 'NSE:TCS-EQ',
    chartType: 'bar',
    wO: 0,
    wC: 0,
    wH: 1.0,
    wL: -1.0,
  },
];

/** Persist charts array to localStorage */
function persistCharts(charts: CustomChartConfig[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(charts));
}

export function CustomChartsPanel() {
  const watchlistSymbols = useWatchlistStore((s) => s.symbols);
  const [charts, setCharts] = useState<CustomChartConfig[]>([]);
  const [selectedChartId, setSelectedChartId] = useState<string>('');
  const [isCreating, setIsCreating] = useState(false);
  const [editingChartId, setEditingChartId] = useState<string | null>(null);

  // Form states
  const [name, setName] = useState('');
  const [symbol, setSymbol] = useState(watchlistSymbols[0] || 'NSE:RELIANCE-EQ');
  const [chartType, setChartType] = useState<'line' | 'bar'>('line');
  const [wO, setWO] = useState('0');
  const [wC, setWC] = useState('1');
  const [wH, setWH] = useState('0');
  const [wL, setWL] = useState('0');
  const [formStartDate, setFormStartDate] = useState('');
  const [formEndDate, setFormEndDate] = useState('');

  // Load custom charts from localStorage
  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored) as CustomChartConfig[];
        setCharts(parsed);
        if (parsed.length > 0) setSelectedChartId(parsed[0].id);
      } catch {
        setCharts(SAMPLE_CHARTS);
        setSelectedChartId(SAMPLE_CHARTS[0].id);
      }
    } else {
      persistCharts(SAMPLE_CHARTS);
      setCharts(SAMPLE_CHARTS);
      setSelectedChartId(SAMPLE_CHARTS[0].id);
    }
  }, []);

  const activeChart = useMemo(() => {
    return charts.find((c) => c.id === selectedChartId);
  }, [charts, selectedChartId]);

  const resetForm = () => {
    setName('');
    setWO('0');
    setWC('1');
    setWH('0');
    setWL('0');
    setFormStartDate('');
    setFormEndDate('');
    setSymbol(watchlistSymbols[0] || 'NSE:RELIANCE-EQ');
    setChartType('line');
  };

  const handleCancel = () => {
    setIsCreating(false);
    setEditingChartId(null);
    resetForm();
  };

  const handleCreateClick = () => {
    // If already creating, cancel. Otherwise open form.
    if (isCreating) {
      handleCancel();
    } else {
      setEditingChartId(null);
      resetForm();
      setIsCreating(true);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    if (editingChartId) {
      // Edit Mode
      const updated = charts.map((c) => {
        if (c.id === editingChartId) {
          return {
            ...c,
            name: name.trim(),
            symbol,
            chartType,
            wO: parseFloat(wO) || 0,
            wC: parseFloat(wC) || 0,
            wH: parseFloat(wH) || 0,
            wL: parseFloat(wL) || 0,
            startDate: formStartDate || undefined,
            endDate: formEndDate || undefined,
          };
        }
        return c;
      });
      setCharts(updated);
      persistCharts(updated);
    } else {
      // Create Mode
      const newChart: CustomChartConfig = {
        id: 'custom-' + Date.now(),
        name: name.trim(),
        symbol,
        chartType,
        wO: parseFloat(wO) || 0,
        wC: parseFloat(wC) || 0,
        wH: parseFloat(wH) || 0,
        wL: parseFloat(wL) || 0,
        startDate: formStartDate || undefined,
        endDate: formEndDate || undefined,
      };

      const updated = [newChart, ...charts];
      setCharts(updated);
      persistCharts(updated);
      setSelectedChartId(newChart.id);
    }

    setIsCreating(false);
    setEditingChartId(null);
    resetForm();
  };

  const handleEditClick = (c: CustomChartConfig, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingChartId(c.id);
    setName(c.name);
    setSymbol(c.symbol);
    setChartType(c.chartType);
    setWO(c.wO.toString());
    setWC(c.wC.toString());
    setWH(c.wH.toString());
    setWL(c.wL.toString());
    setFormStartDate(c.startDate || '');
    setFormEndDate(c.endDate || '');
    setIsCreating(true);
  };

  const handleDelete = (idToDelete: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = charts.filter((c) => c.id !== idToDelete);
    setCharts(updated);
    persistCharts(updated);
    if (selectedChartId === idToDelete && updated.length > 0) {
      setSelectedChartId(updated[0].id);
    } else if (updated.length === 0) {
      setSelectedChartId('');
    }
  };

  /** Update a chart's config inline (from header controls) and persist */
  const updateChartConfig = useCallback((chartId: string, patch: Partial<CustomChartConfig>) => {
    setCharts((prev) => {
      const updated = prev.map((c) => (c.id === chartId ? { ...c, ...patch } : c));
      persistCharts(updated);
      return updated;
    });
  }, []);

  return (
    <div className="grid grid-cols-[260px_1fr] h-full bg-terminal-bg text-txt-primary">
      {/* Sidebar: Existing custom graphs list */}
      <div className="border-r border-terminal-border flex flex-col h-full bg-white dark:bg-terminal-panel/30">
        <div className="px-3.5 py-3 border-b border-terminal-border flex items-center justify-between">
          <span className="text-2xs font-semibold text-txt-secondary uppercase tracking-wider">
            Custom Graphs
          </span>
          <button
            onClick={handleCreateClick}
            className="px-2 py-0.5 bg-accent-blue text-white rounded text-[10px] hover:bg-accent-blue/90 transition-all font-medium"
          >
            {isCreating ? 'Cancel' : '+ Create'}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-terminal-border scrollbar-thin">
          {charts.map((c) => {
            const dispSymbol = extractDisplayName(c.symbol);
            return (
              <div
                key={c.id}
                onClick={() => {
                  setSelectedChartId(c.id);
                  setIsCreating(false);
                  setEditingChartId(null);
                }}
                className={`flex items-center justify-between px-3.5 py-2.5 cursor-pointer transition-all duration-200 text-left relative group/row
                           ${selectedChartId === c.id && !isCreating ? 'bg-accent-blue-bg border-l-2 border-l-accent-blue' : 'hover:bg-slate-50 dark:hover:bg-terminal-card/40 border-l-2 border-l-transparent'}`}
              >
                <div className="min-w-0 pr-6">
                  <div className="text-xs font-medium text-txt-primary truncate">{c.name}</div>
                  <div className="text-2xs text-txt-tertiary mt-0.5 font-mono">
                    {dispSymbol} · Formula: {c.wO !== 0 && `${c.wO}*O `}
                    {c.wC !== 0 && `${c.wC >= 0 && c.wO !== 0 ? '+' : ''}${c.wC}*C `}
                    {c.wH !== 0 && `${c.wH >= 0 && (c.wO !== 0 || c.wC !== 0) ? '+' : ''}${c.wH}*H `}
                    {c.wL !== 0 && `${c.wL >= 0 && (c.wO !== 0 || c.wC !== 0 || c.wH !== 0) ? '+' : ''}${c.wL}*L`}
                  </div>
                </div>
                
                {/* Action buttons visible on list row hover */}
                <div className="flex items-center gap-1 opacity-0 group-hover/row:opacity-100 transition-opacity flex-shrink-0 absolute right-2 bg-white dark:bg-terminal-bg px-1 py-0.5 rounded shadow border border-terminal-border/20 z-10 group-hover/row:block hidden">
                  <button
                    onClick={(e) => handleEditClick(c, e)}
                    className="text-txt-tertiary hover:text-accent-blue p-1 text-[11px] font-bold transition-colors"
                    title="Edit Graph Configuration"
                  >
                    ✎
                  </button>
                  <button
                    onClick={(e) => handleDelete(c.id, e)}
                    className="text-txt-tertiary hover:text-down p-1 text-[13px] font-bold transition-colors"
                    title="Delete Graph"
                  >
                    ×
                  </button>
                </div>
              </div>
            );
          })}

          {charts.length === 0 && (
            <div className="px-3.5 py-8 text-center text-xs text-txt-tertiary">
              No custom graphs. Click "+ Create" to make one!
            </div>
          )}
        </div>
      </div>

      {/* Main Area: Creator Form or SVG Chart Visualizer */}
      <div className="h-full overflow-hidden flex flex-col min-h-0">
        {isCreating ? (
          /* Creator Form */
          <div className="flex-1 overflow-y-auto p-6 max-w-xl mx-auto w-full scrollbar-thin">
            <h2 className="text-sm font-semibold text-txt-primary mb-4 border-b border-terminal-border pb-2">
              {editingChartId ? 'Edit Custom Mathematical Graph' : 'Create New Custom Mathematical Graph'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-txt-secondary font-medium mb-1.5 uppercase tracking-wider text-[10px]">
                  Graph Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Weighted Spread Index"
                  className="w-full bg-terminal-card border border-terminal-border rounded-lg px-3 py-2 text-txt-primary placeholder:text-txt-tertiary focus:outline-none focus:border-accent-blue"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-txt-secondary font-medium mb-1.5 uppercase tracking-wider text-[10px]">
                    Select Stock
                  </label>
                  <select
                    value={symbol}
                    onChange={(e) => setSymbol(e.target.value)}
                    className="w-full bg-terminal-card border border-terminal-border rounded-lg px-3 py-2 text-txt-primary focus:outline-none focus:border-accent-blue"
                  >
                    {watchlistSymbols.map((sym) => {
                      const info = getSymbolInfo(sym);
                      return (
                        <option key={sym} value={sym}>
                          {extractDisplayName(sym)} {info ? `(${info.fullName})` : ''}
                        </option>
                      );
                    })}
                    {watchlistSymbols.length === 0 && (
                      <option value="NSE:RELIANCE-EQ">RELIANCE (Reliance Industries)</option>
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-txt-secondary font-medium mb-1.5 uppercase tracking-wider text-[10px]">
                    Chart Type
                  </label>
                  <div className="flex items-center gap-2 mt-1">
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="radio"
                        checked={chartType === 'line'}
                        onChange={() => setChartType('line')}
                        className="accent-accent-blue"
                      />
                      <span className="text-txt-primary font-medium">Line Chart</span>
                    </label>
                    <label className="flex items-center gap-1.5 ml-4 cursor-pointer">
                      <input
                        type="radio"
                        checked={chartType === 'bar'}
                        onChange={() => setChartType('bar')}
                        className="accent-accent-blue"
                      />
                      <span className="text-txt-primary font-medium">Bar Chart</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Date Range in create/edit form */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-txt-secondary font-medium mb-1.5 uppercase tracking-wider text-[10px]">
                    Start Date (optional)
                  </label>
                  <input
                    type="date"
                    value={formStartDate}
                    onChange={(e) => setFormStartDate(e.target.value)}
                    className="w-full bg-terminal-card border border-terminal-border rounded-lg px-3 py-2 text-txt-primary focus:outline-none focus:border-accent-blue font-mono"
                  />
                </div>
                <div>
                  <label className="block text-txt-secondary font-medium mb-1.5 uppercase tracking-wider text-[10px]">
                    End Date (optional)
                  </label>
                  <input
                    type="date"
                    value={formEndDate}
                    onChange={(e) => setFormEndDate(e.target.value)}
                    className="w-full bg-terminal-card border border-terminal-border rounded-lg px-3 py-2 text-txt-primary focus:outline-none focus:border-accent-blue font-mono"
                  />
                </div>
              </div>

              <div className="border border-terminal-border rounded-lg p-4 bg-terminal-panel/30">
                <span className="block text-txt-secondary font-semibold uppercase tracking-wider text-[10px] mb-3">
                  Formula Weights Configuration ($Y = w_O*O + w_C*C + w_H*H + w_L*L$)
                </span>
                <div className="grid grid-cols-4 gap-3 font-mono">
                  <div>
                    <label className="block text-txt-tertiary text-[9px] uppercase mb-1">wO (Open)</label>
                    <input
                      type="number"
                      step="any"
                      required
                      value={wO}
                      onChange={(e) => setWO(e.target.value)}
                      className="w-full bg-terminal-card border border-terminal-border rounded px-2 py-1.5 text-txt-primary focus:outline-none focus:border-accent-blue"
                    />
                  </div>
                  <div>
                    <label className="block text-txt-tertiary text-[9px] uppercase mb-1">wC (Close)</label>
                    <input
                      type="number"
                      step="any"
                      required
                      value={wC}
                      onChange={(e) => setWC(e.target.value)}
                      className="w-full bg-terminal-card border border-terminal-border rounded px-2 py-1.5 text-txt-primary focus:outline-none focus:border-accent-blue"
                    />
                  </div>
                  <div>
                    <label className="block text-txt-tertiary text-[9px] uppercase mb-1">wH (High)</label>
                    <input
                      type="number"
                      step="any"
                      required
                      value={wH}
                      onChange={(e) => setWH(e.target.value)}
                      className="w-full bg-terminal-card border border-terminal-border rounded px-2 py-1.5 text-txt-primary focus:outline-none focus:border-accent-blue"
                    />
                  </div>
                  <div>
                    <label className="block text-txt-tertiary text-[9px] uppercase mb-1">wL (Low)</label>
                    <input
                      type="number"
                      step="any"
                      required
                      value={wL}
                      onChange={(e) => setWL(e.target.value)}
                      className="w-full bg-terminal-card border border-terminal-border rounded px-2 py-1.5 text-txt-primary focus:outline-none focus:border-accent-blue"
                    />
                  </div>
                </div>
                <div className="text-[10px] text-txt-tertiary mt-2.5 font-sans leading-relaxed">
                  * Decimals and negative numbers are fully supported. For example, to view the daily spread (High - Low), set <strong>wH = 1</strong> and <strong>wL = -1</strong>, with wO and wC set to 0.
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={handleCancel}
                  className="px-4 py-2 border border-terminal-border rounded-lg text-txt-secondary hover:text-txt-primary hover:bg-terminal-card transition-all font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-accent-blue text-white rounded-lg hover:bg-accent-blue/90 transition-all font-semibold shadow-lg shadow-accent-blue/20"
                >
                  {editingChartId ? 'Update Graph' : 'Save Custom Graph'}
                </button>
              </div>
            </form>
          </div>
        ) : activeChart ? (
          /* SVG Visualizer Chart */
          <FormulaChartVisualizer config={activeChart} onUpdateConfig={updateChartConfig} />
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-txt-tertiary">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="mb-2">
              <path d="M3 3v18h18" />
              <path d="M18.7 8l-5.1 5.2-2.8-2.7-5.8 5.8" />
            </svg>
            <span className="text-xs">No custom mathematical graphs configured.</span>
            <button
              onClick={() => {
                resetForm();
                setEditingChartId(null);
                setIsCreating(true);
              }}
              className="mt-3 px-3 py-1.5 bg-accent-blue text-white rounded text-xs hover:bg-accent-blue/90 transition-colors font-medium shadow-md shadow-accent-blue/10"
            >
              + Create your first chart
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ── SVG Render Component ───────────────────────────────────────

interface FormulaChartVisualizerProps {
  config: CustomChartConfig;
  onUpdateConfig: (chartId: string, patch: Partial<CustomChartConfig>) => void;
}

const PADDING_TOP = 20;
const PADDING_BOTTOM = 40;
const PADDING_RIGHT = 65;
const PADDING_LEFT = 20;

function FormulaChartVisualizer({ config, onUpdateConfig }: FormulaChartVisualizerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 800, height: 400 });
  const [mousePos, setMousePos] = useState<{ x: number; y: number } | null>(null);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const [showSymbolDropdown, setShowSymbolDropdown] = useState(false);
  const symbolDropdownRef = useRef<HTMLDivElement>(null);

  // Use persisted date range from config
  const startDate = config.startDate || '';
  const endDate = config.endDate || '';

  // Only show symbols from the user's watchlist (same as create form)
  const watchlistSymbols = useWatchlistStore((s) => s.symbols);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (symbolDropdownRef.current && !symbolDropdownRef.current.contains(e.target as Node)) {
        setShowSymbolDropdown(false);
      }
    };
    if (showSymbolDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [showSymbolDropdown]);

  // Resize listener
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const observer = new ResizeObserver((entries) => {
      const { width, height } = entries[0].contentRect;
      setDimensions({ width: Math.floor(width), height: Math.floor(height) });
    });

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Fetch Daily history candles for selected symbol (1 point = 1 day)
  const now = Math.floor(Date.now() / 1000);
  const day = 86400;

  const computedFromDate = useMemo(() => {
    if (startDate) return startDate;
    const fromSeconds = now - 180 * day;
    return new Date(fromSeconds * 1000).toISOString().split('T')[0];
  }, [startDate, now]);

  const computedToDate = useMemo(() => {
    if (endDate) return endDate;
    return new Date(now * 1000).toISOString().split('T')[0];
  }, [endDate, now]);

  const { data: rawCandles = [], isLoading } = useQuery<Candle[]>({
    queryKey: ['custom-chart-history', config.symbol, computedFromDate, computedToDate],
    queryFn: () => fetchHistory(config.symbol, 'D', computedFromDate, computedToDate),
    staleTime: 60 * 1000,
  });

  // Calculate customized formula array
  const calculatedPoints = useMemo(() => {
    return rawCandles.map((candle) => {
      const value =
        config.wO * candle.open +
        config.wC * candle.close +
        config.wH * candle.high +
        config.wL * candle.low;
      return {
        timestamp: candle.timestamp,
        value,
        original: candle,
      };
    });
  }, [rawCandles, config]);

  // Compute Min / Max for Y-axis scaling
  const chartMath = useMemo(() => {
    if (calculatedPoints.length === 0) return { min: 0, max: 100, range: 100 };
    let min = Infinity;
    let max = -Infinity;

    calculatedPoints.forEach((p) => {
      min = Math.min(min, p.value);
      max = Math.max(max, p.value);
    });

    // Handle single flat line
    if (min === max) {
      min -= 1;
      max += 1;
    }

    const rangeVal = max - min;
    const padding = rangeVal * 0.05; // 5% padding
    return {
      min: min - padding,
      max: max + padding,
      range: max - min + padding * 2,
    };
  }, [calculatedPoints]);

  const chartWidth = dimensions.width - PADDING_LEFT - PADDING_RIGHT;
  const chartHeight = dimensions.height - PADDING_TOP - PADDING_BOTTOM;

  // Convert custom Y to visual Y coordinate
  const valueToY = useCallback(
    (val: number): number => {
      if (chartMath.range === 0) return PADDING_TOP + chartHeight / 2;
      return PADDING_TOP + ((chartMath.max - val) / chartMath.range) * chartHeight;
    },
    [chartMath, chartHeight]
  );

  // Convert index to X coordinate
  const indexToX = useCallback(
    (idx: number): number => {
      if (calculatedPoints.length <= 1) return PADDING_LEFT + chartWidth / 2;
      return PADDING_LEFT + (idx / (calculatedPoints.length - 1)) * chartWidth;
    },
    [calculatedPoints.length, chartWidth]
  );

  const handleMouseMove = (e: React.MouseEvent) => {
    const el = containerRef.current;
    if (!el || calculatedPoints.length === 0) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left - PADDING_LEFT;
    const y = e.clientY - rect.top;

    const ratio = Math.max(0, Math.min(1, x / chartWidth));
    const idx = Math.max(0, Math.min(Math.round(ratio * (calculatedPoints.length - 1)), calculatedPoints.length - 1));

    setMousePos({ x: e.clientX - rect.left, y });
    setHoverIndex(idx);
  };

  const handleMouseLeave = () => {
    setMousePos(null);
    setHoverIndex(null);
  };

  // Generate SVG polyline path coordinates
  const polylinePoints = useMemo(() => {
    if (calculatedPoints.length < 2) return '';
    return calculatedPoints
      .map((p, idx) => `${indexToX(idx)},${valueToY(p.value)}`)
      .join(' ');
  }, [calculatedPoints, indexToX, valueToY]);

  // Generate bar chart visual elements
  const barChartElements = useMemo(() => {
    if (calculatedPoints.length === 0) return [];
    const count = calculatedPoints.length;
    const maxBarWidth = chartWidth / count;
    const gap = maxBarWidth * 0.2;
    const width = Math.max(1.5, maxBarWidth - gap);

    // Reference Y base level (Y=0 is used as origin. If 0 is outside, use min price)
    const zeroY = valueToY(Math.max(chartMath.min, Math.min(chartMath.max, 0)));

    return calculatedPoints.map((p, idx) => {
      const x = indexToX(idx) - width / 2;
      const yVal = valueToY(p.value);
      const isUp = p.value >= 0;

      let y = yVal;
      let height = Math.abs(zeroY - yVal);

      if (isUp) {
        y = yVal;
        height = Math.max(1.5, zeroY - yVal);
      } else {
        y = zeroY;
        height = Math.max(1.5, yVal - zeroY);
      }

      return {
        x,
        y,
        width,
        height,
        color: isUp ? '#22c55e' : '#ef4444',
      };
    });
  }, [calculatedPoints, indexToX, valueToY, chartWidth, chartMath]);

  // Y-axis grid ticks
  const yTicks = useMemo(() => {
    const ticks = [];
    const count = 5;
    for (let i = 0; i <= count; i++) {
      const val = chartMath.min + (chartMath.range * i) / count;
      ticks.push({ y: valueToY(val), value: val });
    }
    return ticks;
  }, [chartMath, valueToY]);

  // X-axis grid labels (spaced every 15 candles)
  const xLabels = useMemo(() => {
    const labels = [];
    if (calculatedPoints.length === 0) return [];
    const spacing = Math.max(10, Math.floor(calculatedPoints.length / 8));

    for (let i = 0; i < calculatedPoints.length; i += spacing) {
      const date = new Date(calculatedPoints[i].timestamp * 1000);
      labels.push({
        x: indexToX(i),
        text: date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      });
    }
    return labels;
  }, [calculatedPoints, indexToX]);

  const hoverPoint = hoverIndex !== null ? calculatedPoints[hoverIndex] : null;

  /** Handle inline date change and persist */
  const handleStartDateChange = (val: string) => {
    onUpdateConfig(config.id, { startDate: val || undefined });
  };
  const handleEndDateChange = (val: string) => {
    onUpdateConfig(config.id, { endDate: val || undefined });
  };
  const handleResetDates = () => {
    onUpdateConfig(config.id, { startDate: undefined, endDate: undefined });
  };

  /** Handle inline symbol change and persist */
  const handleSymbolChange = (newSymbol: string) => {
    onUpdateConfig(config.id, { symbol: newSymbol });
    setShowSymbolDropdown(false);
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-terminal-bg relative">
      {/* Visualizer Header */}
      <div className="px-4 py-3 border-b border-terminal-border flex items-center justify-between flex-wrap gap-3 flex-shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-sm font-semibold text-txt-primary uppercase tracking-wide truncate">
            {config.name}
          </span>
          {/* Inline Symbol Selector */}
          <div className="relative" ref={symbolDropdownRef}>
            <button
              onClick={() => setShowSymbolDropdown(!showSymbolDropdown)}
              className="flex items-center gap-1 text-2xs bg-terminal-card border border-terminal-border rounded px-2 py-0.5 text-txt-primary hover:border-accent-blue transition-colors font-mono cursor-pointer"
              title="Change stock symbol"
            >
              <span>{extractDisplayName(config.symbol)}</span>
              <svg width="10" height="10" viewBox="0 0 10 10" fill="currentColor" className="text-txt-tertiary">
                <path d="M2 4l3 3 3-3z" />
              </svg>
            </button>
            {showSymbolDropdown && (
              <div className="absolute top-full left-0 mt-1 z-50 bg-terminal-panel border border-terminal-border rounded-lg shadow-2xl shadow-black/60 max-h-56 overflow-y-auto scrollbar-thin w-56">
                {watchlistSymbols.map((sym) => {
                  const info = getSymbolInfo(sym);
                  return (
                    <button
                      key={sym}
                      onClick={() => handleSymbolChange(sym)}
                      className={`w-full text-left px-3 py-1.5 text-xs hover:bg-terminal-card transition-colors flex items-center justify-between gap-2
                        ${config.symbol === sym ? 'bg-accent-blue-bg text-accent-blue' : 'text-txt-primary'}`}
                    >
                      <span className="font-mono font-medium truncate">{extractDisplayName(sym)}</span>
                      {info && <span className="text-2xs text-txt-tertiary truncate max-w-[120px]">{info.fullName}</span>}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
          <span className="text-2xs text-txt-tertiary">
            · {config.chartType === 'line' ? 'Custom Line' : 'Custom Bar'} · 1 Day resolution
          </span>
        </div>

        <div className="flex items-center gap-4 flex-wrap">
          {/* Custom Date Filters */}
          <div className="flex items-center gap-1.5">
            <span className="text-2xs text-txt-tertiary font-medium uppercase tracking-wider font-sans">Date:</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => handleStartDateChange(e.target.value)}
              className="bg-terminal-card border border-terminal-border text-txt-primary text-xs rounded px-1.5 py-0.5 focus:outline-none focus:border-accent-blue font-mono"
            />
            <span className="text-txt-tertiary text-xs font-mono">—</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => handleEndDateChange(e.target.value)}
              className="bg-terminal-card border border-terminal-border text-txt-primary text-xs rounded px-1.5 py-0.5 focus:outline-none focus:border-accent-blue font-mono"
            />
            {(startDate || endDate) && (
              <button
                onClick={handleResetDates}
                className="text-txt-tertiary hover:text-txt-primary text-xs font-bold px-1 hover:bg-terminal-card rounded transition-colors"
                title="Reset Date Range"
              >
                ×
              </button>
            )}
          </div>

          <div className="text-2xs font-semibold text-txt-secondary border border-terminal-border px-2 py-0.5 rounded bg-terminal-panel">
            Formula: {config.wO}*O + {config.wC}*C + {config.wH}*H + {config.wL}*L
          </div>
        </div>
      </div>

      {/* SVG Chart Wrapper */}
      <div
        ref={containerRef}
        className="flex-1 min-h-0 relative select-none"
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
      >
        {isLoading ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-6 h-6 border-2 border-accent-blue border-t-transparent rounded-full animate-spin" />
          </div>
        ) : calculatedPoints.length > 0 ? (
          <svg width={dimensions.width} height={dimensions.height} className="block">
            {/* Grid lines & Y Axis Ticks */}
            {yTicks.map((t, idx) => (
              <g key={`grid-${idx}`}>
                <line
                  x1={PADDING_LEFT}
                  y1={t.y}
                  x2={dimensions.width - PADDING_RIGHT}
                  y2={t.y}
                  stroke="rgba(255,255,255,0.04)"
                  strokeWidth="1"
                />
                <text
                  x={dimensions.width - PADDING_RIGHT + 8}
                  y={t.y + 3}
                  fontSize="9"
                  fill="#8b949e"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {formatPrice(t.value)}
                </text>
              </g>
            ))}

            {/* X Axis Labels */}
            {xLabels.map((l, idx) => (
              <text
                key={`xlabel-${idx}`}
                x={l.x}
                y={dimensions.height - 15}
                fontSize="9"
                fill="#8b949e"
                textAnchor="middle"
                fontFamily="Inter, sans-serif"
              >
                {l.text}
              </text>
            ))}

            {/* Main custom graphic content */}
            {config.chartType === 'line' ? (
              /* Polyline smooth layout */
              <polyline
                points={polylinePoints}
                fill="none"
                stroke="#3b82f6"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
            ) : (
              /* Bar layout colored by value scale */
              barChartElements.map((b, idx) => (
                <rect
                  key={`custom-bar-${idx}`}
                  x={b.x}
                  y={b.y}
                  width={b.width}
                  height={b.height}
                  fill={b.color}
                  opacity="0.8"
                  rx="0.5"
                />
              ))
            )}

            {/* Active hover vertical crosshair line */}
            {mousePos && hoverIndex !== null && (
              <g>
                <line
                  x1={indexToX(hoverIndex)}
                  y1={PADDING_TOP}
                  x2={indexToX(hoverIndex)}
                  y2={dimensions.height - PADDING_BOTTOM}
                  stroke="rgba(255,255,255,0.15)"
                  strokeWidth="1"
                  strokeDasharray="3,3"
                />
                {config.chartType === 'line' && (
                  <circle
                    cx={indexToX(hoverIndex)}
                    cy={valueToY(calculatedPoints[hoverIndex].value)}
                    r="4"
                    fill="#3b82f6"
                    stroke="#ffffff"
                    strokeWidth="1"
                  />
                )}
              </g>
            )}
          </svg>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-txt-tertiary text-xs">
            No historical daily data available for {extractDisplayName(config.symbol)}.
          </div>
        )}

        {/* Hover Crosshair OHLC formula tooltip box */}
        {mousePos && hoverPoint && (
          <div
            className="absolute z-30 bg-white dark:bg-terminal-panel/95 border border-terminal-border rounded-lg p-3 text-[10px]
                       shadow-xl dark:shadow-2xl shadow-black/10 dark:shadow-black/80 font-mono text-txt-primary select-text w-48"
            style={{
              left: `${Math.min(dimensions.width - 210, Math.max(10, mousePos.x - 96))}px`,
              top: `${Math.min(dimensions.height - 150, Math.max(10, mousePos.y + 15))}px`,
            }}
          >
            <div className="font-semibold text-txt-secondary border-b border-terminal-border pb-1 mb-1.5 font-sans">
              {new Date(hoverPoint.timestamp * 1000).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })}
            </div>
            <div className="flex justify-between items-center text-accent-blue font-bold mb-1">
              <span>Formula Y:</span>
              <span className="text-xs">{formatPrice(hoverPoint.value)}</span>
            </div>
            <div className="divide-y divide-terminal-border/40 font-mono text-txt-secondary text-[9px] pt-1">
              <div className="flex justify-between py-0.5">
                <span>Open (O):</span>
                <span>{formatPrice(hoverPoint.original.open)}</span>
              </div>
              <div className="flex justify-between py-0.5">
                <span>High (H):</span>
                <span>{formatPrice(hoverPoint.original.high)}</span>
              </div>
              <div className="flex justify-between py-0.5">
                <span>Low (L):</span>
                <span>{formatPrice(hoverPoint.original.low)}</span>
              </div>
              <div className="flex justify-between py-0.5">
                <span>Close (C):</span>
                <span>{formatPrice(hoverPoint.original.close)}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
