import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import type {
  Tick, MarketEvent, OHLCCandle, ChartType,
  TimeRange, SeverityFilter, Theme, ConnectionState, AssetSymbol
} from '@/types/market'
import {
  SYMBOLS, generateTick, generateEvent, generateCandles,
  flushCandle, validateTick
} from '@/composables/useStream'

const MAX_HISTORY = 360  // 1 hour at 10s ticks
const MAX_EVENTS  = 500
const TICK_MS     = 500

// Throttle helper
function throttle<T extends (...args: unknown[]) => void>(fn: T, ms: number): T {
  let last = 0
  return ((...args) => {
    const now = Date.now()
    if (now - last >= ms) { last = now; fn(...args) }
  }) as T
}

export const useMarketStore = defineStore('market', () => {
  // ── State ─────────────────────────────────────────────
  const history        = ref<Tick[]>([])
  const events         = ref<MarketEvent[]>([])
  const candles        = ref<Record<AssetSymbol, OHLCCandle[]>>(
    Object.fromEntries(SYMBOLS.map(s => [s, generateCandles(s, 60)])) as Record<AssetSymbol, OHLCCandle[]>
  )
  const connection     = ref<ConnectionState>({ status: 'connecting', retries: 0 })
  const selectedSymbol = ref<AssetSymbol>('BTC')
  const chartType      = ref<ChartType>('area')
  const timeRange      = ref<TimeRange>('live')
  const activeDatasets = ref<Set<AssetSymbol>>(new Set(SYMBOLS))
  const eventFilter    = ref<SeverityFilter>('ALL')
  const eventSearch    = ref('')
  const theme          = ref<Theme>(
    window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
  )
  const inspectedPoint = ref<{ symbol: AssetSymbol; tick: Tick } | null>(null)
  const toasts         = ref<{ id: string; message: string; severity: string }[]>([])
  const isLoading      = ref(true)

  let intervalId: ReturnType<typeof setInterval> | null = null
  let reconnectTimeout: ReturnType<typeof setTimeout> | null = null
  let candleFlushInterval: ReturnType<typeof setInterval> | null = null
  let retryCount = 0
  const MAX_RETRIES = 5

  // ── Getters ───────────────────────────────────────────
  const latestTick = computed(() => history.value[history.value.length - 1] ?? null)
  const prevTick   = computed(() => history.value[history.value.length - 2] ?? null)

  const visibleHistory = computed(() => {
  const h = history.value
  if (timeRange.value === 'live') return h.slice(-60)
  const now = Date.now()
  const cutoff: Record<string, number> = {
    '1m': 60_000,
    '5m': 300_000,
    '1h': 3_600_000,
  }
  const ms = cutoff[timeRange.value]
  return ms ? h.filter(t => now - t.ts <= ms) : h
})

  const filteredEvents = computed(() => {
    let evts = events.value
    if (eventFilter.value !== 'ALL') evts = evts.filter(e => e.severity === eventFilter.value)
    if (eventSearch.value.trim()) {
      const q = eventSearch.value.toLowerCase()
      evts = evts.filter(e => e.message.toLowerCase().includes(q) || e.symbol.toLowerCase().includes(q))
    }
    return evts
  })

  const chartData = computed(() =>
    visibleHistory.value.map(tick => {
      const point: Record<string, number | string> = {
        time: new Date(tick.ts).toLocaleTimeString('en-US', { hour12: false }),
      }
      for (const s of SYMBOLS) {
        if (activeDatasets.value.has(s)) {
          point[s] = parseFloat(tick.prices[s].toFixed(s === 'BTC' ? 1 : 4))
        }
      }
      return point
    })
  )

  const volumeData = computed(() =>
    SYMBOLS.map(s => ({
      symbol: s,
      vol: latestTick.value ? parseFloat((latestTick.value.vol[s] / 1e6).toFixed(2)) : 0,
    }))
  )

  const changeData = computed(() =>
    SYMBOLS.map(s => ({
      symbol: s,
      change: latestTick.value ? parseFloat((latestTick.value.changes[s] * 100).toFixed(4)) : 0,
    }))
  )

  const radarData = computed(() =>
    SYMBOLS.map(s => {
      const t = latestTick.value
      if (!t) return { symbol: s, vol: 0, change: 0, price: 0 }
      return {
        symbol: s,
        vol: Math.min((t.vol[s] / 1e9) * 100, 100),
        change: Math.min(Math.abs(t.changes[s]) * 1000, 100),
        momentum: Math.min(Math.abs(t.prices[s] - (prevTick.value?.prices[s] ?? t.prices[s])) / t.prices[s] * 10000, 100),
      }
    })
  )

  // ── Throttled state updater ───────────────────────────
  const pushTick = throttle((data: unknown) => {
    const validated = validateTick(data)
    if (!validated) return
    history.value.push(validated)
    if (history.value.length > MAX_HISTORY) history.value.shift()
    isLoading.value = false
  }, 100)

  // ── Actions ───────────────────────────────────────────
  function tick() {
    if (connection.value.status !== 'live') return
    const data = generateTick()
    pushTick(data)

    // Event generation — rate limited to ~40% of ticks
    if (Math.random() < 0.4) {
      const ev = generateEvent(data)
      events.value.unshift(ev)
      if (events.value.length > MAX_EVENTS) events.value.pop()

      // Toast for CRITICAL
      if (ev.severity === 'CRITICAL') {
        addToast(ev.message, ev.severity)
      }
    }
  }

  function addToast(message: string, severity: string) {
    const id = Math.random().toString(36).slice(2)
    toasts.value.push({ id, message, severity })
    setTimeout(() => {
      toasts.value = toasts.value.filter(t => t.id !== id)
    }, 4000)
  }

  function startStream() {
    connection.value = { status: 'live', retries: retryCount }
    isLoading.value = history.value.length === 0
    if (intervalId) return
    tick()
    intervalId = setInterval(tick, TICK_MS)

    // Flush candles every 60s
    candleFlushInterval = setInterval(() => {
      for (const s of SYMBOLS) {
        const candle = flushCandle(s)
        candles.value[s].push(candle)
        if (candles.value[s].length > 120) candles.value[s].shift()
      }
    }, 60000)
  }

  function stopStream() {
    if (intervalId)          { clearInterval(intervalId); intervalId = null }
    if (candleFlushInterval) { clearInterval(candleFlushInterval); candleFlushInterval = null }
  }

  function pauseStream() {
    connection.value.status = 'paused'
    stopStream()
  }

  function resumeStream() {
    startStream()
  }

  function toggleStream() {
    if (connection.value.status === 'live') pauseStream()
    else if (connection.value.status === 'paused') resumeStream()
  }

  // Reconnect with exponential backoff
  function simulateConnectionError() {
    stopStream()
    connection.value = { status: 'error', retries: retryCount, lastError: 'Feed connection lost' }
    scheduleReconnect()
  }

  function scheduleReconnect() {
    if (retryCount >= MAX_RETRIES) {
      connection.value = { status: 'error', retries: retryCount, lastError: 'Max retries exceeded' }
      return
    }
    const backoff = Math.min(1000 * Math.pow(2, retryCount), 30000)
    connection.value = { status: 'reconnecting', retries: retryCount }
    reconnectTimeout = setTimeout(() => {
      retryCount++
      startStream()
    }, backoff)
  }

  function toggleDataset(symbol: AssetSymbol) {
    const next = new Set(activeDatasets.value)
    if (next.has(symbol)) { if (next.size > 1) next.delete(symbol) }
    else next.add(symbol)
    activeDatasets.value = next
  }

  function setInspectedPoint(symbol: AssetSymbol, tick: Tick) {
    inspectedPoint.value = { symbol, tick }
  }

  function clearInspectedPoint() {
    inspectedPoint.value = null
  }

  function toggleTheme() {
    theme.value = theme.value === 'dark' ? 'light' : 'dark'
  }

  function cleanup() {
    stopStream()
    if (reconnectTimeout) clearTimeout(reconnectTimeout)
  }

  // Apply theme to document
  watch(theme, (t) => {
    document.documentElement.setAttribute('data-theme', t)
  }, { immediate: true })

  return {
    history, events, candles, connection, selectedSymbol, chartType,
    timeRange, activeDatasets, eventFilter, eventSearch, theme,
    inspectedPoint, toasts, isLoading,
    latestTick, prevTick, visibleHistory, filteredEvents,
    chartData, volumeData, changeData, radarData,
    startStream, stopStream, pauseStream, resumeStream,
    toggleStream, toggleDataset, setInspectedPoint, clearInspectedPoint,
    toggleTheme, simulateConnectionError, cleanup, addToast,
  }
})
