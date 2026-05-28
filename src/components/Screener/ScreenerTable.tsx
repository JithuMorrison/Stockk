import { useState, useMemo } from 'react';
import { useWatchlistStore } from '@/store/watchlistStore';
import { useSymbolTick, useTickStore } from '@/store/tickStore';
import { getSymbolInfo } from '@/api/fyers';
import { formatPrice, formatVolume, extractDisplayName } from '@/components/Chart/chartMath';
import { CustomChartsPanel } from './CustomChartsPanel';

type SortKey = 'symbol' | 'ltp' | 'changePercent' | 'volume';
type SortDir = 'asc' | 'desc';

export function ScreenerTable() {
  const symbols = useWatchlistStore((s) => s.symbols);
  const selectSymbol = useWatchlistStore((s) => s.selectSymbol);
  const ticks = useTickStore((s) => s.ticks);

  const [screenerViewMode, setScreenerViewMode] = useState<'table' | 'custom'>('table');
  const [sortKey, setSortKey] = useState<SortKey>('symbol');
  const [sortDir, setSortDir] = useState<SortDir>('asc');

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const SortIcon = ({ columnKey }: { columnKey: SortKey }) => {
    if (sortKey !== columnKey) return <span className="text-txt-tertiary ml-1">⇅</span>;
    return <span className="text-accent-blue ml-1">{sortDir === 'asc' ? '↑' : '↓'}</span>;
  };

  // Sort watchlist symbols reactively based on live ticks
  const sortedSymbols = useMemo(() => {
    const list = [...symbols];
    list.sort((a, b) => {
      let valA: any = a;
      let valB: any = b;

      const tickA = ticks[a];
      const tickB = ticks[b];

      if (sortKey === 'symbol') {
        valA = extractDisplayName(a).toLowerCase();
        valB = extractDisplayName(b).toLowerCase();
      } else if (sortKey === 'ltp') {
        valA = tickA?.ltp || 0;
        valB = tickB?.ltp || 0;
      } else if (sortKey === 'changePercent') {
        valA = tickA?.changePercent || 0;
        valB = tickB?.changePercent || 0;
      } else if (sortKey === 'volume') {
        valA = tickA?.volume || 0;
        valB = tickB?.volume || 0;
      }

      if (valA < valB) return sortDir === 'asc' ? -1 : 1;
      if (valA > valB) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });
    return list;
  }, [symbols, ticks, sortKey, sortDir]);

  return (
    <div className="flex-1 flex flex-col h-full min-h-0 bg-terminal-bg overflow-hidden">
      {/* Header section with view toggle */}
      <div className="px-4 py-3 border-b border-terminal-border flex items-center justify-between flex-shrink-0 bg-white dark:bg-terminal-panel/20">
        <div>
          <h2 className="text-sm font-semibold text-txt-primary">Stock Screener</h2>
          <p className="text-2xs text-txt-tertiary mt-0.5">
            {screenerViewMode === 'table'
              ? `${symbols.length} symbols in your watchlist • Click any row to open chart`
              : 'Visualize dynamic stock indices based on custom formula weights'}
          </p>
        </div>

        {/* View toggle pills */}
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-terminal-panel/50 p-1 rounded-lg border border-terminal-border">
          <button
            onClick={() => setScreenerViewMode('table')}
            className={`px-3 py-1.5 text-2xs rounded-md transition-all duration-200 font-medium ${
              screenerViewMode === 'table'
                ? 'bg-accent-blue text-white shadow-md shadow-accent-blue/10'
                : 'text-txt-tertiary hover:text-txt-secondary'
            }`}
          >
            Screener Table View
          </button>
          <button
            onClick={() => setScreenerViewMode('custom')}
            className={`px-3 py-1.5 text-2xs rounded-md transition-all duration-200 font-medium ${
              screenerViewMode === 'custom'
                ? 'bg-accent-blue text-white shadow-md shadow-accent-blue/10'
                : 'text-txt-tertiary hover:text-txt-secondary'
            }`}
          >
            Custom Math Charts
          </button>
        </div>
      </div>

      {/* Main Content Body */}
      <div className="flex-1 min-h-0 flex flex-col">
        {screenerViewMode === 'table' ? (
          <div className="flex-1 overflow-y-auto scrollbar-hidden">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-terminal-border bg-slate-50 dark:bg-terminal-panel/50 sticky top-0 z-10">
                  <th
                    onClick={() => handleSort('symbol')}
                    className="text-left px-4 py-2 text-txt-tertiary font-medium uppercase tracking-wider cursor-pointer hover:text-txt-secondary transition-colors"
                  >
                    Symbol <SortIcon columnKey="symbol" />
                  </th>
                  <th className="text-left px-4 py-2 text-txt-tertiary font-medium uppercase tracking-wider">
                    Exchange
                  </th>
                  <th
                    onClick={() => handleSort('ltp')}
                    className="text-right px-4 py-2 text-txt-tertiary font-medium uppercase tracking-wider cursor-pointer hover:text-txt-secondary transition-colors"
                  >
                    LTP <SortIcon columnKey="ltp" />
                  </th>
                  <th
                    onClick={() => handleSort('changePercent')}
                    className="text-right px-4 py-2 text-txt-tertiary font-medium uppercase tracking-wider cursor-pointer hover:text-txt-secondary transition-colors"
                  >
                    Change% <SortIcon columnKey="changePercent" />
                  </th>
                  <th
                    onClick={() => handleSort('volume')}
                    className="text-right px-4 py-2 text-txt-tertiary font-medium uppercase tracking-wider cursor-pointer hover:text-txt-secondary transition-colors"
                  >
                    Volume <SortIcon columnKey="volume" />
                  </th>
                  <th className="text-right px-4 py-2 text-txt-tertiary font-medium uppercase tracking-wider">
                    52W Range
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-terminal-border bg-white dark:bg-terminal-panel/10">
                {sortedSymbols.map((symbol) => (
                  <ScreenerRow
                    key={symbol}
                    symbol={symbol}
                    onSelect={() => selectSymbol(symbol)}
                  />
                ))}
                {sortedSymbols.length === 0 && (
                  <tr>
                    <td colSpan={6} className="text-center py-10 text-txt-tertiary text-xs">
                      No symbols in your watchlist. Search and add symbols in Dashboard first.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <CustomChartsPanel />
        )}
      </div>
    </div>
  );
}

function ScreenerRow({
  symbol,
  onSelect,
}: {
  symbol: string;
  onSelect: () => void;
}) {
  const tick = useSymbolTick(symbol);
  const info = getSymbolInfo(symbol);
  const displayName = extractDisplayName(symbol);

  const ltp = tick?.ltp || 0;
  const changePercent = tick?.changePercent || 0;
  const volume = tick?.volume || 0;
  const isUp = changePercent >= 0;

  // Fake 52W range for demo
  const w52High = ltp * 1.3;
  const w52Low = ltp * 0.65;
  const w52Position = ((ltp - w52Low) / (w52High - w52Low)) * 100;

  return (
    <tr
      onClick={onSelect}
      className="border-b border-terminal-border hover:bg-slate-50 dark:hover:bg-terminal-card/50 cursor-pointer transition-colors"
    >
      <td className="px-4 py-2.5">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-md bg-terminal-card flex items-center justify-center text-2xs font-medium text-accent-blue">
            {displayName.slice(0, 2)}
          </div>
          <div>
            <div className="font-medium text-txt-primary">{displayName}</div>
            <div className="text-2xs text-txt-tertiary">{info?.fullName || ''}</div>
          </div>
        </div>
      </td>
      <td className="px-4 py-2.5">
        <span className="text-2xs px-1.5 py-0.5 rounded border border-terminal-border text-txt-tertiary">
          {info?.exchange || 'NSE'}
        </span>
      </td>
      <td className="px-4 py-2.5 text-right font-mono tabular-nums text-txt-primary">
        {ltp > 0 ? formatPrice(ltp) : '—'}
      </td>
      <td className="px-4 py-2.5 text-right">
        <span
          className={`inline-block px-1.5 py-0.5 rounded-full text-2xs font-medium ${
            isUp ? 'bg-up-bg text-up' : 'bg-down-bg text-down'
          }`}
        >
          {isUp ? '▲' : '▼'} {Math.abs(changePercent).toFixed(2)}%
        </span>
      </td>
      <td className="px-4 py-2.5 text-right font-mono tabular-nums text-txt-secondary">
        {volume > 0 ? formatVolume(volume) : '—'}
      </td>
      <td className="px-4 py-2.5 text-right">
        <div className="flex items-center gap-2 justify-end">
          <span className="text-2xs text-txt-tertiary font-mono">{formatPrice(w52Low)}</span>
          <div className="w-16 h-1.5 rounded-full bg-terminal-card relative">
            <div
              className="absolute top-0 h-full bg-accent-blue/40 rounded-full"
              style={{ width: `${Math.max(2, Math.min(98, w52Position))}%` }}
            />
            <div
              className="absolute top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-accent-blue"
              style={{ left: `${Math.max(2, Math.min(98, w52Position))}%` }}
            />
          </div>
          <span className="text-2xs text-txt-tertiary font-mono">{formatPrice(w52High)}</span>
        </div>
      </td>
    </tr>
  );
}

