<script setup lang="ts">
import { useMarketStore } from '@/stores/market'
const store = useMarketStore()

const SEV_COL: Record<string, string> = {
  INFO:'#38bdf8', WARN:'#f59e0b', ALERT:'#f97316', CRITICAL:'#ef4444',
}
</script>

<template>
  <teleport to="body">
    <div class="toast-container" aria-live="polite">
      <TransitionGroup name="toast">
        <div v-for="t in store.toasts" :key="t.id" class="toast"
          :style="{ borderLeftColor: SEV_COL[t.severity] ?? '#38bdf8' }">
          <span class="toast-sev" :style="{ color: SEV_COL[t.severity] }">⚡ {{ t.severity }}</span>
          <span class="toast-msg">{{ t.message }}</span>
        </div>
      </TransitionGroup>
    </div>
  </teleport>
</template>

<style scoped>
.toast-container {
  position: fixed; bottom: 20px; right: 16px; z-index: 9999;
  display: flex; flex-direction: column; gap: 8px; pointer-events: none;
}
.toast {
  background: var(--bg2); border: 1px solid var(--border);
  border-left: 3px solid; border-radius: 7px; padding: 10px 14px;
  display: flex; flex-direction: column; gap: 3px;
  min-width: 220px; max-width: 320px; box-shadow: 0 4px 20px rgba(0,0,0,0.4);
  pointer-events: auto;
}
.toast-sev { font-size: 9px; font-weight: 700; letter-spacing: 0.08em; }
.toast-msg { font-size: 10px; color: var(--text-muted); }
.toast-enter-active { animation: slideInRight 0.25s ease; }
.toast-leave-active { transition: all 0.3s ease; }
.toast-leave-to { opacity: 0; transform: translateX(20px); }
@keyframes slideInRight { from { opacity:0; transform:translateX(20px); } to { opacity:1; transform:none; } }
</style>
