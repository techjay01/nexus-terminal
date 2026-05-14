<script setup lang="ts">
import { computed } from 'vue'
import VChart from 'vue-echarts'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { BarChart } from 'echarts/charts'
import { GridComponent, TooltipComponent } from 'echarts/components'
import { useMarketStore } from '@/stores/market'
import { SYMBOL_COLORS } from '@/composables/useStream'
import { getTooltipStyle, getAxisLabelColor, getSplitLineColor, getAxisLineColor } from '@/utils/chartTheme'
import type { AssetSymbol } from '@/types/market'

use([CanvasRenderer, BarChart, GridComponent, TooltipComponent])

const store = useMarketStore()

const option = computed(() => {
  const tip = getTooltipStyle(store.theme)
  const axisColor = getAxisLabelColor(store.theme)
  const splitColor = getSplitLineColor(store.theme)
  const axisLineColor = getAxisLineColor(store.theme)

  return {
    backgroundColor: 'transparent', animation: false,
    grid: { top: 8, right: 8, bottom: 24, left: 48 },
    tooltip: {
      ...tip,
      formatter: (p: any) => `<span style="color:${axisColor}">${p.name}</span><br/>Vol: <b style="color:${tip.textStyle.color}">$${p.value}M</b>`,
    },
    xAxis: {
      type: 'category', data: store.volumeData.map(d => d.symbol),
      axisLine: { lineStyle: { color: axisLineColor } }, axisTick: { show: false },
      axisLabel: { color: axisColor, fontSize: 9, fontFamily: 'JetBrains Mono' },
    },
    yAxis: {
      type: 'value',
      splitLine: { lineStyle: { color: splitColor, type: 'dashed' } },
      axisLabel: { color: axisColor, fontSize: 9, fontFamily: 'JetBrains Mono', formatter: (v: number) => `${v}M` },
    },
    series: [{
      type: 'bar', barMaxWidth: 40,
      data: store.volumeData.map(d => ({
        value: d.vol,
        itemStyle: {
          color: SYMBOL_COLORS[d.symbol as AssetSymbol] + '35',
          borderColor: SYMBOL_COLORS[d.symbol as AssetSymbol],
          borderWidth: 1, borderRadius: [3, 3, 0, 0],
        },
      })),
    }],
  }
})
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
