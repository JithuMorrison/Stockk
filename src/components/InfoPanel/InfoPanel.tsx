import { Fundamentals } from './Fundamentals';
import { MarketDepth } from './MarketDepth';
import { AlertsPanel } from './AlertsPanel';

interface InfoPanelProps {
  symbol: string;
}

export function InfoPanel({ symbol }: InfoPanelProps) {
  return (
    <div className="flex flex-col h-full border-l border-terminal-border bg-terminal-panel overflow-y-auto scrollbar-thin">
      <Fundamentals symbol={symbol} />
      <MarketDepth symbol={symbol} />
      <AlertsPanel symbol={symbol} />
    </div>
  );
}
