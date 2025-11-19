## 目标
- 保障后端 Channels 通过 Redis 在多进程间可靠传递消息，前端实时接收并渲染；修正前端 Store 的过严状态门禁；完善折线图为时间轴并确保监听更新。

## 后端通道层与服务
1. 确认 Redis 运行在 6379（Windows redis-server 或 Docker `redis:5`）。
2. 安装依赖：`pip install channels_redis daphne`（在项目虚拟环境内）。
3. 校验 `NetGuard_FTT_api/settings.py`：
```py
CHANNEL_LAYERS = {
  'default': {
    'BACKEND': 'channels_redis.core.RedisChannelLayer',
    'CONFIG': { 'hosts': [('127.0.0.1', 6379)] },
  },
}
```
4. 启动 ASGI 服务：`daphne -p 8000 NetGuard_FTT_api.asgi:application`；如未安装可临时用 `python manage.py runserver`。
5. 验证通信：运行 `python integrated_test_fixed.py` 或 `python manage.py start_simulation --dataset_dir data/raw --limit 500 --interval 0.2`，观察 Daphne 端是否有 `traffic_update` 推送。

## 前端 Store 调整（`src/stores/traffic.js`）
1. 强制 WebSocket 地址避免环境漂移：`const WS_URL = 'ws://127.0.0.1:8000/ws/traffic/'`。
2. 移除严格状态门禁：允许在连接状态抖动时仍处理到达的消息（去掉 `if (connectionStatus !== 'Connected') return`）。
3. 统一字段解析逻辑：
- `raw = message?.raw_data || {}`
- 时间戳 `ts = message?.timestamp || Date.now()`
- 速率 `rate = raw['Flow Packets/s'] ?? raw['flow_packets_s'] ?? 0`
- 推送到历史：`trafficHistory.push({ ts, value: [ts, Number(rate).toFixed(2)] })`（长度限制 100）
4. 分布统计：
- 正常流量更新 `protocolDistribution`：`proto = message?.protocol ?? raw['Protocol']`
- 异常流量更新 `attackDistribution`：`attackType = raw['Label'] || 'Anomaly'`
- 告警条目使用 `attackType` 填充 `protocol` 字段（保留 IP/端口默认值以避免空白）。
5. Getters：`lastFiveAlerts` 返回副本 `([...state.alertHistory].reverse().slice(0, 5))`。
6. 断开逻辑：`disconnect()` 同步将 `connectionStatus` 设为 `Disconnected`。

## WebSocket 服务（`src/services/websocket.js`）
- 保持心跳与重连；断开时清理回调并关闭 `shouldReconnect`，避免手动断开后自动重连继续更新 UI。

## 图表组件实现
1. 折线图（`src/components/charts/TrafficFlowChart.vue`）：
- 使用 ECharts 时间轴：`xAxis.type = 'time'`；series 数据格式为 `[ts, value]`，`showSymbol=false`、`smooth=true`。
- 监听 `store.trafficHistory` 深度变更，`setOption({ series: [{ data: newData.map(i => i.value) }] })`。
- 设定容器高度（例如 300px），并在 `resize` 事件中调用 `chart.resize()`。
2. 仪表盘布局（`src/views/DashboardView.vue`）：左侧 KPI + 折线图，右侧 告警与（可选）攻击类型饼图；卡片式容器与网格布局；确保 `App.vue` 使用此视图；`main.ts` 注册 Pinia；`vite.config.ts` 设置 `@` 别名。

## 联调流程
1. 启动 Redis → 启动 Daphne → 启动前端 `npm run dev`。
2. 页面点击 Connect，状态变为 Connected。
3. 运行模拟命令，观察：
- Network/WebSocket 收到包含 `raw_data` 与 `prediction` 的消息；
- Vue DevTools 中 `traffic` store 的 `systemStats/trafficHistory/attackDistribution/alertHistory` 持续变化；
- 折线图与 KPI 实时刷新；告警列表显示具体类型（或 `Anomaly`）。

## 验收标准
- 断开后 UI 不再更新（无自动重连）；重新连接恢复数据流。
- 按时间轴平滑绘制速率；最近 100 点滚动更新。
- 告警面板显示具体攻击类型；在后端为 BENIGN 时按原始 Label 展示。

## 风险与说明
- 如后端推理未提供攻击类型，仅提供 BENIGN/非 BENIGN，前端无法精确区分具体类型；需后端扩展 `prediction` 字段以携带攻击名。
- Redis 未运行或配置错误会导致模拟与 WebSocket 消费者间断流；优先确保后端通道层。