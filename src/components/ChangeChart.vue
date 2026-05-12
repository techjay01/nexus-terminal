<script setup lang="ts">
import { computed } from 'vue'
import VChart from 'vue-echarts'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { BarChart } from 'echarts/charts'
import { GridComponent, TooltipComponent, MarkLineComponent } from 'echarts/components'
import { useMarketStore } from '@/stores/market'

use([CanvasRenderer, BarChart, GridComponent, TooltipComponent, MarkLineComponent])

const store = useMarketStore()

const option = computed(() => ({
  backgroundColor: 'transparent', animation: false,
  grid: { top: 8, right: 8, bottom: 24, left: 58 },
  tooltip: {
    backgroundColor: 'var(--bg3)', borderColor: 'rgba(56,189,248,0.25)', borderWidth: 1,
    textStyle: { color: '#e2e8f0', fontSize: 11, fontFamily: 'JetBrains Mono' },
    formatter: (p: any) => `${p.name}<br/>Change: <b>${p.value > 0 ? '+' : ''}${Number(p.value).toFixed(4)}%</b>`,
  },
  xAxis: {
    type: 'category', data: store.changeData.map(d => d.symbol),
    axisLine: { lineStyle: { color: 'var(--border)' } }, axisTick: { show: false },
    axisLabel: { color: 'var(--text-muted,#64748b)', fontSize: 9, fontFamily: 'JetBrains Mono' },
  },
  yAxis: {
    type: 'value',
    splitLine: { lineStyle: { color: 'var(--border)', type: 'dashed' } },
    axisLabel: { color: 'var(--text-muted,#64748b)', fontSize: 9, fontFamily: 'JetBrains Mono',
      formatter: (v: number) => `${Number(v).toFixed(3)}%` },
  },
  series: [{
    type: 'bar', barMaxWidth: 40,
    data: store.changeData.map(d => ({
      value: d.change,
      itemStyle: {
        color: d.change >= 0 ? 'rgba(34,197,94,0.25)' : 'rgba(239,68,68,0.25)',
        borderColor: d.change >= 0 ? '#22c55e' : '#ef4444',
        borderWidth: 1, borderRadius: d.change >= 0 ? [3,3,0,0] : [0,0,3,3],
      },
    })),
    markLine: {
      silent: true, symbol: 'none',
      data: [{ yAxis: 0 }],
      lineStyle: { color: 'rgba(255,255,255,0.12)', type: 'solid' },
      label: { show: false },
    },
  }],
}))
</script>

<template>
  <div class="panel">
    <div class="panel-title">◈ TICK CHANGE (%)</div>
    <div v-if="store.isLoading" class="skeleton" style="height:150px" />
    <v-chart v-else class="chart" :option="option" autoresize />
  </div>
</template>

<style scoped>
.chart { width: 100%; height: clamp(120px,18vw,150px); }
</style>
