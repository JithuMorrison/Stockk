import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import type { WSStatus } from '@/types/fyers';
import { getApiCallCount } from '@/api/fyers';

interface StatusBarProps {
  wsStatus: WSStatus;
  messagesPerSec: number;
}

function getMarketStatus(): string {
  const now = new Date();
  const hours = now.getHours();
  const minutes = now.getMinutes();
  const time = hours * 60 + minutes;
  const day = now.getDay();

  // Weekend
  if (day === 0 || day === 6) return 'Holiday';

  // Pre-market: 9:00 - 9:15
  if (time >= 540 && time < 555) return 'Pre-open';

  // Market hours: 9:15 - 15:30
  if (time >= 555 && time < 930) return 'Market Open';

  // Post-close: 15:30 - 16:00
  if (time >= 930 && time < 960) return 'Post-close';

  return 'Market Closed';
}

export function StatusBar({ wsStatus, messagesPerSec }: StatusBarProps) {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const interval = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  const statusDotClass = {
    connected: 'bg-up animate-pulse-live',
    reconnecting: 'bg-amber-500 animate-pulse',
    disconnected: 'bg-down',
  }[wsStatus];

  const statusLabel = {
    connected: 'Connected',
    reconnecting: 'Reconnecting…',
    disconnected: 'Disconnected',
  }[wsStatus];

  const marketStatus = getMarketStatus();
  const apiCalls = getApiCallCount();

  return (
    <div className="flex items-center justify-between px-3 py-1 border-t border-terminal-border bg-terminal-panel">
      {/* Left: WS status */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-1.5">
          <span className={`w-1.5 h-1.5 rounded-full ${statusDotClass}`} />
          <span className="text-2xs text-txt-tertiary">
            WebSocket {statusLabel} · Fyers API v3
          </span>
        </div>
        <span className="text-2xs text-txt-tertiary font-mono tabular-nums">
          {messagesPerSec.toLocaleString()} msgs/sec
        </span>
      </div>

      {/* Right: Market status + time */}
      <div className="flex items-center gap-4">
        <span className={`text-2xs font-medium ${
          marketStatus === 'Market Open' ? 'text-up' :
          marketStatus === 'Pre-open' ? 'text-amber-500' :
          'text-txt-tertiary'
        }`}>
          {marketStatus}
        </span>
        <span className="text-2xs text-txt-tertiary font-mono tabular-nums">
          {format(time, 'HH:mm:ss')} IST
        </span>
        <span className="text-2xs text-txt-tertiary">
          {format(time, 'd MMM yyyy')}
        </span>
        <span className="text-2xs text-txt-tertiary font-mono tabular-nums">
          API: {apiCalls.toLocaleString()} / 100,000
        </span>
      </div>
    </div>
  );
}
