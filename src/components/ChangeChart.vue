<script setup lang="ts">
import { computed } from 'vue'
import VChart from 'vue-echarts'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { BarChart } from 'echarts/charts'
import { GridComponent, TooltipComponent, MarkLineComponent } from 'echarts/components'
import { useMarketStore } from '@/stores/market'
import { getTooltipStyle, getAxisLabelColor, getSplitLineColor, getAxisLineColor } from '@/utils/chartTheme'

use([CanvasRenderer, BarChart, GridComponent, TooltipComponent, MarkLineComponent])

const store = useMarketStore()

const option = computed(() => {
  const tip = getTooltipStyle(store.theme)
  const axisColor = getAxisLabelColor(store.theme)
  const splitColor = getSplitLineColor(store.theme)
  const axisLineColor = getAxisLineColor(store.theme)

  return {
    backgroundColor: 'transparent', animation: false,
    grid: { top: 8, right: 8, bottom: 24, left: 58 },
    tooltip: {
      ...tip,
      formatter: (p: any) => `<span style="color:${axisColor}">${p.name}</span><br/>Change: <b style="color:${tip.textStyle.color}">${p.value > 0 ? '+' : ''}${Number(p.value).toFixed(4)}%</b>`,
    },
    xAxis: {
      type: 'category', data: store.changeData.map(d => d.symbol),
      axisLine: { lineStyle: { color: axisLineColor } }, axisTick: { show: false },
      axisLabel: { color: axisColor, fontSize: 9, fontFamily: 'JetBrains Mono' },
    },
    yAxis: {
      type: 'value',
      splitLine: { lineStyle: { color: splitColor, type: 'dashed' } },
      axisLabel: {
        color: axisColor, fontSize: 9, fontFamily: 'JetBrains Mono',
        formatter: (v: number) => `${Number(v).toFixed(3)}%`,
      },
    },
    series: [{
      type: 'bar', barMaxWidth: 40,
      data: store.changeData.map(d => ({
        value: d.change,
        itemStyle: {
          color: d.change >= 0 ? 'rgba(34,197,94,0.25)' : 'rgba(239,68,68,0.25)',
          borderColor: d.change >= 0 ? '#22c55e' : '#ef4444',
          borderWidth: 1, borderRadius: d.change >= 0 ? [3, 3, 0, 0] : [0, 0, 3, 3],
        },
      })),
      markLine: {
        silent: true, symbol: 'none',
        data: [{ yAxis: 0 }],
        lineStyle: { color: splitColor, type: 'solid' },
        label: { show: false },
      },
    }],
  }
})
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
