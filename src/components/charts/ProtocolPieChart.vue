<template>
  <div class="card">
    <div class="card-info">
      <div ref="chartRef" class="chart"></div>
    </div>
  </div>
</template>
<script setup>
import * as echarts from 'echarts'
import { onMounted, onBeforeUnmount, watch, ref } from 'vue'
import { useTrafficStore } from '@/stores/traffic'

const store = useTrafficStore()
const chartRef = ref(null)
let chart

function toSeries(distribution) {
  return Object.entries(distribution).map(([name, value]) => ({ name, value }))
}

onMounted(() => {
  chart = echarts.init(chartRef.value)
  chart.setOption({
    title: { text: '协议分布' },
    tooltip: { trigger: 'item' },
    series: [{ type: 'pie', radius: '60%', data: toSeries(store.protocolDistribution) }]
  })
})

onBeforeUnmount(() => { chart && chart.dispose() })

watch(() => store.protocolDistribution, () => {
  if (!chart) return
  chart.setOption({ series: [{ data: toSeries(store.protocolDistribution) }] })
}, { deep: true })
</script>
<style scoped>
.card { 
  --background: linear-gradient(to left, #f7ba2b 0%, #ea5358 100%); 
  width: 100%; 
  height: 280px; 
  padding: 5px; 
  border-radius: 1rem; 
  overflow: visible; 
  background: #f7ba2b; 
  background: var(--background); 
  position: relative; 
  z-index: 1; 
}
.card::after { 
  position: absolute; 
  content: ""; 
  top: 30px; 
  left: 0; 
  right: 0; 
  z-index: -1; 
  height: 100%; 
  width: 100%; 
  transform: scale(0.8); 
  filter: blur(25px); 
  background: #f7ba2b; 
  background: var(--background); 
  transition: opacity .5s; 
}
.card-info { 
  --color: #181818; 
  background: var(--color); 
  color: var(--color); 
  display: flex; 
  justify-content: center; 
  align-items: center; 
  width: 100%; 
  height: 100%; 
  overflow: visible; 
  border-radius: .7rem; 
}
.card:hover::after { opacity: 0 }
.card:hover .card-info { color: #f7ba2b; transition: color 1s }
.chart { width: 100%; height: 240px }
</style>

