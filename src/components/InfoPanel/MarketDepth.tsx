import { memo, useMemo } from 'react';
import { useSymbolTick, useSymbolDepth } from '@/store/tickStore';
import { formatPrice } from '@/components/Chart/chartMath';
import type { DepthRow } from '@/types/fyers';

interface MarketDepthProps {
  symbol: string;
}

// Generate mock depth when no real data available
function generateMockDepth(ltp: number): { bids: DepthRow[]; asks: DepthRow[] } {
  const bids: DepthRow[] = [];
  const asks: DepthRow[] = [];

  for (let i = 0; i < 5; i++) {
    bids.push({
      price: ltp - (i + 1) * 0.5,
      quantity: Math.floor(Math.random() * 8000 + 2000),
      orders: Math.floor(Math.random() * 15 + 3),
    });
    asks.push({
      price: ltp + (i + 1) * 0.5,
      quantity: Math.floor(Math.random() * 8000 + 2000),
      orders: Math.floor(Math.random() * 15 + 3),
    });
  }

  return { bids, asks };
}

export const MarketDepth = memo(function MarketDepth({ symbol }: MarketDepthProps) {
  const depth = useSymbolDepth(symbol);
  const tick = useSymbolTick(symbol);
  const ltp = tick?.ltp || 2978;

  const { bids, asks } = useMemo(() => {
    if (depth && depth.bids.length > 0) return depth;
    return generateMockDepth(ltp);
  }, [depth, ltp]);

  const maxQty = useMemo(
    () => Math.max(...bids.map(b => b.quantity), ...asks.map(a => a.quantity), 1),
    [bids, asks]
  );

  const totalBidQty = bids.reduce((sum, b) => sum + b.quantity, 0);
  const totalAskQty = asks.reduce((sum, a) => sum + a.quantity, 0);
  const bidRatio = (totalBidQty / (totalBidQty + totalAskQty)) * 100;

  return (
    <div>
      <div className="px-2.5 py-2 border-b border-terminal-border">
        <span className="text-2xs font-medium text-txt-tertiary uppercase tracking-widest">
          Market Depth
        </span>
      </div>

      {/* Bid/Ask ratio bar */}
      <div className="px-2.5 py-1.5 border-b border-terminal-border">
        <div className="flex items-center justify-between text-2xs mb-1">
          <span className="text-up font-medium">{totalBidQty.toLocaleString('en-IN')}</span>
          <span className="text-down font-medium">{totalAskQty.toLocaleString('en-IN')}</span>
        </div>
        <div className="h-1.5 rounded-full overflow-hidden flex">
          <div className="bg-up/40 transition-all duration-500" style={{ width: `${bidRatio}%` }} />
          <div className="bg-down/40 transition-all duration-500" style={{ width: `${100 - bidRatio}%` }} />
        </div>
      </div>

      {/* Column headers */}
      <div className="grid grid-cols-3 px-2.5 py-1 border-b border-terminal-border text-2xs text-txt-tertiary uppercase tracking-wider">
        <span>Qty</span>
        <span className="text-center">Price</span>
        <span className="text-right">Orders</span>
      </div>

      {/* Bid rows */}
      {bids.map((bid, i) => (
        <div
          key={`bid-${i}`}
          className="relative grid grid-cols-3 px-2.5 py-1 border-b border-terminal-border text-xs"
        >
          {/* Background fill */}
          <div
            className="absolute inset-y-0 left-0 bg-up/[0.08] transition-all duration-300"
            style={{ width: `${(bid.quantity / maxQty) * 100}%` }}
          />
          <span className="relative text-up font-mono tabular-nums">
            {bid.quantity.toLocaleString('en-IN')}
          </span>
          <span className="relative text-center text-up font-mono tabular-nums">
            {formatPrice(bid.price)}
          </span>
          <span className="relative text-right text-txt-secondary font-mono tabular-nums">
            {bid.orders}
          </span>
        </div>
      ))}

      {/* Ask rows */}
      {asks.map((ask, i) => (
        <div
          key={`ask-${i}`}
          className="relative grid grid-cols-3 px-2.5 py-1 border-b border-terminal-border text-xs"
        >
          {/* Background fill */}
          <div
            className="absolute inset-y-0 left-0 bg-down/[0.08] transition-all duration-300"
            style={{ width: `${(ask.quantity / maxQty) * 100}%` }}
          />
          <span className="relative text-down font-mono tabular-nums">
            {ask.quantity.toLocaleString('en-IN')}
          </span>
          <span className="relative text-center text-down font-mono tabular-nums">
            {formatPrice(ask.price)}
          </span>
          <span className="relative text-right text-txt-secondary font-mono tabular-nums">
            {ask.orders}
          </span>
        </div>
      ))}
    </div>
  );
});
