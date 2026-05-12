<script setup lang="ts">
import { computed } from 'vue'
import { useMarketStore } from '@/stores/market'

const store = useMarketStore()

const show = computed(() =>
  store.connection.status === 'error' ||
  store.connection.status === 'reconnecting' ||
  store.connection.status === 'connecting'
)

const msg = computed(() => {
  const s = store.connection.status
  if (s === 'error') return `⚠ Connection lost — ${store.connection.lastError ?? 'unknown error'}`
  if (s === 'reconnecting') return `↻ Reconnecting… (attempt ${store.connection.retries + 1})`
  if (s === 'connecting') return '↻ Establishing connection…'
  return ''
})

const col = computed(() => {
  const s = store.connection.status
  if (s === 'error') return '#ef4444'
  return '#f59e0b'
})
</script>

<template>
  <transition name="banner">
    <div v-if="show" class="banner" :style="{ background: col + '18', borderColor: col }">
      <span :style="{ color: col }">{{ msg }}</span>
      <button v-if="store.connection.status === 'error'" class="btn retry-btn"
        @click="store.startStream()">Retry now</button>
    </div>
  </transition>
</template>

<style scoped>
.banner {
  padding: 8px 16px; border-bottom: 1px solid; border-top: none;
  display: flex; align-items: center; justify-content: space-between;
  font-size: 11px; font-weight: 600;
}
.retry-btn { padding: 2px 10px; font-size: 10px; }
.banner-enter-active, .banner-leave-active { transition: all 0.25s ease; }
.banner-enter-from, .banner-leave-to { opacity: 0; transform: translateY(-4px); }
</style>
