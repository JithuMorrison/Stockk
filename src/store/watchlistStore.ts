import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface WatchlistState {
  symbols: string[];
  selectedSymbol: string;
  addSymbol: (symbol: string) => void;
  removeSymbol: (symbol: string) => void;
  selectSymbol: (symbol: string) => void;
  reorderSymbols: (symbols: string[]) => void;
}

const DEFAULT_WATCHLIST = [
  'NSE:RELIANCE-EQ',
  'NSE:TCS-EQ',
  'NSE:INFY-EQ',
  'NSE:HDFCBANK-EQ',
  'NSE:WIPRO-EQ',
  'NSE:BAJFINANCE-EQ',
  'NSE:SUNPHARMA-EQ',
  'NSE:TMCV-EQ',
  'NSE:TAJGVK-EQ',
];

export const useWatchlistStore = create<WatchlistState>()(
  persist(
    (set) => ({
      symbols: DEFAULT_WATCHLIST,
      selectedSymbol: DEFAULT_WATCHLIST[0],

      addSymbol: (symbol) =>
        set((state) => {
          if (state.symbols.includes(symbol)) return state;
          return { symbols: [...state.symbols, symbol] };
        }),

      removeSymbol: (symbol) =>
        set((state) => {
          const newSymbols = state.symbols.filter(s => s !== symbol);
          const newSelected = state.selectedSymbol === symbol
            ? (newSymbols[0] || '')
            : state.selectedSymbol;
          return { symbols: newSymbols, selectedSymbol: newSelected };
        }),

      selectSymbol: (symbol) =>
        set({ selectedSymbol: symbol }),

      reorderSymbols: (symbols) =>
        set({ symbols }),
    }),
    {
      name: 'fyers-watchlist',
    }
  )
);
