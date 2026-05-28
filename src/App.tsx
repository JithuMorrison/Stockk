import { useState, useRef, useCallback, useMemo } from 'react';
import { AuthGate } from './components/AuthGate';
import { TopBar } from './components/TopBar/TopBar';
import { WatchlistPanel } from './components/Watchlist/WatchlistPanel';
import { ChartPanel } from './components/Chart/ChartPanel';
import { InfoPanel } from './components/InfoPanel/InfoPanel';
import { ScreenerTable } from './components/Screener/ScreenerTable';
import { StatusBar } from './components/StatusBar';
import { useWebSocket } from './hooks/useWebSocket';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { useWatchlistStore } from './store/watchlistStore';
import { useThemeStore } from './store/themeStore';
import { getTickerSymbols } from './api/fyers';
import type { Resolution, ChartType } from './types/fyers';

function Dashboard() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'screener'>('dashboard');
  const [resolution, setResolution] = useState<Resolution>('60');
  const [chartType, setChartType] = useState<ChartType>('candle');
  const [chartOffset, setChartOffset] = useState(0);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const selectedSymbol = useWatchlistStore((s) => s.selectedSymbol);
  const watchlistSymbols = useWatchlistStore((s) => s.symbols);
  const theme = useThemeStore((s) => s.theme);

  // All symbols to subscribe to (watchlist + ticker tape)
  const allSymbols = useMemo(() => {
    const tickerSyms = getTickerSymbols().map((s) => s.symbol);
    return [...new Set([...watchlistSymbols, ...tickerSyms])];
  }, [watchlistSymbols]);

  // WebSocket connection
  const { status: wsStatus, messagesPerSec } = useWebSocket(allSymbols);

  // Keyboard shortcuts
  useKeyboardShortcuts({
    onSearchFocus: useCallback(() => searchInputRef.current?.focus(), []),
    onResolutionChange: setResolution,
    onChartTypeChange: setChartType,
    onPanLeft: useCallback(() => setChartOffset((o) => o - 5), []),
    onPanRight: useCallback(() => setChartOffset((o) => o + 5), []),
  });

  return (
    <div className="h-screen flex flex-col bg-terminal-bg overflow-hidden">
      {/* Top bar + ticker tape */}
      <TopBar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        searchInputRef={searchInputRef}
      />

      {/* Main content area */}
      <div className="flex-1 min-h-0">
        {activeTab === 'dashboard' ? (
          <div className="grid grid-cols-[220px_1fr_220px] h-full">
            {/* Column 1: Watchlist */}
            <WatchlistPanel />

            {/* Column 2: Chart */}
            <ChartPanel
              symbol={selectedSymbol}
              resolution={resolution}
              chartType={chartType}
              onResolutionChange={setResolution}
              onChartTypeChange={setChartType}
            />

            {/* Column 3: Info Panel */}
            <InfoPanel symbol={selectedSymbol} />
          </div>
        ) : (
          <ScreenerTable />
        )}
      </div>

      {/* Status bar */}
      <StatusBar wsStatus={wsStatus} messagesPerSec={messagesPerSec} />
    </div>
  );
}

export default function App() {
  return (
    <AuthGate>
      <Dashboard />
    </AuthGate>
  );
}
