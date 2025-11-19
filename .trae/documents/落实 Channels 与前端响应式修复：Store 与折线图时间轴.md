## 将实施的更改
- 固化前端 WebSocket 地址为本机：`ws://127.0.0.1:8000/ws/traffic/`，避免环境变量漂移。
- 放宽 Store 消息门禁，统一字段兼容：使用 `raw['Flow Packets/s'] ?? raw['flow_packets_s']`。
- 将历史数据改为时间轴格式 `[timestamp, value]`，并限制长度为 100。
- 改造折线图为时间轴（xAxis: 'time'），监听 Pinia 深度变化，按 `[ts, value]` 更新。
- 调整 `lastFiveAlerts` 返回副本以避免引用问题。

## 预期效果
- Redis/Channels 正常情况下，前端稳定接收消息并绘制时间轴曲线；告警列表与 KPI 按数据流实时更新。

## 验证
- 启动后端 Daphne 与数据模拟；前端点击 Connect 后，Network/WebSocket 收到业务帧，页面实时刷新。