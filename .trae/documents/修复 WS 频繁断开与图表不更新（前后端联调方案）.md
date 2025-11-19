## 现象与判断
- 浏览器：连接到 `ws://127.0.0.1:8000/ws/traffic/`，报错 `1006`，在建立前即关闭；随后不断重连。
- 后端：`/ws/traffic/` 频繁 `HANDSHAKING`、`CONNECT` 后立即 `DISCONNECT`。
- 前端目前只在 `onopen` 发送 `{type:'start_stream'}` 与心跳（src/services/websocket.js:21-24），业务数据未入站，图表不刷新（src/components/charts/TrafficFlowChart.vue:37-43 只在有数据时更新）。
- 可能原因：
  - 后端不识别 `start_stream` 或对非预期消息主动关闭连接（导致 1006）。
  - Origin 校验严格；来自 `http://localhost:3000/` 或 `http://127.0.0.1:3000/` 未被允许。
  - 需要订阅消息或鉴权参数（token/query/header）才会开始推流。

## 前端改动计划
1. 暂停发送控制消息
- 移除 `onopen` 的 `{type:'start_stream'}`，仅建立连接与心跳，观察是否仍立即关闭。
- 位置：`src/services/websocket.js:21-24`。

2. 增加订阅消息的可配置性
- 支持从 `.env.development` 读取 `VITE_WS_SUBSCRIBE`，若存在则在 `onopen` 发送对应 JSON；默认为不发送。
- 位置：`src/services/websocket.js` 增加读取与条件发送；`src/stores/traffic.js:6` 保持地址从环境变量读取。

3. 可观测性与节流
- 保留连接/关闭/错误日志（已加），并将重连间隔提高到 5~10s，避免频繁握手干扰后端。
- 位置：`src/services/websocket.js:8-9, 70-76`。

4. 失败兜底（开发态）
- 在连接失败或无入站业务数据时，启用开发态模拟数据源（仅 `import.meta.env.DEV`），每 500ms 生成一条 `{timestamp, rate}` 填充 `trafficHistory`，验证图表刷新链路。
- 位置：`src/stores/traffic.js:37-77` 附加开发态模拟入口与清理。

## 后端建议（无需前端改动）
- 放宽或明确允许 Origin：`http://127.0.0.1:3000`、`http://localhost:3000`。
- 确认期望的订阅/启动消息格式；如需鉴权，明确 header/query 或子协议。
- 若使用 Channels，检查 `AllowedHostsOriginValidator`/`OriginValidator` 配置；路径 `/ws/traffic/` 路由正常。

## 验证步骤
- 刷新前端，点击“连接”：
  - 浏览器控制台应无 `1006`；若仍关闭，Network › WS 查看 close code 与 reason。
  - 后端终端出现 `CONNECT` 后保持，不立即 `DISCONNECT`。
- 图表：
  - 有入站数据时折线图与 KPI 更新（src/components/charts/TrafficFlowChart.vue:37-43；src/components/KeyMetrics.vue:21-31）。
  - 若启用模拟数据，确认图表链路无问题后再关闭模拟，改回真实 WS 数据。

请确认后，我将按以上步骤修改前端并与后端联调，确保“连接”稳定、图表随数据刷新。