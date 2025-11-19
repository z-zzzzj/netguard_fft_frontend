<template>
  <div class="chart-wrapper">
    <h3 class="chart-title">网络流量实时监控</h3>
    <div ref="chartRef" class="chart-container"></div>
  </div>
</template>
<script setup>
import * as echarts from 'echarts'
import { onMounted, onBeforeUnmount, watch, ref } from 'vue'
import { useTrafficStore } from '@/stores/traffic'

const store = useTrafficStore()
const chartRef = ref(null)
let chart

function render() {
  const option = {
    grid: { top: '15%', left: '3%', right: '4%', bottom: '3%', containLabel: true },
    tooltip: { trigger: 'axis', backgroundColor: 'rgba(15,23,42,0.9)', borderColor: '#38bdf8', textStyle: { color: '#fff' } },
    xAxis: { type: 'time', boundaryGap: false, axisLine: { show: false }, axisLabel: { color: '#94a3b8' }, splitLine: { show: false } },
    yAxis: { type: 'value', splitLine: { lineStyle: { color: 'rgba(148,163,184,0.1)' } }, axisLabel: { color: '#94a3b8' } },
    dataZoom: [{ type: 'inside' }],
    series: [{ name: '流量速率', type: 'line', smooth: true, symbol: 'none', lineStyle: { width: 3, color: '#38bdf8' }, areaStyle: { color: new echarts.graphic.LinearGradient(0,0,0,1,[{ offset: 0, color: 'rgba(56,189,248,0.5)' }, { offset: 1, color: 'rgba(56,189,248,0.0)' }]) }, data: [] }]
  }
  chart.setOption(option)
}

onMounted(() => { chart = echarts.init(chartRef.value); render() })

onBeforeUnmount(() => { chart && chart.dispose() })

watch(() => store.trafficHistory, () => { if (!chart) return; chart.setOption({ series: [{ data: store.trafficHistory.map(i => i.value) }] }) }, { deep: true })
</script>
<style scoped>
.chart-wrapper { width: 100%; height: 100%; display: flex; flex-direction: column }
.chart-title { margin: 0 0 1rem 0; font-size: 1rem; color: var(--text-secondary); font-weight: 500 }
.chart-container { flex: 1; width: 100%; min-height: 200px }
</style>
