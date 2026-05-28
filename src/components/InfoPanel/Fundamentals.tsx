import { useQuery } from '@tanstack/react-query';
import { fetchFundamentals } from '@/api/fyers';

interface FundamentalsProps {
  symbol: string;
}

const DEFAULT_METRICS = [
  'Market Cap',
  'P/E Ratio',
  'EPS (TTM)',
  'P/B Ratio',
  'Div Yield',
  'ROE',
  'Debt/Equity',
  'Beta',
  'Face Value',
  'Book Value',
];

export function Fundamentals({ symbol }: FundamentalsProps) {
  const { data: metricsData = {}, isLoading } = useQuery<Record<string, string>>({
    queryKey: ['fundamentals', symbol],
    queryFn: () => fetchFundamentals(symbol),
    staleTime: 60 * 60 * 1000, // 1 hour cache
    enabled: !!symbol,
  });

  return (
    <div>
      <div className="px-2.5 py-2 border-b border-terminal-border">
        <span className="text-2xs font-medium text-txt-tertiary uppercase tracking-widest">
          Fundamentals
        </span>
      </div>

      {isLoading ? (
        <div className="p-4 space-y-3">
          {DEFAULT_METRICS.slice(0, 8).map((metric) => (
            <div key={metric} className="flex justify-between items-center animate-pulse py-1">
              <div className="h-3 w-16 bg-terminal-border/20 rounded" />
              <div className="h-3 w-12 bg-terminal-border/20 rounded" />
            </div>
          ))}
        </div>
      ) : (
        DEFAULT_METRICS.map((metric) => (
          <div
            key={metric}
            className="flex items-center justify-between px-2.5 py-1.5 border-b border-terminal-border
                       hover:bg-terminal-card/50 transition-colors"
          >
            <span className="text-xs text-txt-secondary">{metric}</span>
            <span className="text-xs font-mono font-medium text-txt-primary tabular-nums">
              {metricsData[metric] || '—'}
            </span>
          </div>
        ))
      )}
    </div>
  );
}
