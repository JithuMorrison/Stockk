import { getStoredToken, clearAuth, getStoredClientId } from "./auth";
import type {
  Candle,
  FyersQuotesResponse,
  FyersHistoryResponse,
  FyersProfile,
  FyersFundsResponse,
  SymbolMasterEntry,
  Resolution,
} from "@/types/fyers";

const API_BASE = "/fyers-api/api/v3";

let apiCallCount = 0;
const apiCallCountResetDate = new Date().toDateString();

export function getApiCallCount(): number {
  if (new Date().toDateString() !== apiCallCountResetDate) {
    apiCallCount = 0;
  }
  return apiCallCount;
}

/**
 * Core fetch wrapper with auth header and 401 handling.
 */
async function fyersFetch(
  endpoint: string,
  options: RequestInit = {},
): Promise<Response> {
  const token = getStoredToken();
  const clientId = getStoredClientId();

  if (!token) {
    throw new Error("No access token available");
  }

  const headers: HeadersInit = {
    "Content-Type": "application/json",
    Authorization: `${clientId}:${token}`,
    ...options.headers,
  };

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  apiCallCount++;

  if (response.status === 401) {
    clearAuth();
    window.location.reload();
    throw new Error("Session expired — please login again");
  }

  return response;
}

/**
 * Fetch live quotes for one or more symbols.
 */
export async function fetchQuotes(
  symbols: string[],
): Promise<FyersQuotesResponse> {
  const symbolStr = symbols.join(",");
  const response = await fyersFetch(
    `/quotes?symbols=${encodeURIComponent(symbolStr)}`,
  );
  const data = await response.json();
  return data as FyersQuotesResponse;
}

/**
 * Fetch historical OHLC candles.
 */
export async function fetchHistory(
  symbol: string,
  resolution: Resolution,
  start?: number | string,
  end?: number | string,
): Promise<Candle[]> {
  const params = new URLSearchParams({
    symbol,
    resolution,
  });
  if (start !== undefined && end !== undefined) {
    const startStr =
      typeof start === "number"
        ? new Date(start * 1000).toISOString().split("T")[0]
        : start;
    const endStr =
      typeof end === "number"
        ? new Date(end * 1000).toISOString().split("T")[0]
        : end;
    params.append("start", startStr);
    params.append("end", endStr);
  }

  try {
    const response = await fetch(`/api/history?${params.toString()}`);
    const data = await response.json();

    if (data.s !== "ok" || !data.candles) return [];

    return data.candles;
  } catch (error) {
    console.error("History fetch error:", error);
    return [];
  }
}

/**
 * Fetch user profile.
 */
export async function fetchProfile(): Promise<FyersProfile["data"]> {
  const response = await fyersFetch("/profile");
  const data: FyersProfile = await response.json();
  return data.data;
}

/**
 * Fetch user funds/margin info.
 */
export async function fetchFunds(): Promise<FyersFundsResponse["fund_limit"]> {
  const response = await fyersFetch("/funds");
  const data: FyersFundsResponse = await response.json();
  return data.fund_limit;
}

/**
 * Get resolution string for Fyers API from our resolution type.
 */
export function getResolutionValue(res: Resolution): string {
  const map: Record<Resolution, string> = {
    "1": "1",
    "5": "5",
    "15": "15",
    "60": "60",
    D: "D",
    W: "W",
  };
  return map[res];
}

/**
 * Calculate date range based on resolution.
 */
export function getDateRange(resolution: Resolution): {
  from: number;
  to: number;
} {
  const now = Math.floor(Date.now() / 1000);
  const day = 86400;

  switch (resolution) {
    case "1":
      return { from: now - 5 * day, to: now };
    case "5":
      return { from: now - 15 * day, to: now };
    case "15":
      return { from: now - 30 * day, to: now };
    case "60":
      return { from: now - 90 * day, to: now };
    case "D":
      return { from: now - 365 * day, to: now };
    case "W":
      return { from: now - 3 * 365 * day, to: now };
    default:
      return { from: now - 365 * day, to: now };
  }
}

// ── Symbol master (curated top symbols) ────────────────────────

const CURATED_SYMBOLS: SymbolMasterEntry[] = [
  {
    symbol: "NSE:RELIANCE-EQ",
    displayName: "RELIANCE",
    fullName: "Reliance Industries Ltd",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "INE002A01018",
  },
  {
    symbol: "NSE:TCS-EQ",
    displayName: "TCS",
    fullName: "Tata Consultancy Services Ltd",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "INE467B01029",
  },
  {
    symbol: "NSE:INFY-EQ",
    displayName: "INFY",
    fullName: "Infosys Ltd",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "INE009A01021",
  },
  {
    symbol: "NSE:HDFCBANK-EQ",
    displayName: "HDFCBANK",
    fullName: "HDFC Bank Ltd",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "INE040A01034",
  },
  {
    symbol: "NSE:WIPRO-EQ",
    displayName: "WIPRO",
    fullName: "Wipro Ltd",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "INE075A01022",
  },
  {
    symbol: "NSE:BAJFINANCE-EQ",
    displayName: "BAJFINANCE",
    fullName: "Bajaj Finance Ltd",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "INE296A01024",
  },
  {
    symbol: "NSE:SUNPHARMA-EQ",
    displayName: "SUNPHARMA",
    fullName: "Sun Pharmaceutical Industries",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "INE044A01036",
  },
  {
    symbol: "NSE:ICICIBANK-EQ",
    displayName: "ICICIBANK",
    fullName: "ICICI Bank Ltd",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "INE090A01021",
  },
  {
    symbol: "NSE:TMCV-EQ",
    displayName: "TMCV",
    fullName: "Tata Motors Limited (TMCV)",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "INE155A01022",
  },
  {
    symbol: "NSE:TMPV-EQ",
    displayName: "TMPV",
    fullName: "Tata Motors Passenger Vehicles (TMPV)",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "",
  },
  {
    symbol: "NSE:TAJGVK-EQ",
    displayName: "TAJGVK",
    fullName: "Taj GVK Hotels & Resorts Ltd",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "INE586B01015",
  },
  {
    symbol: "NSE:CAMS-EQ",
    displayName: "CAMS",
    fullName: "Computer Age Management Services Ltd",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "INE596I01012",
  },
  {
    symbol: "NSE:COFORGE-EQ",
    displayName: "COFORGE",
    fullName: "Coforge Ltd",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "INE591I01014",
  },
  {
    symbol: "NSE:GRSE-EQ",
    displayName: "GRSE",
    fullName: "Garden Reach Shipbuilders & Engineers Ltd",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "INE703A01012",
  },
  {
    symbol: "NSE:HAL-EQ",
    displayName: "HAL",
    fullName: "Hindustan Aeronautics Ltd",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "INE066A01010",
  },
  {
    symbol: "NSE:M&M-EQ",
    displayName: "M&M",
    fullName: "Mahindra & Mahindra Ltd",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "INE101A01026",
  },
  {
    symbol: "NSE:M&MFIN-EQ",
    displayName: "M&MFIN",
    fullName: "Mahindra & Mahindra Financial Services Ltd",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "INE918I01012",
  },
  {
    symbol: "NSE:SUNCLAY-EQ",
    displayName: "SUNCLAY",
    fullName: "Sunclay Ltd",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "INE044A01034",
  },
  {
    symbol: "NSE:THOMASCOOK-EQ",
    displayName: "THOMASCOOK",
    fullName: "Thomas Cook (India) Ltd",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "INE213A01027",
  },
  {
    symbol: "NSE:RECLTD-EQ",
    displayName: "RECLTD",
    fullName: "REC Ltd",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "INE020A01028",
  },
  {
    symbol: "NSE:SOLARA-EQ",
    displayName: "SOLARA",
    fullName: "Solara Active Pharma Sciences Ltd",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "INE295A01028",
  },
  {
    symbol: "NSE:NEULANDLAB-EQ",
    displayName: "NEULANDLAB",
    fullName: "Neuland Laboratories Ltd",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "INE295A01026",
  },
  {
    symbol: "NSE:SBIN-EQ",
    displayName: "SBIN",
    fullName: "State Bank of India",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "INE062A01020",
  },
  {
    symbol: "NSE:KOTAKBANK-EQ",
    displayName: "KOTAKBANK",
    fullName: "Kotak Mahindra Bank Ltd",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "INE237A01028",
  },
  {
    symbol: "NSE:BHARTIARTL-EQ",
    displayName: "BHARTIARTL",
    fullName: "Bharti Airtel Ltd",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "INE397D01024",
  },
  {
    symbol: "NSE:ITC-EQ",
    displayName: "ITC",
    fullName: "ITC Ltd",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "INE154A01025",
  },
  {
    symbol: "NSE:HINDUNILVR-EQ",
    displayName: "HINDUNILVR",
    fullName: "Hindustan Unilever Ltd",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "INE030A01027",
  },
  {
    symbol: "NSE:LT-EQ",
    displayName: "LT",
    fullName: "Larsen & Toubro Ltd",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "INE018A01030",
  },
  {
    symbol: "NSE:AXISBANK-EQ",
    displayName: "AXISBANK",
    fullName: "Axis Bank Ltd",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "INE238A01034",
  },
  {
    symbol: "NSE:MARUTI-EQ",
    displayName: "MARUTI",
    fullName: "Maruti Suzuki India Ltd",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "INE585B01010",
  },
  {
    symbol: "NSE:HCLTECH-EQ",
    displayName: "HCLTECH",
    fullName: "HCL Technologies Ltd",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "INE860A01027",
  },
  {
    symbol: "NSE:TITAN-EQ",
    displayName: "TITAN",
    fullName: "Titan Company Ltd",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "INE280A01028",
  },
  {
    symbol: "NSE:ASIANPAINT-EQ",
    displayName: "ASIANPAINT",
    fullName: "Asian Paints Ltd",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "INE021A01026",
  },
  {
    symbol: "NSE:ULTRACEMCO-EQ",
    displayName: "ULTRACEMCO",
    fullName: "UltraTech Cement Ltd",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "INE481G01011",
  },
  {
    symbol: "NSE:ADANIENT-EQ",
    displayName: "ADANIENT",
    fullName: "Adani Enterprises Ltd",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "INE423A01024",
  },
  {
    symbol: "NSE:ADANIPORTS-EQ",
    displayName: "ADANIPORTS",
    fullName: "Adani Ports and SEZ Ltd",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "INE742F01042",
  },
  {
    symbol: "NSE:POWERGRID-EQ",
    displayName: "POWERGRID",
    fullName: "Power Grid Corp of India",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "INE752E01010",
  },
  {
    symbol: "NSE:NTPC-EQ",
    displayName: "NTPC",
    fullName: "NTPC Ltd",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "INE733E01010",
  },
  {
    symbol: "NSE:TATASTEEL-EQ",
    displayName: "TATASTEEL",
    fullName: "Tata Steel Ltd",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "INE081A01020",
  },
  {
    symbol: "NSE:TECHM-EQ",
    displayName: "TECHM",
    fullName: "Tech Mahindra Ltd",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "INE669C01036",
  },
  {
    symbol: "NSE:ONGC-EQ",
    displayName: "ONGC",
    fullName: "Oil & Natural Gas Corp",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "INE213A01029",
  },
  {
    symbol: "NSE:NESTLEIND-EQ",
    displayName: "NESTLEIND",
    fullName: "Nestle India Ltd",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "INE239A01016",
  },
  {
    symbol: "NSE:JSWSTEEL-EQ",
    displayName: "JSWSTEEL",
    fullName: "JSW Steel Ltd",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "INE019A01038",
  },
  {
    symbol: "NSE:DRREDDY-EQ",
    displayName: "DRREDDY",
    fullName: "Dr Reddy's Laboratories",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "INE089A01023",
  },
  {
    symbol: "NSE:CIPLA-EQ",
    displayName: "CIPLA",
    fullName: "Cipla Ltd",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "INE059A01026",
  },
  {
    symbol: "NSE:COALINDIA-EQ",
    displayName: "COALINDIA",
    fullName: "Coal India Ltd",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "INE522F01014",
  },
  {
    symbol: "NSE:BPCL-EQ",
    displayName: "BPCL",
    fullName: "Bharat Petroleum Corp",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "INE029A01011",
  },
  {
    symbol: "NSE:EICHERMOT-EQ",
    displayName: "EICHERMOT",
    fullName: "Eicher Motors Ltd",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "INE066A01021",
  },
  {
    symbol: "NSE:BRITANNIA-EQ",
    displayName: "BRITANNIA",
    fullName: "Britannia Industries Ltd",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "INE216A01030",
  },
  {
    symbol: "NSE:GRASIM-EQ",
    displayName: "GRASIM",
    fullName: "Grasim Industries Ltd",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "INE047A01021",
  },
  {
    symbol: "NSE:HEROMOTOCO-EQ",
    displayName: "HEROMOTOCO",
    fullName: "Hero MotoCorp Ltd",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "INE158A01026",
  },
  {
    symbol: "NSE:DIVISLAB-EQ",
    displayName: "DIVISLAB",
    fullName: "Divi's Laboratories Ltd",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "INE361B01024",
  },
  {
    symbol: "NSE:APOLLOHOSP-EQ",
    displayName: "APOLLOHOSP",
    fullName: "Apollo Hospitals Enterprise",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "INE437A01024",
  },
  {
    symbol: "NSE:DIXON-EQ",
    displayName: "DIXON",
    fullName: "Dixon Technologies Ltd",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "INE824G01021",
  },
  {
    symbol: "NSE:ZOMATO-EQ",
    displayName: "ZOMATO",
    fullName: "Zomato Ltd",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "INE758T01015",
  },
  {
    symbol: "NSE:TATAELXSI-EQ",
    displayName: "TATAELXSI",
    fullName: "Tata Elxsi Ltd",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "INE067A01013",
  },
  {
    symbol: "NSE:KPITTECH-EQ",
    displayName: "KPITTECH",
    fullName: "KPIT Technologies Ltd",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "INE483S01020",
  },
  {
    symbol: "NSE:PAYTM-EQ",
    displayName: "PAYTM",
    fullName: "One97 Communications Ltd",
    exchange: "NSE",
    segment: "EQ",
    lotSize: 1,
    isin: "INE982J01020",
  },
  // Index symbols for ticker tape
  {
    symbol: "NSE:NIFTY50-INDEX",
    displayName: "NIFTY 50",
    fullName: "Nifty 50 Index",
    exchange: "NSE",
    segment: "INDEX",
    lotSize: 1,
    isin: "",
  },
  {
    symbol: "BSE:SENSEX-INDEX",
    displayName: "SENSEX",
    fullName: "BSE Sensex",
    exchange: "BSE",
    segment: "INDEX",
    lotSize: 1,
    isin: "",
  },
  {
    symbol: "NSE:NIFTYBANK-INDEX",
    displayName: "BANKNIFTY",
    fullName: "Nifty Bank Index",
    exchange: "NSE",
    segment: "INDEX",
    lotSize: 1,
    isin: "",
  },
  {
    symbol: "NSE:NIFTYIT-INDEX",
    displayName: "NIFTYIT",
    fullName: "Nifty IT Index",
    exchange: "NSE",
    segment: "INDEX",
    lotSize: 1,
    isin: "",
  },
  {
    symbol: "NSE:USDINR-INDEX",
    displayName: "USD/INR",
    fullName: "USD/INR Exchange Rate",
    exchange: "NSE",
    segment: "INDEX",
    lotSize: 1,
    isin: "",
  },
];

let symbolMasterCache: SymbolMasterEntry[] | null = null;

/**
 * Get symbol master (curated list for now).
 */
export function getSymbolMaster(): SymbolMasterEntry[] {
  if (!symbolMasterCache) {
    symbolMasterCache = [...CURATED_SYMBOLS];
  }
  return symbolMasterCache;
}

/**
 * Fuzzy search symbols.
 */
export function searchSymbols(
  query: string,
  limit: number = 20,
): SymbolMasterEntry[] {
  if (!query.trim()) return [];
  const q = query.toLowerCase();
  const master = getSymbolMaster();
  return master
    .filter(
      (s) =>
        s.displayName.toLowerCase().includes(q) ||
        s.fullName.toLowerCase().includes(q) ||
        s.symbol.toLowerCase().includes(q),
    )
    .slice(0, limit);
}

/**
 * Dynamically register a custom symbol in the master cache.
 */
export function addDynamicSymbolToMaster(symbolStr: string): SymbolMasterEntry {
  const master = getSymbolMaster();
  const existing = master.find((s) => s.symbol === symbolStr);
  if (existing) return existing;

  const parts = symbolStr.split(":");
  const exchange = (parts[0] || "NSE") as "NSE" | "BSE";
  const namePart = parts[1] || parts[0];
  const displayName = namePart.replace(/-EQ$|-INDEX$|-FUT$/, "");
  const segment = symbolStr.endsWith("-INDEX") ? "INDEX" : "EQ";

  const entry: SymbolMasterEntry = {
    symbol: symbolStr,
    displayName,
    fullName: `${displayName} (${exchange} Custom Symbol)`,
    exchange,
    segment,
    lotSize: 1,
    isin: "",
  };

  master.push(entry);
  return entry;
}

/**
 * Get symbol info by symbol string (self-healing, dynamically creates entries for custom symbols).
 */
export function getSymbolInfo(symbol: string): SymbolMasterEntry | undefined {
  const master = getSymbolMaster();
  const existing = master.find((s) => s.symbol === symbol);
  if (existing) return existing;

  // Dynamically register if it contains exchange prefix
  if (symbol.includes(":")) {
    return addDynamicSymbolToMaster(symbol);
  }
  return undefined;
}

/**
 * Get the ticker tape symbols.
 */
export function getTickerSymbols(): SymbolMasterEntry[] {
  return getSymbolMaster().filter((s) => s.segment === "INDEX");
}

/**
 * Fetch dynamic fundamentals from backend proxy.
 */
export async function fetchFundamentals(
  symbol: string,
): Promise<Record<string, string>> {
  try {
    const response = await fetch(
      `/api/fundamentals?symbol=${encodeURIComponent(symbol)}`,
    );
    const data = await response.json();
    if (data.s === "ok" && data.data) {
      return data.data;
    }
    return {};
  } catch (error) {
    console.error("Fundamentals fetch error:", error);
    return {};
  }
}
