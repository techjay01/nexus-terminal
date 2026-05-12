<script setup lang="ts">
import { computed } from 'vue'
import VChart from 'vue-echarts'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { BarChart } from 'echarts/charts'
import { GridComponent, TooltipComponent } from 'echarts/components'
import { useMarketStore } from '@/stores/market'
import { SYMBOL_COLORS } from '@/composables/useStream'
import type { AssetSymbol } from '@/types/market'

use([CanvasRenderer, BarChart, GridComponent, TooltipComponent])

const store = useMarketStore()

const option = computed(() => ({
  backgroundColor: 'transparent', animation: false,
  grid: { top: 8, right: 8, bottom: 24, left: 48 },
  tooltip: {
    backgroundColor: 'var(--bg3)', borderColor: 'rgba(56,189,248,0.25)', borderWidth: 1,
    textStyle: { color: '#e2e8f0', fontSize: 11, fontFamily: 'JetBrains Mono' },
    formatter: (p: any) => `${p.name}<br/>Vol: <b>$${p.value}M</b>`,
  },
  xAxis: {
    type: 'category', data: store.volumeData.map(d => d.symbol),
    axisLine: { lineStyle: { color: 'var(--border)' } }, axisTick: { show: false },
    axisLabel: { color: 'var(--text-muted,#64748b)', fontSize: 9, fontFamily: 'JetBrains Mono' },
  },
  yAxis: {
    type: 'value',
    splitLine: { lineStyle: { color: 'var(--border)', type: 'dashed' } },
    axisLabel: { color: 'var(--text-muted,#64748b)', fontSize: 9, fontFamily: 'JetBrains Mono', formatter: (v: number) => `${v}M` },
  },
  series: [{
    type: 'bar', barMaxWidth: 40,
    data: store.volumeData.map(d => ({
      value: d.vol,
      itemStyle: {
        color: SYMBOL_COLORS[d.symbol as AssetSymbol] + '35',
        borderColor: SYMBOL_COLORS[d.symbol as AssetSymbol],
        borderWidth: 1, borderRadius: [3,3,0,0],
      },
    })),
  }],
}))
</script>

<template>
  <div class="panel">
    <div class="panel-title">◈ VOLUME (USD M)</div>
    <div v-if="store.isLoading" class="skeleton" style="height:150px" />
    <v-chart v-else class="chart" :option="option" autoresize />
  </div>
</template>

<style scoped>
.chart { width: 100%; height: clamp(120px,18vw,150px); }
</style>
