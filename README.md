# Stockk — Indian Stock Market Dashboard

A professional, real-time stock market dashboard for Indian NSE/BSE markets, powered by the Fyers API v3.

![Dashboard Preview](./fyers_stock_app_layout.html)

## ✨ Features

- **Live WebSocket Streaming** — Real-time price updates via Fyers WebSocket with auto-reconnect
- **Custom SVG Candlestick Chart** — Built from scratch, no charting library dependencies
  - Candle, Heikin-Ashi, and Line chart modes
  - Zoom (scroll wheel) and Pan (click-drag)
  - Interactive crosshair with OHLC tooltip
- **Technical Indicators** — EMA (9, 21), VWAP, Bollinger Bands, RSI, MACD
- **Market Depth** — Level 2 order book with bid/ask visualization
- **Watchlist** — Editable, persistent watchlist with sparklines
- **Screener** — Sortable table with 52-week range bars
- **Price Alerts** — Browser notification alerts on price thresholds
- **Dark/Light Theme** — Professional dark terminal and clean light mode
- **Keyboard Shortcuts** — Full keyboard navigation

## 🛠 Tech Stack

| Layer         | Technology                      |
| ------------- | ------------------------------- |
| Framework     | React 19 + TypeScript (strict)  |
| Bundler       | Vite                            |
| Styling       | Tailwind CSS v3                 |
| State         | Zustand                         |
| Data Fetching | TanStack Query v5               |
| Charts        | Custom SVG (no library)         |
| API           | Fyers API v3 (REST + WebSocket) |

## 🚀 Getting Started

### Prerequisites

1. **Node.js** v18+
2. **Fyers API Credentials** — Register at [myapi.fyers.in](https://myapi.fyers.in)
   - Create an app to get your **Client ID** (App ID)
   - Note your **Secret Key**
   - Set the redirect URL to `http://localhost:5173/callback`

### Setup

```bash
# Clone and install
cd stockk
npm install

# Configure environment
cp .env.example .env
# Edit .env with your Fyers credentials:
#   VITE_FYERS_CLIENT_ID=your-app-id
#   VITE_FYERS_SECRET=your-secret-key
#   VITE_FYERS_REDIRECT_URI=http://localhost:5173/callback

# Start development server
npm run dev
```

### Demo Mode

You can use the app without Fyers credentials by clicking **"Continue in Demo Mode"** on the login screen. Chart data will not load, but the UI is fully interactive.

## 📁 Project Structure

```
src/
├── api/              # Fyers REST client, OAuth, WebSocket wrapper
├── components/
│   ├── AuthGate.tsx  # OAuth login gate
│   ├── TopBar/       # Top bar + ticker tape
│   ├── Watchlist/    # Watchlist panel + symbol search
│   ├── Chart/        # SVG candlestick chart + indicators
│   ├── InfoPanel/    # Fundamentals, market depth, alerts
│   ├── Screener/     # Stock screener table
│   └── StatusBar.tsx # WebSocket status + market status
├── hooks/            # React Query wrappers, WebSocket hook
├── store/            # Zustand stores (ticks, watchlist, alerts, theme)
└── types/            # Zod schemas + TypeScript types
```

## ⌨️ Keyboard Shortcuts

| Key     | Action                                   |
| ------- | ---------------------------------------- |
| `/`     | Focus symbol search                      |
| `1`–`6` | Switch timeframe (1m, 5m, 15m, 1h, D, W) |
| `C`     | Candlestick chart                        |
| `L`     | Line chart                               |
| `H`     | Heikin-Ashi chart                        |
| `←` `→` | Pan chart left/right                     |

## 🏗 Build for Production

```bash
npm run build
npm run preview
```

## ⚠️ Security Note

This app stores API credentials client-side (in `.env` and `localStorage`). For production use, implement a backend proxy to handle the OAuth token exchange securely.

## 📄 License

MIT
