import { memo } from 'react';
import { useSymbolTick } from '@/store/tickStore';
import { getTickerSymbols } from '@/api/fyers';
import { formatPrice, formatChangePercent } from '@/components/Chart/chartMath';

const TICKER_SYMBOLS = getTickerSymbols();

const TickerItem = memo(function TickerItem({ symbol, displayName }: { symbol: string; displayName: string }) {
  const tick = useSymbolTick(symbol);

  const ltp = tick?.ltp || 0;
  const changePercent = tick?.changePercent || 0;
  const isUp = changePercent >= 0;

  return (
    <div className="flex items-center gap-2 whitespace-nowrap px-1">
      <span className="text-xs font-medium text-txt-primary">{displayName}</span>
      <span className="text-xs font-mono text-txt-primary tabular-nums">
        {ltp > 0 ? formatPrice(ltp) : '—'}
      </span>
      <span className={`text-2xs font-medium ${isUp ? 'text-up' : 'text-down'}`}>
        {isUp ? '▲' : '▼'} {formatChangePercent(changePercent).replace('+', '')}
      </span>
    </div>
  );
});

export function TickerTape() {
  return (
    <div className="border-b border-terminal-border bg-terminal-bg overflow-hidden">
      <div className="flex items-center py-1.5 px-3 animate-ticker-scroll hover:animation-play-state-paused"
           style={{ width: 'max-content' }}>
        {/* Duplicate for seamless loop */}
        {[...TICKER_SYMBOLS, ...TICKER_SYMBOLS].map((sym, i) => (
          <div key={`${sym.symbol}-${i}`} className="flex items-center">
            <TickerItem symbol={sym.symbol} displayName={sym.displayName} />
            {i < TICKER_SYMBOLS.length * 2 - 1 && (
              <span className="mx-3 text-terminal-border">·</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
