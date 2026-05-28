import { useState, useRef, useEffect } from 'react';
import { TickerTape } from './TickerTape';
import { useThemeStore } from '@/store/themeStore';
import { searchSymbols } from '@/api/fyers';
import { useWatchlistStore } from '@/store/watchlistStore';
import { useTickStore } from '@/store/tickStore';
import { useAlertStore } from '@/store/alertStore';

interface TopBarProps {
  activeTab: 'dashboard' | 'screener';
  onTabChange: (tab: 'dashboard' | 'screener') => void;
  searchInputRef: React.RefObject<HTMLInputElement | null>;
  userName?: string;
}

export function TopBar({ activeTab, onTabChange, searchInputRef, userName }: TopBarProps) {
  const { theme, toggleTheme } = useThemeStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<ReturnType<typeof searchSymbols>>([]);
  const [showResults, setShowResults] = useState(false);
  const selectSymbol = useWatchlistStore((s) => s.selectSymbol);
  const addSymbol = useWatchlistStore((s) => s.addSymbol);
  const hasNewData = useTickStore((s) => s.hasNewData);
  const alerts = useAlertStore((s) => s.alerts);
  const markAlertsAsRead = useAlertStore((s) => s.markAlertsAsRead);
  const triggeredAlerts = alerts.filter(a => a.status === 'triggered').sort((a, b) => (b.triggeredAt || 0) - (a.triggeredAt || 0));
  const unreadAlertsCount = triggeredAlerts.filter(a => !a.read).length;
  const [showNotifications, setShowNotifications] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);
  const notificationsRef = useRef<HTMLDivElement>(null);

  // Close notifications when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notificationsRef.current && !notificationsRef.current.contains(e.target as Node)) {
        setShowNotifications(false);
      }
    };
    if (showNotifications) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [showNotifications]);

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    if (query.trim().length > 0) {
      setSearchResults(searchSymbols(query, 8));
      setShowResults(true);
    } else {
      setSearchResults([]);
      setShowResults(false);
    }
  };

  const handleSelectSymbol = (symbol: string) => {
    addSymbol(symbol);
    selectSymbol(symbol);
    setSearchQuery('');
    setShowResults(false);
  };

  return (
    <>
      {/* Main top bar */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-terminal-border bg-terminal-panel
                       dark:bg-terminal-panel">
        {/* Left section */}
        <div className="flex items-center gap-3">
          {/* Logo */}
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-accent-blue to-accent-purple flex items-center justify-center flex-shrink-0">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5">
                <path d="M3 3v18h18" />
                <path d="M7 16l4-8 4 4 4-10" />
              </svg>
            </div>
            <span className="text-sm font-semibold text-txt-primary tracking-tight hidden sm:inline">
              Stockk
            </span>
          </div>

          {/* Live badge */}
          <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-up-bg text-up text-2xs font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-up animate-pulse-live" />
            WS Live
          </span>

          {/* Exchange badge */}
          <span className="px-2 py-0.5 rounded-full bg-accent-blue-bg text-accent-blue text-2xs font-medium">
            NSE · BSE
          </span>

          {/* Search */}
          <div className="relative ml-2">
            <div className="flex items-center gap-2 border border-terminal-border rounded-lg px-3 py-1.5 bg-terminal-bg transition-all w-48">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-txt-tertiary flex-shrink-0">
                <circle cx="11" cy="11" r="8" />
                <path d="M21 21l-4.35-4.35" />
              </svg>
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
                onFocus={() => searchQuery && setShowResults(true)}
                onBlur={() => setTimeout(() => setShowResults(false), 200)}
                placeholder="Search symbol…"
                className="bg-transparent text-xs text-txt-primary placeholder:text-txt-tertiary outline-none w-full"
              />
              <kbd className="text-2xs text-txt-tertiary border border-terminal-border rounded px-1 py-0.5 hidden sm:inline">/</kbd>
            </div>

            {/* Search results dropdown */}
            {showResults && searchQuery.trim() && (
              <div
                ref={resultsRef}
                className="absolute top-full left-0 mt-1 w-72 bg-terminal-panel border border-terminal-border rounded-lg
                           shadow-2xl shadow-black/50 z-50 overflow-hidden animate-fade-in"
              >
                {searchResults.length > 0 ? (
                  searchResults.map((result) => (
                    <button
                      key={result.symbol}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => handleSelectSymbol(result.symbol)}
                      className="w-full flex items-center justify-between px-3 py-2 hover:bg-terminal-card transition-colors text-left"
                    >
                      <div>
                        <span className="text-xs font-medium text-txt-primary">{result.displayName}</span>
                        <span className="text-2xs text-txt-tertiary ml-2">{result.fullName}</span>
                      </div>
                      <span className="text-2xs px-1.5 py-0.5 rounded border border-terminal-border text-txt-tertiary">
                        {result.exchange}
                      </span>
                    </button>
                  ))
                ) : (
                  <div className="px-3 py-4 text-center text-xs text-txt-tertiary">
                    No preset symbols found for "{searchQuery}"
                  </div>
                )}

                {/* Add Custom Symbol shortcut inside the TopBar search */}
                <div className="border-t border-terminal-border bg-terminal-panel/30 p-2 text-2xs">
                  <div className="px-1.5 py-0.5 text-txt-tertiary font-semibold uppercase tracking-wider text-[9px]">
                    Add custom symbol
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 mt-1">
                    <button
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => handleSelectSymbol(`NSE:${searchQuery.trim().toUpperCase().replace(/^(NSE:|BSE:)/i, '')}-EQ`)}
                      className="flex items-center justify-center gap-1 px-2 py-1 rounded bg-terminal-card border border-terminal-border hover:bg-terminal-card-hover text-txt-primary hover:border-accent-blue/30 transition-all font-medium text-[10px]"
                    >
                      <span className="text-accent-blue font-bold">NSE:</span>
                      {searchQuery.trim().toUpperCase().replace(/^(NSE:|BSE:)/i, '').slice(0, 10)}
                    </button>
                    <button
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => handleSelectSymbol(`BSE:${searchQuery.trim().toUpperCase().replace(/^(NSE:|BSE:)/i, '')}-EQ`)}
                      className="flex items-center justify-center gap-1 px-2 py-1 rounded bg-terminal-card border border-terminal-border hover:bg-terminal-card-hover text-txt-primary hover:border-accent-blue/30 transition-all font-medium text-[10px]"
                    >
                      <span className="text-accent-purple font-bold">BSE:</span>
                      {searchQuery.trim().toUpperCase().replace(/^(NSE:|BSE:)/i, '').slice(0, 10)}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right section */}
        <div className="flex items-center gap-2">
          {/* Tab pills */}
          <div className="flex items-center gap-1 mr-2">
            {hasNewData && (
              <button
                onClick={() => window.dispatchEvent(new Event('refresh-chart'))}
                className="text-2xs text-up bg-up-bg hover:bg-up/20 border border-up/20 px-2.5 py-1 rounded-full font-semibold transition-colors select-none mr-2 flex items-center gap-1"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-up animate-pulse" />
                Load New Data
              </button>
            )}
            <button
              onClick={() => onTabChange('dashboard')}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-all duration-200 ${
                activeTab === 'dashboard'
                  ? 'bg-accent-blue-bg text-accent-blue'
                  : 'text-txt-secondary hover:text-txt-primary hover:bg-terminal-card'
              }`}
            >
              Dashboard
            </button>
            <button
              onClick={() => onTabChange('screener')}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-all duration-200 ${
                activeTab === 'screener'
                  ? 'bg-accent-blue-bg text-accent-blue'
                  : 'text-txt-secondary hover:text-txt-primary hover:bg-terminal-card'
              }`}
            >
              Screener
            </button>
          </div>

          {/* User name */}
          {userName && (
            <span className="text-xs text-txt-secondary hidden md:inline">{userName}</span>
          )}

          {/* Notifications */}
          <div className="relative" ref={notificationsRef}>
            <button
              onClick={() => {
                if (!showNotifications) {
                  markAlertsAsRead();
                }
                setShowNotifications(!showNotifications);
              }}
              className="relative w-8 h-8 rounded-lg flex items-center justify-center text-txt-secondary hover:text-txt-primary hover:bg-terminal-card transition-all duration-200"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
              {unreadAlertsCount > 0 && (
                <span className="absolute top-1 right-2 w-2 h-2 bg-down rounded-full" />
              )}
            </button>
            {showNotifications && (
              <div className="absolute top-full right-0 mt-1 w-72 bg-terminal-panel border border-terminal-border rounded-lg shadow-2xl shadow-black/50 z-50 overflow-hidden animate-fade-in">
                <div className="px-3 py-2 border-b border-terminal-border bg-terminal-card/50 flex justify-between items-center">
                  <span className="text-xs font-semibold text-txt-primary">Notifications</span>
                  <span className="text-2xs text-txt-tertiary bg-terminal-bg px-1.5 py-0.5 rounded">{triggeredAlerts.length} new</span>
                </div>
                <div className="max-h-[300px] overflow-y-auto scrollbar-thin">
                  {triggeredAlerts.length > 0 ? (
                    <div className="divide-y divide-terminal-border">
                      {triggeredAlerts.map(alert => {
                        const date = new Date(alert.triggeredAt || 0);
                        const isUp = alert.type === 'above';
                        return (
                          <div key={alert.id} className="p-3 hover:bg-terminal-card transition-colors">
                            <div className="flex justify-between items-start mb-1">
                              <span className="font-mono text-xs font-medium text-txt-primary">{alert.symbol}</span>
                              <span className="text-[10px] text-txt-tertiary">
                                {date.toLocaleDateString()} {date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </div>
                            <div className="text-xs text-txt-secondary">
                              Price crossed <span className={isUp ? 'text-up font-medium' : 'text-down font-medium'}>{isUp ? 'above' : 'below'}</span> ₹{alert.price.toLocaleString('en-IN')}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="p-4 text-center text-xs text-txt-tertiary">
                      No new notifications
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Theme toggle */}
          <button
            onClick={toggleTheme}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-txt-secondary
                       hover:text-txt-primary hover:bg-terminal-card transition-all duration-200"
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="5" />
                <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
              </svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Ticker tape */}
      <TickerTape />
    </>
  );
}
