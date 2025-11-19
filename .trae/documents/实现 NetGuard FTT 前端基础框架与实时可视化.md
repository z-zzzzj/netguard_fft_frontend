## 目标与概览
- 建立基于 Vue 3 + Pinia 的实时监控仪表盘，按文档完成 WebSocket 数据接入、状态管理与可视化组件。
- 按单向数据流：WebSocket → Pinia → Vue 组件，实现增量更新与高性能渲染。

## 依赖与准备
- 在项目中安装依赖：`pinia echarts axios`
- 确认项目入口为 `src/main.js`，采用 JavaScript 版本，与文档一致。

## 目录与文件
- 创建目录与文件：
  - `src/services/api.js`
  - `src/services/websocket.js`
  - `src/stores/traffic.js`
  - `src/components/layout/AppHeader.vue`
  - `src/components/layout/StatusBar.vue`
  - `src/components/KeyMetrics.vue`
  - `src/components/AlertPanel.vue`
  - `src/components/charts/TrafficFlowChart.vue`
  - `src/components/charts/ProtocolPieChart.vue`
  - `src/views/DashboardView.vue`
  - 更新 `src/App.vue`、`src/main.js`

## WebSocket 服务 `src/services/websocket.js`
```js
let ws = null
let heartbeatTimer = null
let reconnectTimer = null
let onMessageHandler = null
let onStatusChange = null

const HEARTBEAT_INTERVAL = 15000
const RECONNECT_INTERVAL = 3000

function setHandlers({ onMessage, onStatus }) {
  onMessageHandler = onMessage
  onStatusChange = onStatus
}

function connect(url) {
  if (ws && ws.readyState === WebSocket.OPEN) return
  if (onStatusChange) onStatusChange('Connecting')
  ws = new WebSocket(url)
  ws.onopen = () => {
    if (onStatusChange) onStatusChange('Connected')
    startHeartbeat()
  }
  ws.onmessage = (evt) => {
    try {
      const data = JSON.parse(evt.data)
      if (onMessageHandler) onMessageHandler(data)
    } catch (e) {}
  }
  ws.onclose = () => {
    stopHeartbeat()
    if (onStatusChange) onStatusChange('Disconnected')
    scheduleReconnect(url)
  }
  ws.onerror = () => {
    if (onStatusChange) onStatusChange('Disconnected')
    try { ws.close() } catch (e) {}
  }
}

function disconnect() {
  clearTimeout(reconnectTimer)
  reconnectTimer = null
  stopHeartbeat()
  if (ws) {
    try { ws.close() } catch (e) {}
    ws = null
  }
  if (onStatusChange) onStatusChange('Disconnected')
}

function startHeartbeat() {
  stopHeartbeat()
  heartbeatTimer = setInterval(() => {
    if (!ws || ws.readyState !== WebSocket.OPEN) return
    ws.send(JSON.stringify({ type: 'heartbeat', ts: Date.now() }))
  }, HEARTBEAT_INTERVAL)
}

function stopHeartbeat() {
  if (heartbeatTimer) {
    clearInterval(heartbeatTimer)
    heartbeatTimer = null
  }
}

function scheduleReconnect(url) {
  if (reconnectTimer) return
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null
    connect(url)
  }, RECONNECT_INTERVAL)
}

export default {
  setHandlers,
  connect,
  disconnect
}
```

## Pinia Store `src/stores/traffic.js`
```js
import { defineStore } from 'pinia'
import wsService from '@/services/websocket'

const MAX_HISTORY = 100
const MAX_ALERTS = 200
const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:8000/ws'

export const useTrafficStore = defineStore('traffic', {
  state: () => ({
    connectionStatus: 'Disconnected',
    trafficHistory: [],
    protocolDistribution: {},
    alertHistory: [],
    systemStats: { totalPackets: 0, anomalyCount: 0 }
  }),
  getters: {
    isAnomalyRateHigh: (state) => {
      const total = state.systemStats.totalPackets
      const anomalies = state.systemStats.anomalyCount
      if (!total) return false
      return anomalies / total > 0.05
    },
    lastFiveAlerts: (state) => state.alertHistory.slice(-5).reverse()
  },
  actions: {
    connect() {
      wsService.setHandlers({
        onMessage: (msg) => this.processNewMessage(msg),
        onStatus: (st) => { this.connectionStatus = st }
      })
      wsService.connect(WS_URL)
    },
    disconnect() {
      wsService.disconnect()
    },
    processNewMessage(message) {
      this.systemStats.totalPackets += 1

      const point = {
        ts: message.timestamp || Date.now(),
        rate: message.metrics?.flow_packets_s ?? 0
      }
      this.trafficHistory.push(point)
      if (this.trafficHistory.length > MAX_HISTORY) this.trafficHistory.shift()

      const proto = message.protocol || message.metrics?.protocol
      if (proto) {
        const cur = this.protocolDistribution[proto] || 0
        this.protocolDistribution = {
          ...this.protocolDistribution,
          [proto]: cur + 1
        }
      }

      const isAnomaly = message.prediction?.is_anomaly === 1
      if (isAnomaly) {
        this.alertHistory.push({
          ts: point.ts,
          src_ip: message.src_ip,
          dst_ip: message.dst_ip,
          src_port: message.src_port,
          dst_port: message.dst_port,
          protocol: proto
        })
        if (this.alertHistory.length > MAX_ALERTS) this.alertHistory.shift()
        this.systemStats.anomalyCount += 1
      }
    }
  }
})
```

## 关键组件
### 状态栏 `src/components/layout/StatusBar.vue`
```vue
<template>
  <footer class="status-bar">
    <div>状态：{{ store.connectionStatus }}</div>
    <div class="actions">
      <button @click="store.connect">连接</button>
      <button @click="store.disconnect">断开</button>
    </div>
  </footer>
</template>
<script setup>
import { useTrafficStore } from '@/stores/traffic'
const store = useTrafficStore()
</script>
<style scoped>
.status-bar { display: flex; justify-content: space-between; padding: 8px 12px; border-top: 1px solid #eee; background: #fafafa }
.actions button { margin-left: 8px }
</style>
```

### KPI 指标 `src/components/KeyMetrics.vue`
```vue
<template>
  <div class="metrics">
    <div class="card"><div class="label">总包数</div><div class="value">{{ store.systemStats.totalPackets }}</div></div>
    <div class="card" :class="{ danger: store.isAnomalyRateHigh }">
      <div class="label">异常数</div><div class="value">{{ store.systemStats.anomalyCount }}</div>
    </div>
    <div class="card">
      <div class="label">异常率</div>
      <div class="value">{{ rate.toFixed(2) }}%</div>
    </div>
  </div>
</template>
<script setup>
import { computed } from 'vue'
import { useTrafficStore } from '@/stores/traffic'
const store = useTrafficStore()
const rate = computed(() => {
  const t = store.systemStats.totalPackets
  const a = store.systemStats.anomalyCount
  return t ? (a / t) * 100 : 0
})
</script>
<style scoped>
.metrics { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px }
.card { border: 1px solid #eee; border-radius: 8px; padding: 12px; background: #fff }
.card.danger { border-color: #ff4d4f; background: #fff5f5 }
.label { font-size: 12px; color: #666 }
.value { font-size: 20px; font-weight: 600 }
</style>
```

### 流量折线图 `src/components/charts/TrafficFlowChart.vue`
```vue
<template>
  <div ref="chartRef" class="chart"></div>
</template>
<script setup>
import * as echarts from 'echarts'
import { onMounted, onBeforeUnmount, watch, ref } from 'vue'
import { useTrafficStore } from '@/stores/traffic'

const store = useTrafficStore()
const chartRef = ref(null)
let chart

function render() {
  const data = store.trafficHistory
  const option = {
    title: { text: 'Flow Packets/s' },
    grid: { left: 24, right: 12, top: 36, bottom: 24 },
    xAxis: { type: 'category', data: data.map(i => new Date(i.ts).toLocaleTimeString()) },
    yAxis: { type: 'value' },
    series: [{ type: 'line', data: data.map(i => i.rate), showSymbol: false, smooth: true }]
  }
  chart.setOption(option)
}

onMounted(() => {
  chart = echarts.init(chartRef.value)
  render()
})

onBeforeUnmount(() => { chart && chart.dispose() })

watch(() => store.trafficHistory, () => {
  if (!chart) return
  chart.setOption({
    xAxis: { data: store.trafficHistory.map(i => new Date(i.ts).toLocaleTimeString()) },
    series: [{ data: store.trafficHistory.map(i => i.rate) }]
  })
}, { deep: true })
</script>
<style scoped>
.chart { width: 100%; height: 260px }
</style>
```

### 协议分布饼图 `src/components/charts/ProtocolPieChart.vue`
```vue
<template>
  <div ref="chartRef" class="chart"></div>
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
.chart { width: 100%; height: 240px }
</style>
```

### 告警面板 `src/components/AlertPanel.vue`
```vue
<template>
  <div class="alerts">
    <div v-for="item in store.lastFiveAlerts" :key="item.ts" class="row">
      <div class="ts">{{ new Date(item.ts).toLocaleTimeString() }}</div>
      <div class="ip">{{ item.src_ip }} → {{ item.dst_ip }}</div>
      <div class="port">{{ item.src_port }} → {{ item.dst_port }}</div>
      <div class="proto">{{ item.protocol }}</div>
    </div>
  </div>
</template>
<script setup>
import { useTrafficStore } from '@/stores/traffic'
const store = useTrafficStore()
</script>
<style scoped>
.alerts { display: flex; flex-direction: column; gap: 8px }
.row { display: grid; grid-template-columns: 120px 1fr 1fr 100px; gap: 8px; padding: 8px; border: 1px solid #eee; border-radius: 6px; background: #fff; animation: flash 0.3s }
@keyframes flash { from { background: #e6f7ff } to { background: #fff } }
.ts { color: #666 }
.proto { text-align: right }
</style>
```

## 页面与布局
### 仪表盘视图 `src/views/DashboardView.vue`
```vue
<template>
  <div class="grid">
    <section class="left">
      <KeyMetrics />
      <TrafficFlowChart />
    </section>
    <section class="right">
      <ProtocolPieChart />
      <AlertPanel />
    </section>
  </div>
</template>
<script setup>
import KeyMetrics from '@/components/KeyMetrics.vue'
import TrafficFlowChart from '@/components/charts/TrafficFlowChart.vue'
import ProtocolPieChart from '@/components/charts/ProtocolPieChart.vue'
import AlertPanel from '@/components/AlertPanel.vue'
</script>
<style scoped>
.grid { display: grid; grid-template-columns: 2fr 1fr; gap: 16px; padding: 16px }
.left, .right { display: grid; gap: 16px }
</style>
```

### 应用入口与根组件
- 更新 `src/main.js` 注册 Pinia：
```js
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'

const app = createApp(App)
app.use(createPinia())
app.mount('#app')
```

- 更新 `src/App.vue` 组合视图与状态栏：
```vue
<template>
  <div class="app">
    <DashboardView />
    <StatusBar />
  </div>
</template>
<script setup>
import DashboardView from '@/views/DashboardView.vue'
import StatusBar from '@/components/layout/StatusBar.vue'
</script>
<style>
html, body, #app { height: 100% }
.app { min-height: 100%; display: grid; grid-template-rows: 1fr auto }
</style>
```

## 联调与验证
- 启动后在浏览器控制台观察连接状态与消息流。
- 使用 Vue DevTools 检查 Pinia `traffic` store 的 `state/getters` 是否按预期更新。
- 在 Network 面板的 WebSocket 选项查看消息，验证 `processNewMessage` 的数据切片与告警推送。

## 配置与构建
- 在 `.env` 配置 `VITE_WS_URL` 指向后端服务。
- 运行 `npm run build` 生成 `dist`，进行生产验证。

## 交付与后续
- 如需 REST 拉取历史数据，补充 `src/services/api.js` 使用 `axios` 封装。
- 根据后端消息格式进一步完善字段映射与图表样式。