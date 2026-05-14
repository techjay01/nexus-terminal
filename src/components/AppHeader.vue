<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useMarketStore } from '@/stores/market'
import type { TimeRange } from '@/types/market'

const store = useMarketStore()
const blink = ref(true)
let blinkInterval: ReturnType<typeof setInterval> | null = null

const isMobile = ref(false)
const isMenuOpen = ref(false)
const actionsWrapper = ref<HTMLElement | null>(null)

function checkWidth() {
  isMobile.value = window.innerWidth <= 900
  if (!isMobile.value) isMenuOpen.value = false
}

onMounted(() => {
  blinkInterval = setInterval(() => {
    blink.value = !blink.value
  }, 700)

  checkWidth()
  window.addEventListener('resize', checkWidth)
  document.addEventListener('click', handleClickOutside)
})
onUnmounted(() => {
  if (blinkInterval) clearInterval(blinkInterval)
  window.removeEventListener('resize', checkWidth)
  document.removeEventListener('click', handleClickOutside)
})

function handleClickOutside(e: MouseEvent) {
  if (actionsWrapper.value && !actionsWrapper.value.contains(e.target as Node)) {
    isMenuOpen.value = false
  }
}

function toggleStream() {
  store.toggleStream?.()
  isMenuOpen.value = false
}

function simulateTest() {
  store.simulateConnectionError?.()
  isMenuOpen.value = false
}

function toggleTheme() {
  store.toggleTheme?.()
  isMenuOpen.value = false
}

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
          <div class="brand-sub">REAL-TIME ANALYTICS v1.0</div>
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

    <!-- RIGHT SIDE -->
    <div class="header-right">

      <!-- DESKTOP CONTROLS -->
      <template v-if="!isMobile">
        <div class="ctrl-group">
          <button
            v-for="r in ranges"
            :key="r.value"
            class="btn"
            :class="{ active: store.timeRange === r.value }"
            @click="store.timeRange = r.value"
          >
            {{ r.label }}
          </button>
        </div>

        <div class="divider" />

        <div class="ctrl-group">
          <button
            v-for="t in ['area','line','candlestick','radar']"
            :key="t"
            class="btn"
            :class="{ active: store.chartType === t }"
            @click="store.chartType = (t as any)"
          >
            {{ t.toUpperCase().slice(0,4) }}
          </button>
        </div>

        <div class="divider" />

        <div class="ctrl-group">
          <button class="btn"
            :class="{ danger: store.connection.status === 'live' }"
            @click="toggleStream">
            {{ store.connection.status === 'live' ? '⏸ PAUSE' : '▶ RESUME' }}
          </button>

          <button class="btn"
            @click="simulateTest"
            title="Simulate connection drop">
            ⚡
          </button>

          <button class="btn"
            @click="toggleTheme"
            title="Toggle theme (T)">
            {{ store.theme === 'dark' ? '☀️ LIGHT' : '🌙 DARK' }}
          </button>
        </div>
      </template>

      <!-- MOBILE HAMBURGER -->
      <div v-else class="actions-wrapper" ref="actionsWrapper">

        <button class="hamburger" @click="isMenuOpen = !isMenuOpen">
          ☰
        </button>

        <transition name="dropdown">
          <div v-if="isMenuOpen" class="dropdown-menu">

            <!-- TIME RANGE -->
            <div class="dropdown-section">
              <div class="dropdown-title">TIME RANGE</div>
              <button
                v-for="r in ranges"
                :key="r.value"
                class="btn"
                :class="{ active: store.timeRange === r.value }"
                @click="store.timeRange = r.value; isMenuOpen = false"
              >
                {{ r.label }}
              </button>
            </div>

            <!-- CHART TYPE -->
            <div class="dropdown-section">
              <div class="dropdown-title">CHART TYPE</div>
              <button
                v-for="t in ['area','line','candlestick','radar']"
                :key="t"
                class="btn"
                :class="{ active: store.chartType === t }"
                @click="store.chartType = (t as any); isMenuOpen = false"
              >
                {{ t.toUpperCase().slice(0,4) }}
              </button>
            </div>

            <!-- ACTIONS -->
            <div class="dropdown-section">
              <div class="dropdown-title">ACTIONS</div>

              <button class="btn" :class="{ danger: store.connection.status === 'live' }"
                @click="toggleStream">
                {{ store.connection.status === 'live' ? '⏸ PAUSE' : '▶ RESUME' }}
              </button>

              <button class="btn" @click="simulateTest">
                ⚡ CONNECTION TEST
              </button>

              <button class="btn" @click="toggleTheme">
                {{ store.theme === 'dark' ? '☀️ LIGHT' : '🌙 DARK' }}
              </button>
            </div>

          </div>
        </transition>
      </div>
    </div>
  </header>
</template>

<style scoped>
.header {
  padding: clamp(8px, 1.5vw, 12px) clamp(12px, 2vw, 20px);
  border-bottom: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  position: sticky;
  top: 0;
  z-index: 100;
  background: var(--bg1);
  backdrop-filter: blur(8px);
}

.header-left {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  flex: 1;
  min-width: 0;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 6px;
}

.brand { display: flex; align-items: center; gap: 10px; }
.brand-icon { font-size: 18px; color: var(--accent); flex-shrink: 0; }
.brand-name {
  font-size: clamp(10px, 1.5vw, 13px);
  font-weight: 700;
  color: var(--text);
  font-family: 'Space Grotesk', sans-serif;
  white-space: nowrap;
}
.brand-sub {
  font-size: clamp(7px, 0.9vw, 9px);
  color: var(--text-dim);
  letter-spacing: 0.15em;
  white-space: nowrap;
}

.divider {
  width: 1px;
  height: 24px;
  background: var(--border);
  flex-shrink: 0;
}

.status-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: clamp(9px, 1vw, 11px);
  color: var(--text-muted);
  flex-wrap: wrap;
}

.status-indicator {
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 700;
}

.status-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  transition: background 0.3s;
  flex-shrink: 0;
}

.retry-badge {
  font-size: 8px;
  background: rgba(249, 115, 22, 0.2);
  color: #f97316;
  padding: 1px 5px;
  border-radius: 3px;
}

.stat b { color: var(--text); }
.ctrl-group { display: flex; gap: 3px; flex-wrap: wrap; }

.actions-wrapper {
  position: relative;
  display: inline-block;
}

/* hamburger button */
.hamburger {
  background: rgba(128,128,128,0.08);
  border: 1px solid var(--border);
  color: var(--text);
  border-radius: 5px;
  padding: 4px 8px;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.15s;
}

.hamburger:hover {
  background: rgba(128,128,128,0.15);
}

/* dropdown */
.dropdown-menu {
  position: absolute;
  right: 0;
  top: 120%;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px;
  background: var(--bg3);
  border: 1px solid var(--border);
  border-radius: 8px;
  min-width: 200px;
  z-index: 50;
  box-shadow: 0 10px 30px rgba(0,0,0,0.25);
}

.dropdown-section {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.dropdown-title {
  font-size: 9px;
  color: var(--text-dim);
  letter-spacing: 0.12em;
}

/* reuse your existing button style */
.dropdown-menu .btn {
  width: 100%;
  text-align: left;
}

/* animation */
.dropdown-enter-active,
.dropdown-leave-active {
  transition: all 0.15s ease;
}

.dropdown-enter-from,
.dropdown-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

/* Tablet — hide status stats, shrink buttons */
@media (max-width: 1050px) {
  .ctrl-group .btn, .btn { padding: 3px 7px; font-size: 9px; }
}

/* Mobile — stack left and right, full width controls */
@media (max-width: 900px) {
  .header { flex-direction: row; align-items: center; justify-content: space-between; flex-wrap: wrap;}
  .header-left { flex: 1; min-width: 0; }
  .header-right { width: auto; justify-content: flex-end; }
}
</style>