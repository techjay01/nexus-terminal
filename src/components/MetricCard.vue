<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useMarketStore } from '@/stores/market'
import { fmtPrice, fmtPct, fmtVolume } from '@/utils/format'
import type { AssetSymbol } from '@/types/market'

const props = defineProps<{ symbol: AssetSymbol }>()
const store = useMarketStore()

const price      = computed(() => store.latestTick?.prices[props.symbol] ?? 0)
const change     = computed(() => store.latestTick?.changes[props.symbol] ?? 0)
const vol        = computed(() => store.latestTick?.vol[props.symbol] ?? 0)
const isUp       = computed(() => change.value >= 0)
const isSelected = computed(() => store.selectedSymbol === props.symbol)

// Animated counter flash
const flash = ref<'up' | 'down' | null>(null)
watch(price, (n, o) => {
  if (o === 0) return
  flash.value = n > o ? 'up' : 'down'
  setTimeout(() => { flash.value = null }, 400)
})

const sparkPoints = computed(() => {
  const data = store.history.slice(-24).map(h => h.prices[props.symbol]).filter(Boolean)
  if (data.length < 2) return ''
  const mn = Math.min(...data), mx = Math.max(...data), range = mx - mn || 1
  const w = 78, h = 30
  return data.map((v, i) => {
    const x = (i / (data.length - 1)) * w
    const y = h - ((v - mn) / range) * (h - 4) - 2
    return `${x},${y}`
  }).join(' ')
})
</script>

<template>
  <div class="metric-card" :class="{ selected: isSelected, flash_up: flash==='up', flash_down: flash==='down' }"
    @click="store.selectedSymbol = symbol" role="button" :aria-label="`Select ${symbol}`" tabindex="0"
    @keydown.enter="store.selectedSymbol = symbol">
    <div v-if="isSelected" class="top-bar" />

    <div class="card-top">
      <div>
        <div class="label-sm sym-label">{{ symbol }}/USDT</div>
        <div class="price-md price-val">
          <template v-if="store.isLoading">
            <div class="skeleton" style="width:80px;height:18px" />
          </template>
          <template v-else>{{ fmtPrice(price, symbol) }}</template>
        </div>
      </div>
      <svg width="78" height="30" style="overflow:visible" aria-hidden="true">
        <defs>
          <linearGradient :id="`spark-grad-${symbol}`" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" :stop-color="isUp ? '#22c55e' : '#ef4444'" stop-opacity="0.3"/>
            <stop offset="100%" :stop-color="isUp ? '#22c55e' : '#ef4444'" stop-opacity="0"/>
          </linearGradient>
        </defs>
        <polyline v-if="sparkPoints" :points="sparkPoints"
          fill="none" :stroke="isUp ? '#22c55e' : '#ef4444'"
          stroke-width="1.5" stroke-linejoin="round" />
      </svg>
    </div>

    <div class="card-bottom">
      <span class="badge text-sm" :class="isUp ? 'up' : 'down'">
        {{ isUp ? '▲' : '▼' }} {{ fmtPct(Math.abs(change)) }}
      </span>
      <span class="label-sm vol">{{ fmtVolume(vol) }}</span>
    </div>
  </div>
</template>

<style scoped>
.metric-card {
  background: var(--bg2); border: 1px solid var(--border); border-radius: 9px;
  padding: clamp(8px,1.5vw,12px) clamp(10px,2vw,14px);
  cursor: pointer; transition: all 0.15s; position: relative; overflow: hidden;
}
.metric-card:hover { border-color: var(--border-hi); transform: translateY(-1px); box-shadow: var(--shadow); }
.metric-card:focus-visible { outline: 2px solid var(--accent); }
.metric-card.selected { background: color-mix(in srgb, var(--accent) 8%, var(--bg2)); border-color: rgba(56,189,248,0.45); }
.metric-card.flash_up   { animation: flashUp 0.4s ease; }
.metric-card.flash_down { animation: flashDown 0.4s ease; }
@keyframes flashUp   { 0%,100%{background:var(--bg2)} 50%{background:rgba(34,197,94,0.1)} }
@keyframes flashDown { 0%,100%{background:var(--bg2)} 50%{background:rgba(239,68,68,0.1)} }
.top-bar { position:absolute; top:0; left:0; right:0; height:2px; background:linear-gradient(90deg,transparent,var(--accent),transparent); }
.card-top { display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:8px; }
.sym-label { color: var(--text-dim); letter-spacing:0.1em; font-weight:700; margin-bottom:3px; }
.price-val { color: var(--text); letter-spacing:-0.5px; }
.card-bottom { display:flex; justify-content:space-between; align-items:center; }
.badge { font-weight:700; padding:2px 7px; border-radius:3px; }
.badge.up   { color:#22c55e; background:rgba(34,197,94,0.1); }
.badge.down { color:#ef4444; background:rgba(239,68,68,0.1); }
.vol { color: var(--text-dim); }
</style>
