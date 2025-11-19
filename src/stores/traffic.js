import { defineStore } from 'pinia'
import wsService from '@/services/websocket'

const MAX_HISTORY = 100
const MAX_ALERTS = 200
const WS_URL = import.meta.env?.VITE_WS_URL || (import.meta.env && import.meta.env.VITE_WS_URL) || 'ws://127.0.0.1:8000/ws/traffic/'

export const useTrafficStore = defineStore('traffic', {
  state: () => ({
    connectionStatus: 'Disconnected',
    trafficHistory: [],
    protocolDistribution: {},
    attackDistribution: {},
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
    lastFiveAlerts: (state) => [...state.alertHistory].reverse().slice(0, 5)
  },
  actions: {
    connect() {
      wsService.setHandlers({
        onMessage: (msg) => this.processNewMessage(msg),
        onStatus: (st) => { this.connectionStatus = st }
      })
      const normalized = WS_URL
        .replace('ws://localhost', 'ws://127.0.0.1')
        .replace('wss://localhost', 'wss://127.0.0.1')
        .replace('localhost', '127.0.0.1')
      wsService.connect(normalized)
    },
    disconnect() {
      wsService.disconnect()
    },
    processNewMessage(message) {
      const raw = message?.raw_data || {}
      const ts = message?.timestamp || Date.now()
      const rateVal = (raw['Flow Packets/s'] ?? raw['flow_packets_s'] ?? message?.rate ?? 0)
      const point = { ts, value: [ts, Number(rateVal).toFixed(2)] }
      this.systemStats.totalPackets += 1
      this.trafficHistory.push(point)
      if (this.trafficHistory.length > MAX_HISTORY) this.trafficHistory.shift()

      const proto = message?.protocol ?? raw['Protocol']
      const isAnomaly = (message?.prediction && message.prediction.is_anomaly === 1) || raw['is_anomaly'] === 1
      if (!isAnomaly && proto !== undefined && proto !== null) {
        const name = String(proto)
        const cur = this.protocolDistribution[name] || 0
        this.protocolDistribution = {
          ...this.protocolDistribution,
          [name]: cur + 1
        }
      }
      
      if (isAnomaly) {
        const attackType = raw['Label'] || message?.attack_type || 'Anomaly'
        this.alertHistory.push({
          ts: point.ts,
          src_ip: raw['Source IP'] || '',
          dst_ip: raw['Destination IP'] || '',
          src_port: raw['Source Port'] || raw['Fwd Packets/s'] || '',
          dst_port: raw['Destination Port'] || raw['Bwd Packets/s'] || '',
          protocol: attackType
        })
        if (this.alertHistory.length > MAX_ALERTS) this.alertHistory.shift()
        this.systemStats.anomalyCount += 1

        const count = this.attackDistribution[attackType] || 0
        this.attackDistribution = {
          ...this.attackDistribution,
          [attackType]: count + 1
        }
      }
    }
  }
})
