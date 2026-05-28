import { useState } from 'react';
import { WatchlistRow } from './WatchlistRow';
import { AddSymbolModal } from './AddSymbolModal';
import { useWatchlistStore } from '@/store/watchlistStore';
import { useTickStore } from '@/store/tickStore';

export function WatchlistPanel() {
  const [showAddModal, setShowAddModal] = useState(false);
  const symbols = useWatchlistStore((s) => s.symbols);
  const selectedSymbol = useWatchlistStore((s) => s.selectedSymbol);
  const selectSymbol = useWatchlistStore((s) => s.selectSymbol);
  const removeSymbol = useWatchlistStore((s) => s.removeSymbol);

  // Count gainers/losers
  const GainerLoserBar = () => {
    let gainers = 0;
    let losers = 0;
    const ticks = useTickStore.getState().ticks;
    symbols.forEach(sym => {
      const t = ticks[sym];
      if (t) {
        if (t.changePercent >= 0) gainers++;
        else losers++;
      }
    });
    const total = gainers + losers;
    const gainPct = total > 0 ? (gainers / total) * 100 : 50;

    return (
      <div className="px-2.5 py-2 border-t border-terminal-border">
        <div className="flex items-center justify-between text-2xs mb-1">
          <span className="text-up font-medium">{gainers} Gainers</span>
          <span className="text-down font-medium">{losers} Losers</span>
        </div>
        <div className="h-1.5 rounded-full overflow-hidden flex bg-terminal-card">
          <div className="bg-up/50 transition-all duration-500" style={{ width: `${gainPct}%` }} />
          <div className="bg-down/50 transition-all duration-500" style={{ width: `${100 - gainPct}%` }} />
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full min-h-0 border-r border-terminal-border bg-terminal-panel">
      {/* Header */}
      <div className="px-2.5 py-2 border-b border-terminal-border">
        <span className="text-2xs font-medium text-txt-tertiary uppercase tracking-widest">
          Watchlist
        </span>
      </div>

      {/* Symbol rows */}
      <div className="flex-1 min-h-0 overflow-y-auto scrollbar-hidden">
        {symbols.map((symbol) => (
          <WatchlistRow
            key={symbol}
            symbol={symbol}
            isSelected={symbol === selectedSymbol}
            onSelect={() => selectSymbol(symbol)}
            onRemove={() => removeSymbol(symbol)}
          />
        ))}
      </div>

      {/* Add symbol button */}
      <div className="px-2.5 py-2 border-t border-terminal-border">
        <button
          onClick={() => setShowAddModal(true)}
          className="w-full py-1.5 text-xs text-txt-secondary border border-terminal-border rounded-lg
                     hover:bg-terminal-card hover:text-txt-primary transition-all duration-200"
        >
          + Add symbol
        </button>
      </div>

      {/* Gainer/Loser bar */}
      <GainerLoserBar />

      {/* Add symbol modal */}
      {showAddModal && <AddSymbolModal onClose={() => setShowAddModal(false)} />}
    </div>
  );
}
