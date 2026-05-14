<script setup lang="ts">
import { ref, computed, watch, nextTick } from 'vue'
import { useMarketStore } from '@/stores/market'
import { fmtMs } from '@/utils/format'
import type { SeverityFilter } from '@/types/market'

const store = useMarketStore()
const feedEl = ref<HTMLElement | null>(null)
const userScrolled = ref(false)

const filters: SeverityFilter[] = ['ALL', 'INFO', 'WARN', 'ALERT', 'CRITICAL']
const SEV_COL: Record<string, string> = {
  INFO:'#38bdf8', WARN:'#f59e0b', ALERT:'#f97316', CRITICAL:'#ef4444',
}
const TYPE_ICON: Record<string, string> = {
  transaction:'💱', alert:'⚡', metric:'📊', log:'📋',
}

// Auto-scroll to top on new events unless user is scrolling
watch(() => store.filteredEvents.length, async () => {
  if (userScrolled.value) return
  await nextTick()
  if (feedEl.value) feedEl.value.scrollTop = 0
})

function onScroll() {
  if (!feedEl.value) return
  userScrolled.value = feedEl.value.scrollTop > 40
}

function scrollToTop() {
  if (feedEl.value) feedEl.value.scrollTop = 0
  userScrolled.value = false
}

// Virtual scroll — only render visible slice
const PAGE_SIZE = 40
const page = ref(1)
const virtualItems = computed(() => store.filteredEvents.slice(0, PAGE_SIZE * page.value))

function onFeedScroll() {
  onScroll()
  if (!feedEl.value) return
  const { scrollTop, scrollHeight, clientHeight } = feedEl.value
  if (scrollHeight - scrollTop - clientHeight < 80) {
    page.value++
  }
}

const emptyMessage = computed(() => {
  if (store.isLoading) return null
  if (store.filteredEvents.length === 0 && store.eventSearch) return 'No events match your search'
  if (store.filteredEvents.length === 0) return 'No events yet — stream is active'
  return null
})
</script>

<template>
  <div class="panel feed-panel">
    <div class="panel-title">
      <span>◈ LIVE EVENT STREAM</span>
      <span class="event-count">{{ store.filteredEvents.length }} events</span>
    </div>

    <!-- Controls row -->
    <div class="controls-row">
      <div class="filter-row">
        <button v-for="f in filters" :key="f" class="sev-btn"
          :class="{ active: store.eventFilter === f }"
          :style="{
            borderColor: store.eventFilter === f ? (SEV_COL[f] ?? 'var(--accent)') : 'var(--border)',
            color: store.eventFilter === f ? (SEV_COL[f] ?? 'var(--accent)') : 'var(--text-muted)',
            background: store.eventFilter === f ? (SEV_COL[f] ?? '#38bdf8') + '18' : 'transparent',
          }"
          @click="store.eventFilter = f">{{ f }}</button>
      </div>
      <input v-model="store.eventSearch" class="search-input" placeholder="Search events…"
        type="search" aria-label="Search events" />
    </div>

    <!-- Feed list with virtual scroll -->
    <div ref="feedEl" class="feed-list" @scroll="onFeedScroll">
      <div v-if="store.isLoading" class="feed-skeleton">
        <div v-for="i in 6" :key="i" class="skeleton" style="height:32px" />
      </div>

      <div v-else-if="emptyMessage" class="empty-state">
        <div class="empty-icon">📭</div>
        <div>{{ emptyMessage }}</div>
      </div>

      <TransitionGroup v-else name="feed" tag="div" class="feed-items">
        <div v-for="ev in virtualItems" :key="ev.id" class="feed-item"
          :style="{ borderLeftColor: SEV_COL[ev.severity] }">
          <span class="ts">{{ fmtMs(ev.ts) }}</span>
          <span class="type-icon">{{ TYPE_ICON[ev.type] ?? '📋' }}</span>
          <span class="sev" :style="{ color: SEV_COL[ev.severity] }">{{ ev.severity }}</span>
          <span class="msg">{{ ev.message }}</span>
          <span v-if="ev.value" class="ev-val">${{ ev.value.toFixed(2) }}</span>
        </div>
      </TransitionGroup>

      <!-- Infinite scroll sentinel -->
      <div v-if="virtualItems.length < store.filteredEvents.length" class="load-more">
        ↓ {{ store.filteredEvents.length - virtualItems.length }} more
      </div>
    </div>

    <!-- Scroll lock indicator -->
    <transition name="fade">
      <button v-if="userScrolled" class="scroll-top-btn" @click="scrollToTop">
        ↑ Back to live
      </button>
    </transition>
  </div>
</template>

<style scoped>
.feed-panel { display: flex; flex-direction: column; gap: 10px; height: clamp(240px, 32vw, 300px); }
.event-count { margin-left: auto; font-size: 9px; color: var(--text-dim); }
.controls-row { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.filter-row { display: flex; gap: 4px; flex-wrap: wrap; }
.sev-btn {
  font-size: 9px; padding: 2px 8px; border-radius: 4px; border: 1px solid;
  cursor: pointer; font-family: 'JetBrains Mono', monospace; font-weight: 700; transition: all 0.1s;
}
.search-input {
  background: var(--bg3); border: 1px solid var(--border); color: var(--text);
  border-radius: 5px; padding: 3px 10px; font-family: 'JetBrains Mono', monospace;
  font-size: 10px; flex: 1; min-width: 120px; max-width: 220px;
  transition: border-color 0.15s; margin-left: auto; 
}
.search-input:focus { outline: none; border-color: var(--accent); }
.search-input::placeholder { color: var(--text-dim); }
.feed-list {
  flex: 1; overflow-y: auto; display: flex; flex-direction: column;
  gap: 2px; position: relative;
}
.feed-skeleton { display: flex; flex-direction: column; gap: 4px; }
.feed-items { display: flex; flex-direction: column; gap: 2px; }
.feed-item {
  display: flex; gap: 8px; align-items: center;
  padding: 5px 9px; border-radius: 4px;
  background: var(--card-hover); border-left: 2px solid;
  min-height: 28px; flex-shrink: 0;
}
.ts        { font-size: 8px; color: var(--text-dim); font-family: monospace; white-space: nowrap; min-width: 86px; }
.type-icon { font-size: 10px; flex-shrink: 0; }
.sev       { font-size: 9px; font-weight: 700; min-width: 52px; flex-shrink: 0; }
.msg       { font-size: 10px; color: var(--text-muted); flex: 1; }
.ev-val    { font-size: 9px; color: var(--text-dim); white-space: nowrap; }
.empty-state { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 32px; color: var(--text-dim); font-size: 11px; }
.empty-icon { font-size: 24px; }
.load-more { text-align: center; padding: 8px; font-size: 9px; color: var(--text-dim); }
.scroll-top-btn {
  position: absolute; bottom: 12px; right: 12px;
  background: var(--accent); color: #0f1117;
  border: none; border-radius: 4px; padding: 4px 12px;
  font-size: 10px; font-weight: 700; cursor: pointer;
  font-family: 'JetBrains Mono', monospace;
}
.feed-enter-active { animation: feedIn 0.2s ease; }
@keyframes feedIn { from { opacity:0; transform:translateY(-4px); } to { opacity:1; transform:none; } }
.fade-enter-active, .fade-leave-active { transition: opacity 0.2s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }
@media (max-width: 430px) {
  .controls-row {
    flex-direction: column;
    align-items: stretch;
  }
  .search-input {
    order: -1;          /* puts it above filters */
    margin-left: 0;
    width: 100%;
    max-width: 100%;
  }
}
</style>
