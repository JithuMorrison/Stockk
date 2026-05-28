import asyncio
import json
import time
from typing import Dict, Set, List
import yfinance as yf
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
import threading
import requests

session = requests.Session()
session.headers.update({
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
})

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []
        self.client_subscriptions: Dict[WebSocket, Set[str]] = {}

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)
        self.client_subscriptions[websocket] = set()

    def disconnect(self, websocket: WebSocket):
        self.active_connections.remove(websocket)
        if websocket in self.client_subscriptions:
            del self.client_subscriptions[websocket]

    def subscribe(self, websocket: WebSocket, symbols: List[str]):
        self.client_subscriptions[websocket].update(symbols)

    def unsubscribe(self, websocket: WebSocket, symbols: List[str]):
        for symbol in symbols:
            self.client_subscriptions[websocket].discard(symbol)

    def get_all_subscribed_symbols(self) -> Set[str]:
        all_symbols = set()
        for symbols in self.client_subscriptions.values():
            all_symbols.update(symbols)
        return all_symbols

manager = ConnectionManager()

def to_yahoo_symbol(fyers_symbol: str) -> str:
    # Mappings for common indices
    indices = {
        "NSE:NIFTY50-INDEX": "^NSEI",
        "BSE:SENSEX-INDEX": "^BSESN",
        "NSE:NIFTYBANK-INDEX": "^NSEBANK",
        "NSE:NIFTYIT-INDEX": "^CNXIT",
        "NSE:USDINR-INDEX": "INR=X",
        "NSE:NIFTY 50-INDEX": "^NSEI",
        "NSE:NIFTY BANK-INDEX": "^NSEBANK",
        "NSE:NIFTY IT-INDEX": "^CNXIT"
    }
    if fyers_symbol in indices:
        return indices[fyers_symbol]
        
    parts = fyers_symbol.split(":")
    if len(parts) != 2: return fyers_symbol
    exchange = parts[0]
    symbol_part = parts[1].split("-")[0]
    
    if exchange == "NSE": return f"{symbol_part}.NS"
    if exchange == "BSE": return f"{symbol_part}.BO"
    return symbol_part

def convert_resolution(res: str) -> tuple:
    mapping = {
        '1': ('1m', '5d'),
        '5': ('5m', '1mo'),
        '15': ('15m', '1mo'),
        '60': ('60m', '3mo'),
        'D': ('1d', '2y'),
        'W': ('1wk', '5y')
    }
    return mapping.get(res, ('1d', '1y'))

@app.get("/api/history")
async def get_history(symbol: str, resolution: str, start: str = None, end: str = None):
    interval, period = convert_resolution(resolution)
    try:
        def fetch():
            yf_symbol = to_yahoo_symbol(symbol)
            ticker = yf.Ticker(yf_symbol)
            if start and end:
                return ticker.history(start=start, end=end, interval=interval)
            return ticker.history(period=period, interval=interval)
        
        df = await asyncio.to_thread(fetch)
        
        candles = []
        for index, row in df.iterrows():
            candles.append({
                "timestamp": int(index.timestamp()),
                "open": float(row['Open']),
                "high": float(row['High']),
                "low": float(row['Low']),
                "close": float(row['Close']),
                "volume": int(row['Volume'])
            })
        return {"s": "ok", "candles": candles}
    except Exception as e:
        return {"s": "error", "message": str(e)}

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            data = await websocket.receive_text()
            try:
                msg = json.loads(data)
                action = msg.get("action")
                symbols = msg.get("symbols", [])
                
                if action == "subscribe":
                    manager.subscribe(websocket, symbols)
                    # Fetch and send quote ticks immediately so the UI reflects data instantly without delays
                    async def fetch_and_send_immediate():
                        try:
                            ticks = await asyncio.to_thread(fetch_all_infos, symbols)
                            if ticks and manager.active_connections:
                                await websocket.send_text(json.dumps({"type": "ticks", "data": ticks}))
                        except Exception as e:
                            print("Immediate socket broadcast error:", e)
                    asyncio.create_task(fetch_and_send_immediate())
                elif action == "unsubscribe":
                    manager.unsubscribe(websocket, symbols)
            except Exception:
                pass
    except WebSocketDisconnect:
        manager.disconnect(websocket)

def fetch_symbol_info(fyers_symbol: str):
    try:
        yf_symbol = to_yahoo_symbol(fyers_symbol)
        ticker = yf.Ticker(yf_symbol)
        info = ticker.fast_info
        if info.last_price is None:
            return None
        
        prev_close = float(info.previous_close or 0)
        ltp = float(info.last_price or 0)
        change = ltp - prev_close
        change_percent = (change / prev_close * 100) if prev_close else 0
        
        return {
            "symbol": fyers_symbol,
            "ltp": ltp,
            "open": float(info.open or 0),
            "high": float(info.day_high or 0),
            "low": float(info.day_low or 0),
            "close": ltp,
            "prevClose": prev_close,
            "volume": int(info.last_volume or 0),
            "change": change,
            "changePercent": change_percent,
            "timestamp": int(time.time()),
        }
    except Exception as e:
        print(f"Error fetching symbol info for {fyers_symbol}: {e}")
        return None

def fetch_all_infos(symbols: List[str]):
    ticks = []
    for s in symbols:
        res = fetch_symbol_info(s)
        if res:
            ticks.append(res)
    return ticks

async def fetch_and_broadcast_ticks():
    while True:
        symbols = list(manager.get_all_subscribed_symbols())
        if symbols and manager.active_connections:
            try:
                ticks = await asyncio.to_thread(fetch_all_infos, symbols)
                
                if ticks:
                    for ws in manager.active_connections:
                        client_symbols = manager.client_subscriptions[ws]
                        client_ticks = [t for t in ticks if t["symbol"] in client_symbols]
                        if client_ticks:
                            await ws.send_text(json.dumps({"type": "ticks", "data": client_ticks}))
            except Exception as e:
                print("Polling error:", e)
                
        await asyncio.sleep(15)


def format_market_cap(val):
    if not val: return "—"
    if val >= 10**11:
        return f"₹{val / 10**11:.2f}L Cr"
    if val >= 10**7:
        return f"₹{val / 10**7:.1f} Cr"
    return f"₹{val:,}"

@app.get("/api/fundamentals")
async def get_fundamentals(symbol: str):
    try:
        def fetch():
            yf_symbol = to_yahoo_symbol(symbol)
            ticker = yf.Ticker(yf_symbol)
            info = ticker.info
            
            return {
                "Market Cap": format_market_cap(info.get("marketCap")),
                "P/E Ratio": f"{info.get('trailingPE'):.2f}" if info.get("trailingPE") else "—",
                "EPS (TTM)": f"₹{info.get('trailingEps'):.2f}" if info.get("trailingEps") else "—",
                "P/B Ratio": f"{info.get('priceToBook'):.2f}" if info.get("priceToBook") else "—",
                "Div Yield": f"{info.get('dividendYield', 0) * 100:.2f}%" if info.get("dividendYield") else "—",
                "ROE": f"{info.get('returnOnEquity', 0) * 100:.1f}%" if info.get("returnOnEquity") else "—",
                "Debt/Equity": f"{info.get('debtToEquity'):.2f}" if info.get("debtToEquity") else "—",
                "Beta": f"{info.get('beta'):.2f}" if info.get("beta") else "—",
                "Face Value": f"₹{info.get('faceValue')}" if info.get("faceValue") else "—",
                "Book Value": f"₹{info.get('bookValue'):.2f}" if info.get("bookValue") else "—",
            }
        
        data = await asyncio.to_thread(fetch)
        return {"s": "ok", "data": data}
    except Exception as e:
        return {"s": "error", "message": str(e)}

@app.on_event("startup")
async def startup_event():
    asyncio.create_task(fetch_and_broadcast_ticks())
