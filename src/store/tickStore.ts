import { create } from 'zustand';
import type { Tick, MarketDepthData } from '@/types/fyers';

interface TickState {
  ticks: Record<string, Tick>;
  tickHistory: Record<string, number[]>;
  depth: Record<string, MarketDepthData>;
  hasNewData: boolean;

  updateTick: (symbol: string, tick: Tick) => void;
  updateDepth: (symbol: string, depth: MarketDepthData) => void;
  setHasNewData: (val: boolean) => void;
}

const MAX_HISTORY = 20;
const EMPTY_ARRAY: number[] = [];

export const useTickStore = create<TickState>()((set) => ({
  ticks: {},
  tickHistory: {},
  depth: {},
  hasNewData: false,

  updateTick: (symbol, tick) =>
    set((state) => {
      const prevHistory = state.tickHistory[symbol] || [];
      const newHistory = [...prevHistory, tick.ltp].slice(-MAX_HISTORY);

      return {
        ticks: { ...state.ticks, [symbol]: tick },
        tickHistory: { ...state.tickHistory, [symbol]: newHistory },
        hasNewData: true, // Mark that new tick data has been loaded
      };
    }),

  updateDepth: (symbol, depth) =>
    set((state) => ({
      depth: { ...state.depth, [symbol]: depth },
    })),

  setHasNewData: (val) => set({ hasNewData: val }),
}));

/**
 * Hook: get a single tick for a symbol.
 * Uses a stable selector function per symbol.
 */
export function useSymbolTick(symbol: string): Tick | undefined {
  return useTickStore((state) => state.ticks[symbol]);
}

/**
 * Hook: get tick history for sparkline.
 * Returns stable empty array when no history exists.
 */
export function useSymbolTickHistory(symbol: string): number[] {
  return useTickStore((state) => state.tickHistory[symbol] || EMPTY_ARRAY);
}

/**
 * Hook: get depth data for a symbol.
 */
export function useSymbolDepth(symbol: string): MarketDepthData | undefined {
  return useTickStore((state) => state.depth[symbol]);
}
