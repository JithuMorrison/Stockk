import { useState, useRef, useEffect } from 'react';
import { searchSymbols } from '@/api/fyers';
import { useWatchlistStore } from '@/store/watchlistStore';
import type { SymbolMasterEntry } from '@/types/fyers';

interface AddSymbolModalProps {
  onClose: () => void;
}

export function AddSymbolModal({ onClose }: AddSymbolModalProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SymbolMasterEntry[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const addSymbol = useWatchlistStore((s) => s.addSymbol);
  const selectSymbol = useWatchlistStore((s) => s.selectSymbol);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleSearch = (value: string) => {
    setQuery(value);
    setSelectedIndex(0);
    if (value.trim()) {
      setResults(searchSymbols(value, 10));
    } else {
      setResults([]);
    }
  };

  const handleSelect = (symbol: string) => {
    addSymbol(symbol);
    selectSymbol(symbol);
    onClose();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex((prev) => Math.min(prev + 1, results.length - 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex((prev) => Math.max(prev - 1, 0));
        break;
      case 'Enter':
        e.preventDefault();
        if (results[selectedIndex]) {
          handleSelect(results[selectedIndex].symbol);
        }
        break;
      case 'Escape':
        onClose();
        break;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh]" onClick={onClose}>
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />

      {/* Modal */}
      <div
        className="relative w-full max-w-lg bg-terminal-panel border border-terminal-border rounded-xl shadow-2xl
                   shadow-black/50 animate-fade-in overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search input */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-terminal-border">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-txt-tertiary flex-shrink-0">
            <circle cx="11" cy="11" r="8" />
            <path d="M21 21l-4.35-4.35" />
          </svg>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => handleSearch(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search for a symbol... (e.g. RELIANCE, TCS, INFY)"
            className="flex-1 bg-transparent text-sm text-txt-primary placeholder:text-txt-tertiary outline-none"
          />
          <kbd className="text-2xs text-txt-tertiary border border-terminal-border rounded px-1.5 py-0.5">ESC</kbd>
        </div>

        {/* Results */}
        <div className="max-h-[320px] overflow-y-auto scrollbar-hidden">
          {results.length > 0 ? (
            results.map((result, index) => (
              <button
                key={result.symbol}
                onClick={() => handleSelect(result.symbol)}
                className={`w-full flex items-center justify-between px-4 py-2.5 text-left transition-colors
                           ${index === selectedIndex ? 'bg-terminal-card' : 'hover:bg-terminal-card/50'}`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-terminal-card flex items-center justify-center text-xs font-medium text-accent-blue">
                    {result.displayName.slice(0, 2)}
                  </div>
                  <div>
                    <div className="text-sm font-medium text-txt-primary">{result.displayName}</div>
                    <div className="text-2xs text-txt-tertiary">{result.fullName}</div>
                  </div>
                </div>
                <span className="text-2xs px-2 py-0.5 rounded-full border border-terminal-border text-txt-tertiary">
                  {result.exchange} · {result.segment}
                </span>
              </button>
            ))
          ) : query.trim() ? (
            <div className="px-4 py-6 text-center text-sm text-txt-tertiary">
              No preset symbols found for "{query}"
            </div>
          ) : (
            <div className="px-4 py-8 text-center text-sm text-txt-tertiary">
              Start typing to search NSE/BSE symbols
            </div>
          )}

          {query.trim() && (
            <div className="border-t border-terminal-border bg-terminal-panel/30 p-3 text-xs">
              <div className="px-1 py-1 text-txt-tertiary font-semibold uppercase tracking-wider text-[10px]">
                Or add custom symbol
              </div>
              <div className="grid grid-cols-2 gap-2 mt-1.5">
                <button
                  onClick={() => handleSelect(`NSE:${query.trim().toUpperCase().replace(/^(NSE:|BSE:)/i, '')}-EQ`)}
                  className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-terminal-card border border-terminal-border hover:bg-terminal-card-hover text-txt-primary hover:border-accent-blue/30 transition-all font-medium"
                >
                  <span className="text-accent-blue font-bold">NSE:</span>
                  {query.trim().toUpperCase().replace(/^(NSE:|BSE:)/i, '')}-EQ
                </button>
                <button
                  onClick={() => handleSelect(`BSE:${query.trim().toUpperCase().replace(/^(NSE:|BSE:)/i, '')}-EQ`)}
                  className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-terminal-card border border-terminal-border hover:bg-terminal-card-hover text-txt-primary hover:border-accent-blue/30 transition-all font-medium"
                >
                  <span className="text-accent-purple font-bold">BSE:</span>
                  {query.trim().toUpperCase().replace(/^(NSE:|BSE:)/i, '')}-EQ
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
