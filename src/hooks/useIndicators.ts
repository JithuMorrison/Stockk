import { useMemo } from 'react';
import type { Candle, IndicatorData, IndicatorType } from '@/types/fyers';
import { calcEMA, calcVWAP, calcBollingerBands, calcRSI, calcMACD } from '@/components/Chart/chartMath';

export function useIndicators(
  candles: Candle[],
  activeIndicators: Set<IndicatorType>
): IndicatorData {
  return useMemo(() => {
    if (!candles || candles.length === 0) return {};

    const closes = candles.map(c => c.close);
    const data: IndicatorData = {};

    if (activeIndicators.has('ema9')) {
      data.ema9 = calcEMA(closes, 9);
    }

    if (activeIndicators.has('ema21')) {
      data.ema21 = calcEMA(closes, 21);
    }

    if (activeIndicators.has('vwap')) {
      data.vwap = calcVWAP(candles);
    }

    if (activeIndicators.has('bb')) {
      data.bb = calcBollingerBands(closes, 20, 2);
    }

    if (activeIndicators.has('rsi')) {
      data.rsi = calcRSI(closes, 14);
    }

    if (activeIndicators.has('macd')) {
      data.macd = calcMACD(closes, 12, 26, 9);
    }

    return data;
  }, [candles, activeIndicators]);
}
