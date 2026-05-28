import type { Tick, WSStatus } from '@/types/fyers';

type TickHandler = (symbol: string, tick: Tick) => void;
type StatusHandler = (status: WSStatus) => void;

const WS_URL = 'ws://127.0.0.1:8001/ws';

export class FyersWebSocket {
  private ws: WebSocket | null = null;
  private reconnectAttempts = 0;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private subscribedSymbols: Set<string> = new Set();
  private status: WSStatus = 'disconnected';
  private messageCount = 0;
  private messageCountPerSec = 0;
  private messageCountTimer: ReturnType<typeof setInterval> | null = null;

  // Event handlers
  private tickHandlers: TickHandler[] = [];
  private statusHandlers: StatusHandler[] = [];

  onTick(handler: TickHandler): () => void {
    this.tickHandlers.push(handler);
    return () => {
      this.tickHandlers = this.tickHandlers.filter((h) => h !== handler);
    };
  }

  onStatus(handler: StatusHandler): () => void {
    this.statusHandlers.push(handler);
    return () => {
      this.statusHandlers = this.statusHandlers.filter((h) => h !== handler);
    };
  }

  getStatus(): WSStatus {
    return this.status;
  }

  getMessagesPerSec(): number {
    return this.messageCountPerSec;
  }

  connect(): void {
    this.setStatus('reconnecting');

    try {
      this.ws = new WebSocket(WS_URL);

      this.ws.onopen = () => {
        console.log('[WS] Connected to Python Backend');
        this.reconnectAttempts = 0;
        this.setStatus('connected');
        this.startMessageCounter();

        if (this.subscribedSymbols.size > 0) {
          this.sendSubscription(Array.from(this.subscribedSymbols));
        }
      };

      this.ws.onmessage = (event) => {
        this.messageCount++;
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'ticks' && Array.isArray(data.data)) {
            data.data.forEach((tick: Tick) => {
              this.tickHandlers.forEach((h) => h(tick.symbol, tick));
            });
          }
        } catch (err) {
          console.warn('[WS] Parse error:', err);
        }
      };

      this.ws.onerror = (error) => {
        console.error('[WS] Error:', error);
      };

      this.ws.onclose = () => {
        console.log('[WS] Closed');
        this.setStatus('disconnected');
        this.scheduleReconnect();
      };
    } catch (err) {
      console.error('[WS] Connection failed:', err);
      this.scheduleReconnect();
    }
  }

  disconnect(): void {
    this.stopMessageCounter();

    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    if (this.ws) {
      this.ws.onclose = null;
      this.ws.close(1000, 'Client disconnect');
      this.ws = null;
    }

    this.setStatus('disconnected');
  }

  subscribe(symbols: string[]): void {
    symbols.forEach((s) => this.subscribedSymbols.add(s));
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.sendSubscription(symbols);
    }
  }

  unsubscribe(symbols: string[]): void {
    symbols.forEach((s) => this.subscribedSymbols.delete(s));
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      const msg = JSON.stringify({
        action: 'unsubscribe',
        symbols,
      });
      this.ws.send(msg);
    }
  }

  // ── Private methods ─────────────────────────────────────────

  private setStatus(status: WSStatus): void {
    this.status = status;
    this.statusHandlers.forEach((h) => h(status));
  }

  private sendSubscription(symbols: string[]): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    const msg = JSON.stringify({
      action: 'subscribe',
      symbols,
    });
    this.ws.send(msg);
  }

  private scheduleReconnect(): void {
    this.reconnectAttempts++;
    const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts - 1), 10000);

    this.setStatus('reconnecting');
    this.reconnectTimer = setTimeout(() => {
      this.connect();
    }, delay);
  }

  private startMessageCounter(): void {
    this.stopMessageCounter();
    let lastCount = this.messageCount;
    this.messageCountTimer = setInterval(() => {
      this.messageCountPerSec = this.messageCount - lastCount;
      lastCount = this.messageCount;
    }, 1000);
  }

  private stopMessageCounter(): void {
    if (this.messageCountTimer) {
      clearInterval(this.messageCountTimer);
      this.messageCountTimer = null;
    }
  }
}

export const fyersWS = new FyersWebSocket();
