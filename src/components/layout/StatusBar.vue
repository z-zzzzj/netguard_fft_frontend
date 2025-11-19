<template>
  <div class="status-bar">
    <div class="status-indicator">
      <span class="dot" :class="statusClass"></span>
      <span class="text">{{ statusText }}</span>
    </div>
    <button @click="toggleConnection" :class="{ 'btn-connect': !isConnected, 'btn-disconnect': isConnected }" :disabled="isConnecting">
      {{ buttonText }}
    </button>
  </div>
</template>
<script setup>
import { computed } from 'vue'
import { useTrafficStore } from '@/stores/traffic'
const store = useTrafficStore()
const isConnected = computed(() => store.connectionStatus === 'Connected')
const isConnecting = computed(() => store.connectionStatus === 'Connecting')
const statusText = computed(() => {
  if (store.connectionStatus === 'Connected') return '系统在线'
  if (store.connectionStatus === 'Connecting') return '连接中...'
  return '离线'
})
const statusClass = computed(() => {
  if (store.connectionStatus === 'Connected') return 'bg-green'
  if (store.connectionStatus === 'Connecting') return 'bg-yellow'
  return 'bg-red'
})
const buttonText = computed(() => {
  if (isConnecting.value) return '连接中...'
  return isConnected.value ? '断开连接' : '连接系统'
})
const toggleConnection = () => {
  if (isConnected.value) store.disconnect()
  else store.connect()
}
</script>
<style scoped>
.status-bar { display: flex; justify-content: space-between; align-items: center; padding: 8px 12px; background: #1a1a1a; border-bottom: 1px solid #333 }
.status-indicator { display: flex; align-items: center; gap: 8px }
.dot { width: 10px; height: 10px; border-radius: 50% }
.bg-green { background-color: #4caf50; box-shadow: 0 0 8px #4caf50 }
.bg-yellow { background-color: #ffc107 }
.bg-red { background-color: #f44336 }
.text { font-size: 0.9rem; color: #eee }
button { padding: 6px 16px; border-radius: 4px; border: none; cursor: pointer; font-weight: 600 }
.btn-connect { background-color: #2196f3; color: #fff }
.btn-disconnect { background-color: #d32f2f; color: #fff }
button:disabled { opacity: .6; cursor: not-allowed }
</style>
