<template>
  <div class="metrics-grid">
    <div class="metric-item">
      <div class="label">总数据包</div>
      <div class="value text-primary">{{ formatNumber(store.systemStats.totalPackets) }}</div>
    </div>
    <div class="metric-item">
      <div class="label">异常捕获</div>
      <div class="value text-danger">{{ formatNumber(store.systemStats.anomalyCount) }}</div>
    </div>
    <div class="metric-item">
      <div class="label">当前异常率</div>
      <div class="value" :class="isHighRate ? 'text-danger' : 'text-success'">{{ rate.toFixed(2) }}<span class="unit">%</span></div>
    </div>
    <div class="metric-item">
      <div class="label">实时速率</div>
      <div class="value text-accent">{{ currentRate.toFixed(0) }}<span class="unit">Pkts/s</span></div>
    </div>
  </div>
</template>
<script setup>
import { computed } from 'vue'
import { useTrafficStore } from '@/stores/traffic'
const store = useTrafficStore()
const rate = computed(() => {
  if (!store.systemStats.totalPackets) return 0
  return (store.systemStats.anomalyCount / store.systemStats.totalPackets) * 100
})
const isHighRate = computed(() => rate.value > 5)
const currentRate = computed(() => {
  const len = store.trafficHistory.length
  if (len === 0) return 0
  return Number(store.trafficHistory[len - 1].value[1])
})
const formatNumber = (num) => new Intl.NumberFormat().format(num)
</script>
<style scoped>
.metrics-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 1.5rem }
.metric-item { background: rgba(30,41,59,0.4); border: 1px solid rgba(148,163,184,0.1); border-radius: 12px; padding: 1.2rem; display: flex; flex-direction: column; align-items: flex-start; justify-content: center }
.label { font-size: 0.85rem; color: var(--text-secondary); margin-bottom: 0.5rem; text-transform: uppercase; letter-spacing: 0.05em }
.value { font-size: 2rem; font-weight: 700; font-family: 'JetBrains Mono', monospace; line-height: 1 }
.unit { font-size: 1rem; margin-left: 4px; opacity: 0.7 }
.text-primary { color: var(--text-primary) }
.text-accent { color: var(--accent-color); text-shadow: 0 0 20px rgba(56,189,248,0.3) }
.text-danger { color: var(--danger-color); text-shadow: 0 0 20px rgba(248,113,113,0.3) }
.text-success { color: var(--success-color) }
</style>

