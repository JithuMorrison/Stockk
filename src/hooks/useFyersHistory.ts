import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { fetchHistory, getDateRange } from '@/api/fyers';
import type { Candle, Resolution } from '@/types/fyers';

interface UseFyersHistoryOptions {
  symbol: string;
  resolution: Resolution;
  enabled?: boolean;
  startDate?: string;
  endDate?: string;
}

export function useFyersHistory({
  symbol,
  resolution,
  enabled = true,
  startDate,
  endDate,
}: UseFyersHistoryOptions) {
  const { from, to } = getDateRange(resolution);

  // Convert numbers to stable YYYY-MM-DD strings for cache key stability
  const startStr = useMemo(() => {
    if (startDate) return startDate;
    return new Date(from * 1000).toISOString().split('T')[0];
  }, [startDate, from]);

  const endStr = useMemo(() => {
    if (endDate) return endDate;
    return new Date(to * 1000).toISOString().split('T')[0];
  }, [endDate, to]);

  return useQuery<Candle[]>({
    queryKey: ['history', symbol, resolution, startStr, endStr],
    queryFn: () => fetchHistory(symbol, resolution, startStr, endStr),
    enabled: enabled && !!symbol,
    staleTime: resolution === 'D' || resolution === 'W' ? 5 * 60 * 1000 : 30 * 1000,
    retry: 2,
  });
}
