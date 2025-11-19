## 目标
- 修复连接自中断：重写状态栏为单向按钮控制；增强 WebSocket 防重连与连接中关闭；放宽 Store 的消息门禁。

## 变更
- 重写 `src/components/layout/StatusBar.vue`：使用明确的按钮 `toggleConnection` 控制连接/断开，状态指示灯与文案通过计算属性派生。
- 增强 `src/services/websocket.js`：
  - 阻止在 OPEN/CONNECTING 状态下重复连接
  - `onerror` 不立即置断开，由 `onclose` 统一处理
  - 断开时关闭重连、停止心跳、在 OPEN/CONNECTING 时关闭连接
- 调整 `src/stores/traffic.js`：
  - 移除严格的 `connectionStatus !== 'Connected'` 门禁
  - `lastFiveAlerts` 返回副本
  - 时间轴数据已按 `[ts,value]` 输出，兼容速率字段

## 验证
- 重启前端，点击“连接系统”，控制台不再出现即时 `disconnect`
- 运行后端模拟，页面折线图与 KPI 实时更新；断开后不再继续更新；重新连接恢复。