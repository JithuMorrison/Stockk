import { useQuery } from '@tanstack/react-query';
import { fetchQuotes } from '@/api/fyers';
import type { FyersQuotesResponse } from '@/types/fyers';

interface UseFyersQuotesOptions {
  symbols: string[];
  enabled?: boolean;
  pollInterval?: number;
}

export function useFyersQuotes({
  symbols,
  enabled = true,
  pollInterval = 5000,
}: UseFyersQuotesOptions) {
  return useQuery<FyersQuotesResponse>({
    queryKey: ['quotes', symbols.join(',')],
    queryFn: () => fetchQuotes(symbols),
    enabled: enabled && symbols.length > 0,
    staleTime: 2000,
    refetchInterval: pollInterval,
    retry: 1,
  });
}
