import { useState } from 'react';
import { useAlertStore } from '@/store/alertStore';
import { formatPriceINR, extractDisplayName } from '@/components/Chart/chartMath';

interface AlertsPanelProps {
  symbol: string;
}

export function AlertsPanel({ symbol }: AlertsPanelProps) {
  const allAlerts = useAlertStore((s) => s.alerts);
  const alerts = allAlerts.filter((a) => a.symbol === symbol);
  const addAlert = useAlertStore((s) => s.addAlert);
  const removeAlert = useAlertStore((s) => s.removeAlert);
  const [showForm, setShowForm] = useState(false);
  const [alertType, setAlertType] = useState<'above' | 'below'>('above');
  const [alertPrice, setAlertPrice] = useState('');

  const handleAddAlert = () => {
    const price = parseFloat(alertPrice);
    if (isNaN(price) || price <= 0) return;

    addAlert({
      symbol,
      type: alertType,
      price,
    });

    setAlertPrice('');
    setShowForm(false);
  };

  return (
    <div>
      <div className="px-2.5 py-2 border-b border-terminal-border">
        <span className="text-2xs font-medium text-txt-tertiary uppercase tracking-widest">
          Price Alerts
        </span>
      </div>

      {/* Alert list */}
      <div className="px-2.5 py-1">
        {alerts.length === 0 ? (
          <p className="text-2xs text-txt-tertiary py-2 text-center">No alerts set</p>
        ) : (
          alerts.map((alert) => (
            <div
              key={alert.id}
              className="flex items-center justify-between py-1.5 border-b border-terminal-border last:border-b-0"
            >
              <div className="flex items-center gap-2">
                <span className="text-xs text-txt-secondary">
                  {alert.type === 'above' ? 'Above' : 'Below'} {formatPriceINR(alert.price)}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`text-2xs px-1.5 py-0.5 rounded-full font-medium ${
                    alert.status === 'active'
                      ? 'bg-up-bg text-up'
                      : 'bg-accent-blue-bg text-accent-blue'
                  }`}
                >
                  {alert.status === 'active' ? 'Active' : 'Triggered'}
                </span>
                <button
                  onClick={() => removeAlert(alert.id)}
                  className="text-txt-tertiary hover:text-down text-xs transition-colors"
                >
                  ×
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add alert form */}
      {showForm ? (
        <div className="px-2.5 py-2 border-t border-terminal-border space-y-2">
          <div className="flex items-center gap-1">
            <button
              onClick={() => setAlertType('above')}
              className={`flex-1 py-1 text-2xs rounded-md transition-all ${
                alertType === 'above'
                  ? 'bg-up-bg text-up font-medium'
                  : 'bg-terminal-card text-txt-secondary'
              }`}
            >
              Above ▲
            </button>
            <button
              onClick={() => setAlertType('below')}
              className={`flex-1 py-1 text-2xs rounded-md transition-all ${
                alertType === 'below'
                  ? 'bg-down-bg text-down font-medium'
                  : 'bg-terminal-card text-txt-secondary'
              }`}
            >
              Below ▼
            </button>
          </div>
          <input
            type="number"
            value={alertPrice}
            onChange={(e) => setAlertPrice(e.target.value)}
            placeholder="Enter price..."
            className="w-full px-2 py-1.5 bg-terminal-card border border-terminal-border rounded-md text-xs
                       text-txt-primary font-mono placeholder:text-txt-tertiary outline-none
                       focus:border-accent-blue transition-colors"
            onKeyDown={(e) => e.key === 'Enter' && handleAddAlert()}
            autoFocus
          />
          <div className="flex items-center gap-1">
            <button
              onClick={handleAddAlert}
              className="flex-1 py-1.5 bg-accent-blue text-white text-2xs font-medium rounded-md
                         hover:bg-accent-blue/90 transition-colors"
            >
              Set Alert
            </button>
            <button
              onClick={() => setShowForm(false)}
              className="px-3 py-1.5 bg-terminal-card text-txt-secondary text-2xs rounded-md
                         hover:bg-terminal-card-hover transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className="px-2.5 py-2">
          <button
            onClick={() => setShowForm(true)}
            className="w-full py-1.5 text-2xs text-txt-secondary border border-terminal-border rounded-lg
                       hover:bg-terminal-card hover:text-txt-primary transition-all duration-200"
          >
            + Set alert
          </button>
        </div>
      )}
    </div>
  );
}
