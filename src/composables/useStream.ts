import type { AssetSymbol, Tick, MarketEvent, OHLCCandle } from '@/types/market'
import { sanitizeNumber, sanitizeString } from '@/utils/format'

export const SYMBOLS: AssetSymbol[] = ['BTC', 'ETH', 'SOL', 'AVAX', 'DOT']

export const BASE_PRICES: Record<AssetSymbol, number> = {
  BTC: 67400, ETH: 3520, SOL: 182, AVAX: 41, DOT: 8.4,
}

export const SYMBOL_COLORS: Record<AssetSymbol, string> = {
  BTC: '#f7931a', ETH: '#627eea', SOL: '#9945ff', AVAX: '#e84142', DOT: '#e6007a',
}

export const MARKET_CAP: Record<AssetSymbol, number> = {
  BTC: 19.7e6, ETH: 120e6, SOL: 430e6, AVAX: 410e6, DOT: 1.4e9,
}

const EVT_TRANSACTIONS = [
  'Large buy order filled', 'Large sell order filled', 'Stop-loss triggered',
  'Take-profit hit', 'Limit order placed', 'Market order executed',
]
const EVT_ALERTS = [
  'Whale movement detected', 'Flash crash warning', 'Pump pattern detected',
  'Circuit breaker triggered', 'Liquidation cascade', 'Anomaly detected',
]
const EVT_METRICS = [
  'Volume spike +40%', 'Volatility surge', 'RSI overbought',
  'RSI oversold', 'Moving average crossover', 'Bollinger band breach',
]
const EVT_LOGS = [
  'Feed reconnected', 'Latency normalized', 'Data validation passed',
  'Snapshot synced', 'Heartbeat received', 'Order book updated',
]

// Mutable price state — kept outside Vue reactivity intentionally
const prices: Record<AssetSymbol, number> = { ...BASE_PRICES }
const highs: Record<AssetSymbol, number> = { ...BASE_PRICES }
const lows: Record<AssetSymbol, number> = { ...BASE_PRICES }
const vols: Record<AssetSymbol, number> = Object.fromEntries(
  SYMBOLS.map(s => [s, Math.random() * 5e8 + 1e8])
) as Record<AssetSymbol, number>

// OHLC candle state
const candleOpen: Record<AssetSymbol, number> = { ...BASE_PRICES }
const candleHigh: Record<AssetSymbol, number> = { ...BASE_PRICES }
const candleLow: Record<AssetSymbol, number> = { ...BASE_PRICES }
let candleStartTs = Date.now()

export function generateTick(): Tick {
  const ts = Date.now()
  const tickPrices = {} as Record<AssetSymbol, number>
  const changes = {} as Record<AssetSymbol, number>
  const tickVols = {} as Record<AssetSymbol, number>
  const tickHigh = {} as Record<AssetSymbol, number>
  const tickLow = {} as Record<AssetSymbol, number>

  for (const s of SYMBOLS) {
    const drift = (Math.random() - 0.499) * 0.003
    const shock = Math.random() < 0.025 ? (Math.random() - 0.5) * 0.022 : 0
    prices[s] = Math.max(prices[s] * (1 + drift + shock), BASE_PRICES[s] * 0.5)
    highs[s] = Math.max(highs[s], prices[s])
    lows[s] = Math.min(lows[s], prices[s])
    tickPrices[s] = sanitizeNumber(prices[s], BASE_PRICES[s])
    changes[s] = sanitizeNumber(drift + shock, 0)
    vols[s] = Math.max(vols[s] * (0.97 + Math.random() * 0.06), 1e6)
    tickVols[s] = sanitizeNumber(vols[s], 1e6)
    tickHigh[s] = sanitizeNumber(highs[s], prices[s])
    tickLow[s] = sanitizeNumber(lows[s], prices[s])

    // Update candle tracking
    if (prices[s] > candleHigh[s]) candleHigh[s] = prices[s]
    if (prices[s] < candleLow[s]) candleLow[s] = prices[s]
  }

  return { ts, prices: tickPrices, changes, vol: tickVols, high: tickHigh, low: tickLow }
}

export function generateCandles(symbol: AssetSymbol, count = 60): OHLCCandle[] {
  const candles: OHLCCandle[] = []
  let p = BASE_PRICES[symbol]
  const now = Date.now()
  for (let i = count; i >= 0; i--) {
    const open = p
    const drift = (Math.random() - 0.49) * 0.012
    const close = p * (1 + drift)
    const high = Math.max(open, close) * (1 + Math.random() * 0.005)
    const low  = Math.min(open, close) * (1 - Math.random() * 0.005)
    candles.push({ ts: now - i * 60000, symbol, open, high, low, close, vol: Math.random() * 5e8 + 1e8 })
    p = close
  }
  return candles
}

export function flushCandle(symbol: AssetSymbol): OHLCCandle {
  const candle: OHLCCandle = {
    ts: candleStartTs,
    symbol,
    open: candleOpen[symbol],
    high: candleHigh[symbol],
    low: candleLow[symbol],
    close: prices[symbol],
    vol: vols[symbol],
  }
  // Reset for next candle
  candleOpen[symbol] = prices[symbol]
  candleHigh[symbol] = prices[symbol]
  candleLow[symbol]  = prices[symbol]
  candleStartTs = Date.now()
  return candle
}

// Payload schema validation
export function validateTick(raw: unknown): Tick | null {
  try {
    if (!raw || typeof raw !== 'object') return null
    const r = raw as Record<string, unknown>
    if (typeof r.ts !== 'number') return null
    if (!r.prices || typeof r.prices !== 'object') return null
    return raw as Tick
  } catch {
    return null
  }
}

export function generateEvent(tick?: Tick): MarketEvent {
  const sevWeights = ['INFO','INFO','INFO','WARN','WARN','ALERT','CRITICAL'] as const
  const severity = sevWeights[Math.floor(Math.random() * sevWeights.length)]
  const symbol = SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)]

  // Tie events to actual price data when available
  const isSpike = tick && Math.abs(tick.changes[symbol]) > 0.01
  let type: MarketEvent['type'] = 'log'
  let message = ''

  if (isSpike && severity !== 'INFO') {
    type = 'alert'
    const dir = tick.changes[symbol] > 0 ? '▲' : '▼'
    message = `${symbol} price spike ${dir} ${Math.abs(tick.changes[symbol] * 100).toFixed(2)}%`
  } else if (severity === 'INFO') {
    const pool = Math.random() < 0.5 ? EVT_LOGS : EVT_TRANSACTIONS
    type = pool === EVT_TRANSACTIONS ? 'transaction' : 'log'
    message = sanitizeString(pool[Math.floor(Math.random() * pool.length)]) + ` — ${symbol}`
  } else if (severity === 'WARN') {
    type = 'metric'
    message = sanitizeString(EVT_METRICS[Math.floor(Math.random() * EVT_METRICS.length)]) + ` — ${symbol}`
  } else {
    type = 'alert'
    message = sanitizeString(EVT_ALERTS[Math.floor(Math.random() * EVT_ALERTS.length)]) + ` — ${symbol}`
  }

  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    ts: Date.now(),
    severity,
    symbol,
    type,
    message,
    value: tick?.prices[symbol],
  }
}
