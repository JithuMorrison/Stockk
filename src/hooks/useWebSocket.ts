import { useEffect, useRef, useState } from 'react';
import { fyersWS } from '@/api/websocket';
import { useTickStore } from '@/store/tickStore';
import { useAlertStore } from '@/store/alertStore';
import type { WSStatus } from '@/types/fyers';

interface UseWebSocketReturn {
  status: WSStatus;
  messagesPerSec: number;
}

export function useWebSocket(symbols: string[]): UseWebSocketReturn {
  const [status, setStatus] = useState<WSStatus>('disconnected');
  const [messagesPerSec, setMessagesPerSec] = useState(0);
  const prevSymbolsRef = useRef<string[]>([]);
  const updateTick = useTickStore((s) => s.updateTick);
  const checkAlerts = useAlertStore((s) => s.checkAlerts);

  // Connect on mount, disconnect on unmount
  useEffect(() => {
    fyersWS.connect();

    const unsubStatus = fyersWS.onStatus((s) => setStatus(s));
    const unsubTick = fyersWS.onTick((symbol, tick) => {
      updateTick(symbol, tick);
      checkAlerts(symbol, tick.ltp);
    });

    const interval = setInterval(() => {
      setMessagesPerSec(fyersWS.getMessagesPerSec());
    }, 1000);

    return () => {
      unsubStatus();
      unsubTick();
      clearInterval(interval);
      fyersWS.disconnect();
    };
  }, [updateTick, checkAlerts]);

  // Subscribe/unsubscribe to symbols
  useEffect(() => {
    const prev = prevSymbolsRef.current;
    const toUnsubscribe = prev.filter(s => !symbols.includes(s));
    const toSubscribe = symbols.filter(s => !prev.includes(s));

    if (toUnsubscribe.length > 0) {
      fyersWS.unsubscribe(toUnsubscribe);
    }
    if (toSubscribe.length > 0) {
      fyersWS.subscribe(toSubscribe);
    }

    prevSymbolsRef.current = symbols;
  }, [symbols]);

  return { status, messagesPerSec };
}
