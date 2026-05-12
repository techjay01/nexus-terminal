<script setup lang="ts">
import { computed } from 'vue'
import { useMarketStore } from '@/stores/market'
import { fmtPrice, fmtPct, fmtVolume } from '@/utils/format'
import { MARKET_CAP } from '@/composables/useStream'
import type { AssetSymbol } from '@/types/market'

const store = useMarketStore()

const sym    = computed(() => store.selectedSymbol as AssetSymbol)
const price  = computed(() => store.latestTick?.prices[sym.value] ?? 0)
const change = computed(() => store.latestTick?.changes[sym.value] ?? 0)
const vol    = computed(() => store.latestTick?.vol[sym.value] ?? 0)
const high   = computed(() => store.latestTick?.high[sym.value] ?? 0)
const low    = computed(() => store.latestTick?.low[sym.value] ?? 0)
const prev   = computed(() => store.prevTick?.prices[sym.value] ?? null)
const isUp   = computed(() => change.value >= 0)

const stats = computed(() => [
  ['SESSION HIGH', high.value ? fmtVolume(high.value) : '—'],
  ['SESSION LOW',  low.value  ? fmtVolume(low.value)  : '—'],
  ['VOLUME',       fmtVolume(vol.value)],
  ['MKT CAP',      fmtVolume(price.value * (MARKET_CAP[sym.value] ?? 1e6))],
  ['PREV TICK',    prev.value ? fmtPrice(prev.value, sym.value) : '—'],
  ['SPREAD',       price.value ? `$${(price.value * 0.0002).toFixed(4)}` : '—'],
])
</script>

<template>
  <div class="panel detail">
    <div class="panel-title">◈ {{ sym }} DETAIL</div>

    <template v-if="store.isLoading">
      <div class="skeleton" style="height:60px;margin-bottom:12px" />
      <div class="stats-grid">
        <div v-for="i in 6" :key="i" class="skeleton" style="height:44px" />
      </div>
    </template>

    <template v-else>
      <div class="price-block">
        <div class="price-lg" :style="{ color: isUp ? 'var(--success)' : 'var(--danger)' }">
          {{ fmtPrice(price, sym) }}
        </div>
        <div class="change-badge text-sm" :class="isUp ? 'up' : 'down'">
          {{ isUp ? '▲' : '▼' }} {{ fmtPct(Math.abs(change)) }}
        </div>
      </div>

      <div class="stats-grid">
        <div v-for="[label, val] in stats" :key="label" class="stat-box">
          <div class="label-sm stat-label">{{ label }}</div>
          <div class="text-sm stat-val">{{ val }}</div>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.detail { display: flex; flex-direction: column; gap: 12px; }
.price-block { text-align: center; padding: 8px 0; }
.change-badge { margin-top: 4px; font-weight: 600; }
.change-badge.up   { color: var(--success); }
.change-badge.down { color: var(--danger); }
.stats-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
.stat-box { background: var(--card-hover); border-radius: 5px; padding: 7px 9px; border: 1px solid var(--border); }
.stat-label { color: var(--text-dim); letter-spacing: 0.08em; margin-bottom: 3px; }
.stat-val   { font-weight: 600; color: var(--text); }
</style>
