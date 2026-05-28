import { memo, useState, useEffect, useRef } from 'react';
import { useSymbolTick, useSymbolTickHistory } from '@/store/tickStore';
import { Sparkline } from './Sparkline';
import { formatPrice, extractDisplayName, extractExchange } from '@/components/Chart/chartMath';

interface WatchlistRowProps {
  symbol: string;
  isSelected: boolean;
  onSelect: () => void;
  onRemove: () => void;
}

export const WatchlistRow = memo(function WatchlistRow({
  symbol,
  isSelected,
  onSelect,
  onRemove,
}: WatchlistRowProps) {
  const tick = useSymbolTick(symbol);
  const history = useSymbolTickHistory(symbol);
  const [flashClass, setFlashClass] = useState('');
  const prevLtp = useRef<number | null>(null);

  const displayName = extractDisplayName(symbol);
  const exchange = extractExchange(symbol);
  const ltp = tick?.ltp || 0;
  const change = tick?.change || 0;
  const changePercent = tick?.changePercent || 0;
  const isUp = changePercent >= 0;

  // Price flash animation
  useEffect(() => {
    if (prevLtp.current !== null && ltp !== prevLtp.current) {
      setFlashClass(ltp > prevLtp.current ? 'animate-flash-green' : 'animate-flash-red');
      const timer = setTimeout(() => setFlashClass(''), 300);
      return () => clearTimeout(timer);
    }
    prevLtp.current = ltp;
  }, [ltp]);

  return (
    <div
      onClick={onSelect}
      className={`group flex items-center justify-between px-2.5 py-2 border-b border-terminal-border cursor-pointer
                  transition-all duration-150 relative ${flashClass}
                  ${isSelected
                    ? 'bg-accent-blue-bg border-l-2 border-l-accent-blue'
                    : 'hover:bg-terminal-card border-l-2 border-l-transparent'
                  }`}
    >
      {/* Left: Symbol info + Sparkline */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-medium text-txt-primary truncate">{displayName}</span>
          <span className="text-2xs px-1 py-0 rounded border border-terminal-border text-txt-tertiary">
            {exchange}
          </span>
        </div>
        {/* Sparkline */}
        {history.length > 2 && (
          <div className="mt-0.5">
            <Sparkline data={history} isUp={isUp} />
          </div>
        )}
      </div>

      {/* Right: Price + Change */}
      <div className="text-right flex-shrink-0 ml-2">
        <div className="text-xs font-mono font-medium text-txt-primary tabular-nums">
          {ltp > 0 ? formatPrice(ltp) : '—'}
        </div>
        <div className={`text-2xs font-mono tabular-nums ${isUp ? 'text-up' : 'text-down'}`}>
          {isUp ? '▲' : '▼'} {Math.abs(changePercent).toFixed(2)}%
        </div>
      </div>

      {/* Remove button (visible on hover) */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          onRemove();
        }}
        className="absolute right-1.5 top-1.5 w-5 h-5 rounded-md flex items-center justify-center
                   text-txt-tertiary hover:text-down hover:bg-down-bg/35 hover:scale-115
                   opacity-0 group-hover:opacity-100 transition-all duration-150 text-xs font-bold"
        title={`Remove ${displayName} from Watchlist`}
      >
        ×
      </button>
    </div>
  );
});
