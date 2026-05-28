import { z } from 'zod';

// ── Symbol format ──────────────────────────────────────────────
export type SymbolString = `${'NSE' | 'BSE'}:${string}`;

// ── Candle data ────────────────────────────────────────────────
export interface Candle {
  timestamp: number; // epoch seconds
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

// ── Live tick from WebSocket ───────────────────────────────────
export interface Tick {
  symbol: string;
  ltp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  prevClose: number;
  volume: number;
  change: number;
  changePercent: number;
  timestamp: number;
  bid: number;
  ask: number;
  totBuyQty: number;
  totSellQty: number;
}

// ── Market depth row ───────────────────────────────────────────
export interface DepthRow {
  price: number;
  quantity: number;
  orders: number;
}

export interface MarketDepthData {
  bids: DepthRow[];
  asks: DepthRow[];
  totBuyQty: number;
  totSellQty: number;
}

// ── Price alert ────────────────────────────────────────────────
export interface PriceAlert {
  id: string;
  symbol: string;
  type: 'above' | 'below';
  price: number;
  status: 'active' | 'triggered';
  createdAt: number;
  triggeredAt?: number;
  read?: boolean;
}

// ── Watchlist symbol info ──────────────────────────────────────
export interface WatchlistSymbolInfo {
  symbol: string;           // e.g. "NSE:RELIANCE-EQ"
  displayName: string;      // e.g. "RELIANCE"
  fullName: string;         // e.g. "Reliance Industries Ltd"
  exchange: 'NSE' | 'BSE';
  segment: string;
}

// ── Fyers API response schemas ─────────────────────────────────

export const FyersQuoteSchema = z.object({
  n: z.string(),                    // symbol name
  s: z.string(),                    // status
  v: z.object({
    ch: z.number(),                 // change
    chp: z.number(),                // change percent
    lp: z.number(),                 // last price
    spread: z.number().optional(),
    ask: z.number(),                // best ask
    bid: z.number(),                // best bid
    open_price: z.number(),         // open
    high_price: z.number(),         // high
    low_price: z.number(),          // low
    prev_close_price: z.number(),   // prev close
    volume: z.number(),             // volume
    short_name: z.string().optional(),
    exchange: z.string().optional(),
    description: z.string().optional(),
    original_name: z.string().optional(),
    tt: z.number().optional(),      // timestamp
    cmd: z.object({
      t: z.number().optional(),
      o: z.number().optional(),
      h: z.number().optional(),
      l: z.number().optional(),
      c: z.number().optional(),
      v: z.number().optional(),
      tf: z.string().optional(),
    }).optional(),
  }),
});

export const FyersQuotesResponseSchema = z.object({
  s: z.string(),
  code: z.number(),
  message: z.string(),
  d: z.array(FyersQuoteSchema),
});

export const FyersHistoryResponseSchema = z.object({
  s: z.string(),
  candles: z.array(z.tuple([
    z.number(), // timestamp
    z.number(), // open
    z.number(), // high
    z.number(), // low
    z.number(), // close
    z.number(), // volume
  ])),
});

export const FyersProfileSchema = z.object({
  s: z.string(),
  code: z.number(),
  message: z.string(),
  data: z.object({
    fy_id: z.string(),
    email_id: z.string(),
    name: z.string(),
    display_name: z.string().optional(),
    image: z.string().optional(),
    PAN: z.string().optional(),
    pin_change_date: z.string().optional(),
    pwd_change_date: z.string().optional(),
  }),
});

export const FyersFundsResponseSchema = z.object({
  s: z.string(),
  code: z.number(),
  message: z.string(),
  fund_limit: z.array(z.object({
    id: z.number(),
    title: z.string(),
    equityAmount: z.number(),
    commodityAmount: z.number(),
  })),
});

export const FyersTokenResponseSchema = z.object({
  s: z.string(),
  code: z.number(),
  message: z.string(),
  access_token: z.string(),
});

export const FyersDepthSchema = z.object({
  totBuyQty: z.number(),
  totSellQty: z.number(),
  bids: z.array(z.object({
    price: z.number(),
    quantity: z.number(),
    orders: z.number(),
  })),
  asks: z.array(z.object({
    price: z.number(),
    quantity: z.number(),
    orders: z.number(),
  })),
});

// ── Inferred types from Zod ────────────────────────────────────
export type FyersQuote = z.infer<typeof FyersQuoteSchema>;
export type FyersQuotesResponse = z.infer<typeof FyersQuotesResponseSchema>;
export type FyersHistoryResponse = z.infer<typeof FyersHistoryResponseSchema>;
export type FyersProfile = z.infer<typeof FyersProfileSchema>;
export type FyersFundsResponse = z.infer<typeof FyersFundsResponseSchema>;
export type FyersTokenResponse = z.infer<typeof FyersTokenResponseSchema>;

// ── Chart types ────────────────────────────────────────────────
export type ChartType = 'candle' | 'heikin-ashi' | 'line';
export type Resolution = '1' | '5' | '15' | '60' | 'D' | 'W';
export type IndicatorType = 'ema9' | 'ema21' | 'vwap' | 'bb' | 'rsi' | 'macd';

export interface IndicatorData {
  ema9?: number[];
  ema21?: number[];
  vwap?: number[];
  bb?: { upper: number[]; middle: number[]; lower: number[] };
  rsi?: number[];
  macd?: { macd: number[]; signal: number[]; histogram: number[] };
}

// ── WebSocket status ───────────────────────────────────────────
export type WSStatus = 'connected' | 'disconnected' | 'reconnecting';

// ── Screener row ───────────────────────────────────────────────
export interface ScreenerRow {
  symbol: string;
  displayName: string;
  exchange: string;
  ltp: number;
  change: number;
  changePercent: number;
  volume: number;
  pe: number | null;
  marketCap: number | null;
  high52w: number | null;
  low52w: number | null;
  rsi: number | null;
}

// ── Symbol master entry ────────────────────────────────────────
export interface SymbolMasterEntry {
  symbol: string;
  displayName: string;
  fullName: string;
  exchange: 'NSE' | 'BSE';
  segment: string;
  lotSize: number;
  isin: string;
}

// ── Custom Mathematical Chart Config ───────────────────────────
export interface CustomChartConfig {
  id: string;
  name: string;
  symbol: string;
  chartType: 'line' | 'bar';
  wO: number;
  wC: number;
  wH: number;
  wL: number;
  startDate?: string;  // persisted date range start (YYYY-MM-DD)
  endDate?: string;    // persisted date range end (YYYY-MM-DD)
}
