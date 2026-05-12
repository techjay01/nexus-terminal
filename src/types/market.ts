export type AssetSymbol = 'BTC' | 'ETH' | 'SOL' | 'AVAX' | 'DOT'

export interface Tick {
  ts: number
  prices: Record<AssetSymbol, number>
  changes: Record<AssetSymbol, number>
  vol: Record<AssetSymbol, number>
  high: Record<AssetSymbol, number>
  low: Record<AssetSymbol, number>
}

export interface OHLCCandle {
  ts: number
  symbol: AssetSymbol
  open: number
  high: number
  low: number
  close: number
  vol: number
}

export interface MarketEvent {
  id: string
  ts: number
  severity: 'INFO' | 'WARN' | 'ALERT' | 'CRITICAL'
  symbol: AssetSymbol
  type: 'transaction' | 'alert' | 'metric' | 'log'
  message: string
  value?: number
}

export interface ConnectionState {
  status: 'connecting' | 'live' | 'paused' | 'error' | 'reconnecting'
  retries: number
  lastError?: string
}

export type ChartType = 'area' | 'line' | 'candlestick' | 'radar'
export type TimeRange = '1m' | '5m' | '1h' | 'live'
export type SeverityFilter = 'ALL' | 'INFO' | 'WARN' | 'ALERT' | 'CRITICAL'
export type Theme = 'dark' | 'light'
