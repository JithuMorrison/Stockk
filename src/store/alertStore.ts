import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { PriceAlert } from '@/types/fyers';

interface AlertState {
  alerts: PriceAlert[];
  addAlert: (alert: Omit<PriceAlert, 'id' | 'status' | 'createdAt'>) => void;
  removeAlert: (id: string) => void;
  checkAlerts: (symbol: string, price: number) => void;
  markAlertsAsRead: () => void;
}

export const useAlertStore = create<AlertState>()(
  persist(
    (set, get) => ({
      alerts: [],

      addAlert: (alert) =>
        set((state) => ({
          alerts: [
            ...state.alerts,
            {
              ...alert,
              id: `alert-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
              status: 'active' as const,
              createdAt: Date.now(),
            },
          ],
        })),

      removeAlert: (id) =>
        set((state) => ({
          alerts: state.alerts.filter(a => a.id !== id),
        })),

      checkAlerts: (symbol, price) => {
        const { alerts } = get();
        const updatedAlerts = alerts.map(alert => {
          if (alert.symbol !== symbol || alert.status !== 'active') return alert;

          const triggered =
            (alert.type === 'above' && price >= alert.price) ||
            (alert.type === 'below' && price <= alert.price);

          if (triggered) {
            // Fire browser notification
            triggerNotification(symbol, alert);
            return { ...alert, status: 'triggered' as const, triggeredAt: Date.now(), read: false };
          }
          return alert;
        });

        const hasChanged = updatedAlerts.some((a, i) => a !== alerts[i]);
        if (hasChanged) {
          set({ alerts: updatedAlerts });
        }
      },

      markAlertsAsRead: () => {
        set((state) => ({
          alerts: state.alerts.map(a => 
            a.status === 'triggered' && !a.read ? { ...a, read: true } : a
          )
        }));
      },
    }),
    {
      name: 'fyers-alerts',
    }
  )
);

function triggerNotification(symbol: string, alert: PriceAlert): void {
  if (!('Notification' in window)) return;

  if (Notification.permission === 'granted') {
    new Notification(`Price Alert: ${symbol}`, {
      body: `Price crossed ${alert.type === 'above' ? 'above' : 'below'} ₹${alert.price.toLocaleString('en-IN')}`,
      icon: '/favicon.svg',
      tag: alert.id,
    });
  } else if (Notification.permission !== 'denied') {
    Notification.requestPermission().then(perm => {
      if (perm === 'granted') {
        new Notification(`Price Alert: ${symbol}`, {
          body: `Price crossed ${alert.type === 'above' ? 'above' : 'below'} ₹${alert.price.toLocaleString('en-IN')}`,
          icon: '/favicon.svg',
          tag: alert.id,
        });
      }
    });
  }
}
