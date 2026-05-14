<script setup lang="ts">
import { computed } from 'vue'
import VChart from 'vue-echarts'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { LineChart, CandlestickChart, RadarChart } from 'echarts/charts'
import { GridComponent, TooltipComponent, LegendComponent, DataZoomComponent } from 'echarts/components'
import { useMarketStore } from '@/stores/market'
import { SYMBOLS, SYMBOL_COLORS } from '@/composables/useStream'
import { getTooltipStyle, getAxisLabelColor, getSplitLineColor, getAxisLineColor } from '@/utils/chartTheme'
import type { AssetSymbol } from '@/types/market'

use([CanvasRenderer, LineChart, CandlestickChart, RadarChart,
     GridComponent, TooltipComponent, LegendComponent, DataZoomComponent])

const store = useMarketStore()

// Reactive tooltip — recomputes when theme changes
const tooltipStyle = computed(() => getTooltipStyle(store.theme))

const lineOption = computed(() => {
  const data = store.chartData
  const activeSeries = SYMBOLS.filter(s => store.activeDatasets.has(s))
  const isArea = store.chartType === 'area'
  const textColor = tooltipStyle.value.textStyle.color
  const axisColor = getAxisLabelColor(store.theme)
  const splitColor = getSplitLineColor(store.theme)
  const axisLineColor = getAxisLineColor(store.theme)

  return {
    backgroundColor: 'transparent', animation: false,
    grid: { top: 8, right: 12, bottom: 24, left: 58 },
    tooltip: {
      trigger: 'axis',
      ...tooltipStyle.value,
      formatter: (params: any[]) => {
        let s = `<div style="color:${axisColor};margin-bottom:4px">${params[0]?.axisValue}</div>`
        params.forEach(p => {
          s += `<div style="color:${p.color}">${p.seriesName}: <b style="color:${textColor}">$${Number(p.value).toFixed(2)}</b></div>`
        })
        return s
      },
    },
    xAxis: {
      type: 'category', data: data.map(d => d.time),
      axisLine: { lineStyle: { color: axisLineColor } }, axisTick: { show: false },
      axisLabel: { color: axisColor, fontSize: 9, fontFamily: 'JetBrains Mono', interval: 'auto' },
    },
    yAxis: {
      type: 'value',
      splitLine: { lineStyle: { color: splitColor, type: 'dashed' } },
      axisLabel: {
        color: axisColor, fontSize: 9, fontFamily: 'JetBrains Mono',
        formatter: (v: number) => v >= 1000 ? `$${(v / 1000).toFixed(0)}k` : `$${v}`,
      },
    },
    series: activeSeries.map(s => ({
      name: s, type: 'line',
      data: data.map(d => d[s]),
      smooth: true, symbol: 'circle', symbolSize: 4, showSymbol: false,
      lineStyle: { color: SYMBOL_COLORS[s as AssetSymbol], width: 1.5 },
      emphasis: { focus: 'series', lineStyle: { width: 2.5 } },
      areaStyle: isArea ? {
        color: {
          type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
          colorStops: [
            { offset: 0, color: SYMBOL_COLORS[s as AssetSymbol] + '40' },
            { offset: 1, color: SYMBOL_COLORS[s as AssetSymbol] + '00' },
          ],
        },
      } : undefined,
    })),
  }
})

const candleOption = computed(() => {
  const sym = store.selectedSymbol
  const data = store.candles[sym] ?? []
  const axisColor = getAxisLabelColor(store.theme)
  const splitColor = getSplitLineColor(store.theme)
  const axisLineColor = getAxisLineColor(store.theme)
  const textColor = tooltipStyle.value.textStyle.color

  return {
    backgroundColor: 'transparent', animation: false,
    grid: { top: 8, right: 12, bottom: 24, left: 58 },
    tooltip: {
      trigger: 'axis',
      ...tooltipStyle.value,
      formatter: (params: any[]) => {
        const p = params[0]?.data ?? []
        return `<div style="color:${axisColor};margin-bottom:4px">${params[0]?.name}</div>
          <div style="color:${textColor}">O: <b>$${Number(p[1]).toFixed(2)}</b></div>
          <div>H: <b style="color:#22c55e">$${Number(p[4]).toFixed(2)}</b></div>
          <div>L: <b style="color:#ef4444">$${Number(p[3]).toFixed(2)}</b></div>
          <div style="color:${textColor}">C: <b>$${Number(p[2]).toFixed(2)}</b></div>`
      },
    },
    xAxis: {
      type: 'category', data: data.map(c => new Date(c.ts).toLocaleTimeString('en-US', { hour12: false })),
      axisLine: { lineStyle: { color: axisLineColor } }, axisTick: { show: false },
      axisLabel: { color: axisColor, fontSize: 9, fontFamily: 'JetBrains Mono', interval: 'auto' },
    },
    yAxis: {
      type: 'value',
      splitLine: { lineStyle: { color: splitColor, type: 'dashed' } },
      axisLabel: {
        color: axisColor, fontSize: 9, fontFamily: 'JetBrains Mono',
        formatter: (v: number) => `$${Number(v).toFixed(0)}`,
      },
    },
    series: [{
      type: 'candlestick',
      data: data.map(c => [c.open, c.close, c.low, c.high]),
      itemStyle: {
        color: '#22c55e', color0: '#ef4444',
        borderColor: '#22c55e', borderColor0: '#ef4444',
      },
    }],
  }
})

const radarOption = computed(() => {
  const rd = store.radarData
  const axisColor = getAxisLabelColor(store.theme)
  const splitColor = getSplitLineColor(store.theme)

  return {
    backgroundColor: 'transparent', animation: false,
    tooltip: { ...tooltipStyle.value },
    radar: {
      indicator: [
        { name: 'Volume', max: 100 },
        { name: 'Volatility', max: 100 },
        { name: 'Momentum', max: 100 },
      ],
      splitLine: { lineStyle: { color: splitColor } },
      axisLine:  { lineStyle: { color: splitColor } },
      splitArea: { areaStyle: { color: ['rgba(128,128,128,0.04)', 'transparent'] } },
      name: { textStyle: { color: axisColor, fontSize: 10 } },
    },
    series: [{
      type: 'radar', animation: false,
      data: rd.map((d, i) => ({
        name: d.symbol,
        value: [d.vol ?? 0, d.change ?? 0, d.momentum ?? 0],
        lineStyle: { color: Object.values(SYMBOL_COLORS)[i], width: 1.5 },
        areaStyle: { color: Object.values(SYMBOL_COLORS)[i] + '25' },
        itemStyle: { color: Object.values(SYMBOL_COLORS)[i] },
      })),
    }],
  }
})

const activeOption = computed(() => {
  if (store.chartType === 'candlestick') return candleOption.value
  if (store.chartType === 'radar') return radarOption.value
  return lineOption.value
})

function onChartClick(params: any) {
  if (!params.data || store.chartType === 'candlestick' || store.chartType === 'radar') return
  const idx = params.dataIndex
  const tick = store.visibleHistory[idx]
  if (tick) store.setInspectedPoint(store.selectedSymbol, tick)
}
</script>

<template>
  <div class="panel price-panel">
    <div class="panel-title">
      <span>◈ {{ store.chartType === 'candlestick' ? store.selectedSymbol + ' CANDLESTICK' : store.chartType === 'radar' ? 'MULTI-ASSET RADAR' : 'LIVE PRICE STREAMS' }}</span>
      <div v-if="store.chartType !== 'candlestick' && store.chartType !== 'radar'" class="dataset-toggles">
        <button v-for="s in SYMBOLS" :key="s" class="ds-btn"
          :class="{ active: store.activeDatasets.has(s) }"
          :style="{
            borderColor: store.activeDatasets.has(s) ? SYMBOL_COLORS[s] : 'var(--border)',
            color: store.activeDatasets.has(s) ? SYMBOL_COLORS[s] : 'var(--text-dim)',
            background: store.activeDatasets.has(s) ? SYMBOL_COLORS[s] + '18' : 'transparent',
          }"
          @click="store.toggleDataset(s)">{{ s }}</button>
      </div>
    </div>

    <div v-if="store.isLoading" class="skeleton chart-skeleton" />
    <v-chart v-else class="chart" :option="activeOption" autoresize @click="onChartClick" />

    <!-- Inspected point overlay -->
    <transition name="slide-up">
      <div v-if="store.inspectedPoint" class="inspect-bar">
        <span class="inspect-label">INSPECTED:</span>
        <span>{{ store.inspectedPoint.symbol }}</span>
        <span>${{ store.inspectedPoint.tick.prices[store.inspectedPoint.symbol].toFixed(2) }}</span>
        <span class="inspect-ts">{{ new Date(store.inspectedPoint.tick.ts).toLocaleTimeString() }}</span>
        <button class="btn" style="padding:2px 8px;font-size:9px" @click="store.clearInspectedPoint">✕</button>
      </div>
    </transition>
  </div>
</template>

<style scoped>
.price-panel { position: relative; }
.chart { width: 100%; height: clamp(180px, 25vw, 240px); }
.chart-skeleton { width: 100%; height: clamp(180px, 25vw, 240px); }
.dataset-toggles { display: flex; gap: 4px; margin-left: auto; flex-wrap: wrap; }
.ds-btn {
  font-size: 9px; padding: 2px 7px; border-radius: 3px; border: 1px solid;
  cursor: pointer; font-family: 'JetBrains Mono', monospace; font-weight: 700; transition: all 0.1s;
}
.inspect-bar {
  position: absolute; bottom: 10px; left: 16px; right: 16px;
  background: var(--bg3); border: 1px solid var(--accent);
  border-radius: 6px; padding: 6px 12px;
  display: flex; align-items: center; gap: 12px; font-size: 10px; color: var(--accent);
}
.inspect-label { font-weight: 700; color: var(--text-dim); }
.inspect-ts { color: var(--text-dim); margin-left: auto; }
.slide-up-enter-active, .slide-up-leave-active { transition: all 0.2s ease; }
.slide-up-enter-from, .slide-up-leave-to { opacity: 0; transform: translateY(8px); }
</style>