<script setup lang="ts">
import { onMounted, onUnmounted, nextTick } from 'vue'
import { useMarketStore } from '@/stores/market'
import { SYMBOLS } from '@/composables/useStream'
import AppHeader          from '@/components/AppHeader.vue'
import MetricCard         from '@/components/MetricCard.vue'
import PriceChart         from '@/components/PriceChart.vue'
import DetailPanel        from '@/components/DetailPanel.vue'
import VolumeChart        from '@/components/VolumeChart.vue'
import ChangeChart        from '@/components/ChangeChart.vue'
import ActivityFeed       from '@/components/ActivityFeed.vue'
import ToastNotifications from '@/components/ToastNotifications.vue'
import ConnectionBanner   from '@/components/ConnectionBanner.vue'
import type { ChartType, TimeRange } from '@/types/market'

const store = useMarketStore()

// Force ECharts to re-measure when grid layout changes
let resizeObserver: ResizeObserver | null = null

onMounted(() => {
  store.startStream()

  // Keyboard shortcuts
  window.addEventListener('keydown', handleKey)

  // Watch the body container — when its width changes due to grid reflow,
  // dispatch a window resize so ECharts autoresize picks it up
  const bodyEl = document.querySelector('.body')
  if (bodyEl && typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => {
      nextTick(() => {
        window.dispatchEvent(new Event('resize'))
      })
    })
    resizeObserver.observe(bodyEl)
  }
})

onUnmounted(() => {
  store.cleanup()
  window.removeEventListener('keydown', handleKey)
  resizeObserver?.disconnect()
  resizeObserver = null
})

function handleKey(e: KeyboardEvent) {
  if (e.target instanceof HTMLInputElement) return
  switch (e.key) {
    case ' ':  e.preventDefault(); store.toggleStream(); break
    case 't':  store.toggleTheme(); break
    case '1':  store.timeRange = 'live' as TimeRange; break
    case '2':  store.timeRange = '1m'   as TimeRange; break
    case '3':  store.timeRange = '5m'   as TimeRange; break
    case '4':  store.timeRange = '1h'   as TimeRange; break
    case 'a':  store.chartType = 'area' as ChartType; break
    case 'l':  store.chartType = 'line' as ChartType; break
    case 'c':  store.chartType = 'candlestick'  as ChartType; break
    case 'r':  store.chartType = 'radar'        as ChartType; break
    case 'Escape': store.clearInspectedPoint(); break
  }
}
</script>

<template>
  <div class="app">
    <AppHeader />
    <ConnectionBanner />

    <main class="body">
      <!-- Metric cards -->
      <section class="cards-grid">
        <MetricCard v-for="s in SYMBOLS" :key="s" :symbol="s" />
      </section>

      <!-- Price chart + detail -->
      <section class="main-row">
        <PriceChart />
        <DetailPanel />
      </section>

      <!-- Secondary charts -->
      <section class="secondary-row">
        <VolumeChart />
        <ChangeChart />
      </section>

      <!-- Activity feed -->
      <ActivityFeed />

      <!-- Keyboard shortcut hint -->
      <div class="shortcuts">
        <span>SHORTCUTS:</span>
        <kbd>Space</kbd> pause
        <kbd>T</kbd> theme
        <kbd>1-4</kbd> range
        <kbd>A</kbd> area
        <kbd>L</kbd> line
        <kbd>C</kbd> candle
        <kbd>R</kbd> radar
        <kbd>Esc</kbd> clear
      </div>

      <footer class="footer">NEXUS TERMINAL · REAL-TIME CRYPTO ANALYTICS · {{ new Date().getFullYear() }}</footer>
    </main>

    <ToastNotifications />
  </div>
</template>

<style scoped>
.app  { min-height: 100vh; display: flex; flex-direction: column; }

.body {
  padding: clamp(10px, 2vw, 16px) clamp(12px, 2.5vw, 20px);
  display: flex;
  flex-direction: column;
  gap: clamp(10px, 1.5vw, 14px);
  flex: 1;
}

/* ── Metric cards ─────────────────────────────────── */
.cards-grid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: clamp(6px, 1vw, 10px);
}

/* ── Main row: price chart + detail panel ─────────── */
.main-row {
  display: grid;
  grid-template-columns: 1fr 240px;
  gap: clamp(10px, 1.5vw, 14px);
  align-items: start;
}

/* ── Secondary charts: volume + change ───────────── */
.secondary-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: clamp(10px, 1.5vw, 14px);
}

/* ── Shortcuts bar ───────────────────────────────── */
.shortcuts {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  flex-wrap: wrap;
  font-size: 9px;
  color: var(--text-dim);
  padding: 2px 0;
}

kbd {
  background: var(--bg3);
  border: 1px solid var(--border);
  border-radius: 3px;
  padding: 1px 5px;
  font-family: inherit;
  font-size: 9px;
}

.footer {
  font-size: 9px;
  color: var(--text-dim);
  text-align: center;
  padding-bottom: 8px;
  letter-spacing: 0.1em;
}

/* ── Large tablet: shrink detail panel ───────────── */
@media (max-width: 1100px) {
  .main-row { grid-template-columns: 1fr 200px; }
}

/* ── Tablet: stack main row, keep secondary side by side */
@media (max-width: 860px) {
  .main-row { grid-template-columns: 1fr; }
  .cards-grid { grid-template-columns: repeat(3, 1fr); }
  .shortcuts { display: none; }
}

/* ── Small tablet: stack secondary row too ───────── */
@media (max-width: 640px) {
  .secondary-row { grid-template-columns: 1fr; }
  .cards-grid { grid-template-columns: repeat(3, 1fr); }
}

/* ── Mobile ──────────────────────────────────────── */
@media (max-width: 480px) {
  .cards-grid { grid-template-columns: repeat(2, 1fr); }
  .body { padding: 10px 12px; gap: 10px; }
}
</style>
