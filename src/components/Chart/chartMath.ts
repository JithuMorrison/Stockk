import type { Candle } from '@/types/fyers';

// ── EMA (Exponential Moving Average) ─────────────────────────
export function calcEMA(data: number[], period: number): number[] {
  if (data.length === 0) return [];
  const result: number[] = new Array(data.length).fill(NaN);
  const multiplier = 2 / (period + 1);

  // Start with SMA for the first `period` values
  let sum = 0;
  for (let i = 0; i < Math.min(period, data.length); i++) {
    sum += data[i];
  }

  if (data.length < period) return result;

  result[period - 1] = sum / period;

  for (let i = period; i < data.length; i++) {
    result[i] = (data[i] - result[i - 1]) * multiplier + result[i - 1];
  }

  return result;
}

// ── SMA (Simple Moving Average) ──────────────────────────────
export function calcSMA(data: number[], period: number): number[] {
  if (data.length === 0) return [];
  const result: number[] = new Array(data.length).fill(NaN);

  let sum = 0;
  for (let i = 0; i < data.length; i++) {
    sum += data[i];
    if (i >= period) {
      sum -= data[i - period];
    }
    if (i >= period - 1) {
      result[i] = sum / period;
    }
  }

  return result;
}

// ── VWAP (Volume-Weighted Average Price) ─────────────────────
export function calcVWAP(candles: Candle[]): number[] {
  if (candles.length === 0) return [];
  const result: number[] = [];

  let cumulativeTPV = 0; // TP * Volume
  let cumulativeVolume = 0;
  let currentDay = -1;

  for (const candle of candles) {
    const day = new Date(candle.timestamp * 1000).getDate();

    // Reset on new day (intraday VWAP)
    if (day !== currentDay) {
      cumulativeTPV = 0;
      cumulativeVolume = 0;
      currentDay = day;
    }

    const typicalPrice = (candle.high + candle.low + candle.close) / 3;
    cumulativeTPV += typicalPrice * candle.volume;
    cumulativeVolume += candle.volume;

    result.push(cumulativeVolume > 0 ? cumulativeTPV / cumulativeVolume : typicalPrice);
  }

  return result;
}

// ── Bollinger Bands ──────────────────────────────────────────
export function calcBollingerBands(
  data: number[],
  period: number = 20,
  stdDevMultiplier: number = 2
): { upper: number[]; middle: number[]; lower: number[] } {
  const middle = calcSMA(data, period);
  const upper: number[] = new Array(data.length).fill(NaN);
  const lower: number[] = new Array(data.length).fill(NaN);

  for (let i = period - 1; i < data.length; i++) {
    const slice = data.slice(i - period + 1, i + 1);
    const mean = middle[i];
    const variance = slice.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / period;
    const stdDev = Math.sqrt(variance);

    upper[i] = mean + stdDevMultiplier * stdDev;
    lower[i] = mean - stdDevMultiplier * stdDev;
  }

  return { upper, middle, lower };
}

// ── RSI (Relative Strength Index) ────────────────────────────
export function calcRSI(data: number[], period: number = 14): number[] {
  if (data.length < period + 1) return new Array(data.length).fill(NaN);

  const result: number[] = new Array(data.length).fill(NaN);
  const gains: number[] = [];
  const losses: number[] = [];

  // Calculate initial gains and losses
  for (let i = 1; i <= period; i++) {
    const change = data[i] - data[i - 1];
    gains.push(change > 0 ? change : 0);
    losses.push(change < 0 ? -change : 0);
  }

  let avgGain = gains.reduce((a, b) => a + b, 0) / period;
  let avgLoss = losses.reduce((a, b) => a + b, 0) / period;

  // First RSI value
  if (avgLoss === 0) {
    result[period] = 100;
  } else {
    const rs = avgGain / avgLoss;
    result[period] = 100 - 100 / (1 + rs);
  }

  // Subsequent values using smoothed averages
  for (let i = period + 1; i < data.length; i++) {
    const change = data[i] - data[i - 1];
    const gain = change > 0 ? change : 0;
    const loss = change < 0 ? -change : 0;

    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;

    if (avgLoss === 0) {
      result[i] = 100;
    } else {
      const rs = avgGain / avgLoss;
      result[i] = 100 - 100 / (1 + rs);
    }
  }

  return result;
}

// ── MACD (Moving Average Convergence Divergence) ─────────────
export function calcMACD(
  data: number[],
  fastPeriod: number = 12,
  slowPeriod: number = 26,
  signalPeriod: number = 9
): { macd: number[]; signal: number[]; histogram: number[] } {
  const fastEMA = calcEMA(data, fastPeriod);
  const slowEMA = calcEMA(data, slowPeriod);

  // MACD line = fast EMA - slow EMA
  const macdLine: number[] = data.map((_, i) => {
    if (isNaN(fastEMA[i]) || isNaN(slowEMA[i])) return NaN;
    return fastEMA[i] - slowEMA[i];
  });

  // Signal line = EMA of MACD line
  const validMacd = macdLine.filter(v => !isNaN(v));
  const signalRaw = calcEMA(validMacd, signalPeriod);

  // Map signal back to full array
  const signal: number[] = new Array(data.length).fill(NaN);
  let validIdx = 0;
  for (let i = 0; i < data.length; i++) {
    if (!isNaN(macdLine[i])) {
      signal[i] = signalRaw[validIdx] || NaN;
      validIdx++;
    }
  }

  // Histogram = MACD - Signal
  const histogram: number[] = data.map((_, i) => {
    if (isNaN(macdLine[i]) || isNaN(signal[i])) return NaN;
    return macdLine[i] - signal[i];
  });

  return { macd: macdLine, signal, histogram };
}

// ── Heikin-Ashi transformation ───────────────────────────────
export function toHeikinAshi(candles: Candle[]): Candle[] {
  if (candles.length === 0) return [];

  const result: Candle[] = [];

  for (let i = 0; i < candles.length; i++) {
    const c = candles[i];
    const prev = i > 0 ? result[i - 1] : c;

    const haClose = (c.open + c.high + c.low + c.close) / 4;
    const haOpen = (prev.open + prev.close) / 2;
    const haHigh = Math.max(c.high, haOpen, haClose);
    const haLow = Math.min(c.low, haOpen, haClose);

    result.push({
      timestamp: c.timestamp,
      open: haOpen,
      high: haHigh,
      low: haLow,
      close: haClose,
      volume: c.volume,
    });
  }

  return result;
}

// ── Formatting utilities ─────────────────────────────────────

/**
 * Format volume in Indian notation: L (lakhs), Cr (crores).
 */
export function formatVolume(vol: number): string {
  if (vol >= 1_00_00_000) {
    return `${(vol / 1_00_00_000).toFixed(1)}Cr`;
  }
  if (vol >= 1_00_000) {
    return `${(vol / 1_00_000).toFixed(1)}L`;
  }
  if (vol >= 1_000) {
    return `${(vol / 1_000).toFixed(1)}K`;
  }
  return vol.toFixed(0);
}

/**
 * Format price in INR with commas.
 */
export function formatPrice(price: number): string {
  if (price === 0 || isNaN(price)) return '—';
  return price.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/**
 * Format price with rupee symbol.
 */
export function formatPriceINR(price: number): string {
  if (price === 0 || isNaN(price)) return '—';
  return `₹${formatPrice(price)}`;
}

/**
 * Format change percentage.
 */
export function formatChangePercent(pct: number): string {
  const sign = pct >= 0 ? '+' : '';
  return `${sign}${pct.toFixed(2)}%`;
}

/**
 * Format market cap in Indian notation.
 */
export function formatMarketCap(value: number): string {
  if (value >= 1_00_00_00_00_000) {
    return `₹${(value / 1_00_00_00_00_000).toFixed(1)}L Cr`;
  }
  if (value >= 1_00_00_00_000) {
    return `₹${(value / 1_00_00_00_000).toFixed(0)} Cr`;
  }
  return `₹${(value / 1_00_00_000).toFixed(0)} L`;
}

/**
 * Extract display name from Fyers symbol string.
 * "NSE:RELIANCE-EQ" → "RELIANCE"
 */
export function extractDisplayName(symbol: string): string {
  const parts = symbol.split(':');
  const name = parts.length > 1 ? parts[1] : parts[0];
  return name.replace(/-EQ$|-INDEX$|-FUT$/, '');
}

/**
 * Extract exchange from Fyers symbol string.
 */
export function extractExchange(symbol: string): string {
  return symbol.split(':')[0] || 'NSE';
}
