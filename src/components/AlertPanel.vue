<template>
  <div class="alert-panel">
    <div class="panel-header">
      <h3>实时威胁告警</h3>
      <span class="badge">{{ store.alertHistory.length }}</span>
    </div>
    <div class="list-header">
      <span class="col-time">时间</span>
      <span class="col-src">源 IP:Port</span>
      <span class="col-arrow"></span>
      <span class="col-dst">目的 IP:Port</span>
      <span class="col-type">类型</span>
    </div>
    <div class="alert-list">
      <transition-group name="list">
        <div v-for="item in store.lastFiveAlerts" :key="item.ts + '-' + item.src_port" class="alert-row">
          <span class="col-time">{{ formatTime(item.ts) }}</span>
          <span class="col-src" :title="item.src_ip">{{ item.src_ip }}:{{ item.src_port }}</span>
          <span class="col-arrow">→</span>
          <span class="col-dst" :title="item.dst_ip">{{ item.dst_ip }}:{{ item.dst_port }}</span>
          <span class="col-type"><span class="tag-danger">{{ item.protocol }}</span></span>
        </div>
      </transition-group>
      <div v-if="store.alertHistory.length === 0" class="empty-state">暂无异常告警</div>
    </div>
  </div>
</template>
<script setup>
import { useTrafficStore } from '@/stores/traffic'
const store = useTrafficStore()
const formatTime = (ts) => new Date(ts).toLocaleTimeString('zh-CN', { hour12: false })
</script>
<style scoped>
.alert-panel { display: flex; flex-direction: column; height: 100% }
.panel-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem }
h3 { margin: 0; font-size: 1rem; color: var(--text-secondary) }
.badge { background: rgba(248,113,113,0.2); color: var(--danger-color); padding: 2px 8px; border-radius: 10px; font-size: 0.75rem; font-weight: 700 }
.list-header { display: flex; padding: 0.5rem; font-size: 0.75rem; color: var(--text-secondary); border-bottom: 1px solid var(--border-color) }
.alert-list { flex: 1; overflow-y: auto; display: flex; flex-direction: column }
.alert-row { display: flex; align-items: center; padding: 0.75rem 0.5rem; border-bottom: 1px solid rgba(255,255,255,0.03); font-family: 'JetBrains Mono', monospace; font-size: 0.85rem; animation: slideIn 0.3s ease-out }
.alert-row:hover { background: rgba(255,255,255,0.05) }
.col-time { width: 80px; color: var(--text-secondary) }
.col-src { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: #e2e8f0 }
.col-arrow { width: 20px; text-align: center; color: var(--text-secondary) }
.col-dst { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: #e2e8f0 }
.col-type { width: 80px; text-align: right }
.tag-danger { color: var(--danger-color); border: 1px solid rgba(248,113,113,0.3); background: rgba(248,113,113,0.1); padding: 2px 6px; border-radius: 4px; font-size: 0.7rem }
.empty-state { padding: 2rem; text-align: center; color: var(--text-secondary); font-style: italic }
@keyframes slideIn { from { opacity: 0; transform: translateX(20px) } to { opacity: 1; transform: translateX(0) } }
.list-enter-active, .list-leave-active { transition: all 0.3s ease }
.list-enter-from, .list-leave-to { opacity: 0; transform: translateX(30px) }
</style>

