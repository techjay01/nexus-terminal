<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useMarketStore } from '@/stores/market'
import type { TimeRange } from '@/types/market'

const store = useMarketStore()
const blink = ref(true)
let blinkInterval: ReturnType<typeof setInterval> | null = null

onMounted(() => { blinkInterval = setInterval(() => { blink.value = !blink.value }, 700) })
onUnmounted(() => { if (blinkInterval) clearInterval(blinkInterval) })

const ranges: { label: string; value: TimeRange }[] = [
  { label: 'LIVE', value: 'live' },
  { label: '1M',   value: '1m'   },
  { label: '5M',   value: '5m'   },
  { label: '1H',   value: '1h'   },
]

const statusColor = {
  live: '#22c55e', paused: '#f59e0b', error: '#ef4444',
  reconnecting: '#f97316', connecting: '#38bdf8',
}
</script>

<template>
  <header class="header">
    <div class="header-left">
      <div class="brand">
        <span class="brand-icon">◈</span>
        <div>
          <div class="brand-name">NEXUS TERMINAL</div>
          <div class="brand-sub">REAL-TIME ANALYTICS v3.0</div>
        </div>
      </div>
      <div class="divider" />
      <div class="status-bar">
        <div class="status-indicator">
          <div class="status-dot"
            :style="{ background: blink || store.connection.status !== 'live'
              ? statusColor[store.connection.status] ?? '#475569'
              : '#166534' }" />
          <span :style="{ color: statusColor[store.connection.status] ?? '#475569' }">
            {{ store.connection.status.toUpperCase() }}
          </span>
          <span v-if="store.connection.retries > 0" class="retry-badge">
            retry {{ store.connection.retries }}
          </span>
        </div>
        <span class="stat">Ticks <b>{{ store.history.length }}</b></span>
        <span class="stat">Events <b>{{ store.events.length }}</b></span>
      </div>
    </div>

    <div class="header-right">
      <!-- Time range -->
      <div class="ctrl-group">
        <button v-for="r in ranges" :key="r.value"
          class="btn" :class="{ active: store.timeRange === r.value }"
          @click="store.timeRange = r.value">{{ r.label }}</button>
      </div>
      <div class="divider" />
      <!-- Chart type -->
      <div class="ctrl-group">
        <button v-for="t in ['area','line','candlestick','radar']" :key="t"
          class="btn" :class="{ active: store.chartType === t }"
          @click="store.chartType = (t as any)">{{ t.toUpperCase().slice(0,4) }}</button>
      </div>
      <div class="divider" />
      <!-- Actions -->
      <button class="btn" :class="{ danger: store.connection.status === 'live' }"
        @click="store.toggleStream">
        {{ store.connection.status === 'live' ? '⏸ PAUSE' : '▶ RESUME' }}
      </button>
      <button class="btn" @click="store.simulateConnectionError" title="Simulate connection drop">⚡</button>
      <button class="btn" @click="store.toggleTheme" title="Toggle theme (T)">
        {{ store.theme === 'dark' ? '☀️' : '🌙' }}
      </button>
    </div>
  </header>
</template>

<style scoped>
.header {
  padding: clamp(8px,1.5vw,12px) clamp(12px,2vw,20px);
  border-bottom: 1px solid var(--border);
  display: flex; align-items: center; justify-content: space-between;
  gap: 12px; flex-wrap: wrap; position: sticky; top: 0; z-index: 100;
  background: var(--bg1); backdrop-filter: blur(8px);
}
.header-left, .header-right { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.brand { display: flex; align-items: center; gap: 10px; }
.brand-icon { font-size: 20px; color: var(--accent); }
.brand-name { font-size: clamp(10px,1.5vw,13px); font-weight: 700; color: var(--text); font-family: 'Space Grotesk',sans-serif; }
.brand-sub  { font-size: clamp(7px,0.9vw,9px); color: var(--text-dim); letter-spacing: 0.15em; }
.divider    { width: 1px; height: 28px; background: var(--border); flex-shrink: 0; }
.status-bar { display: flex; align-items: center; gap: 12px; font-size: clamp(9px,1vw,11px); color: var(--text-muted); }
.status-indicator { display: flex; align-items: center; gap: 6px; font-weight: 700; }
.status-dot { width: 7px; height: 7px; border-radius: 50%; transition: background 0.3s; flex-shrink: 0; }
.retry-badge { font-size: 8px; background: rgba(249,115,22,0.2); color: #f97316; padding: 1px 5px; border-radius: 3px; }
.stat b { color: var(--text); }
.ctrl-group { display: flex; gap: 3px; }
@media (max-width: 768px) { .ctrl-group .btn { padding: 3px 7px; font-size: 9px; } }
</style>
