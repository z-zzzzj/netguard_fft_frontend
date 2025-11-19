## 问题定位思路
- 核心判断：前端是否发起到正确地址的 WS 握手；握手是否成功；成功后是否持续发送心跳与业务控制消息。
- 需要在前端增加可观测日志，并统一 WS 地址为后端实际路径。

## 前端改动
1. 统一 WS 地址
- 在 `src/stores/traffic.js:5` 将默认地址设置为 `ws://127.0.0.1:8000/ws/traffic/`（与后端一致）。
- 可选：新增 `.env.development` 设置 `VITE_WS_URL=ws://127.0.0.1:8000/ws/traffic/`，前端读取该变量优先生效。

2. 增强连接可观测性
- 在 `src/services/websocket.js`：
  - 连接前 `console.log('WS connecting to', url)`；
  - `onopen/onerror/onclose` 打印详细信息（状态码、reason）；
  - 在 `onmessage` 打印收到的字段 keys（仅开发环境）。

3. 启动指令
- 在 `onopen` 发送 `{ type: 'start_stream' }`，若后端不需要可移除；保留心跳。

4. 数据解析容错
- 在 `src/stores/traffic.js:processNewMessage` 兼容多字段：`timestamp`、`rate`、`raw_data['Flow Packets/s']`、`prediction.is_anomaly`、`Label`。

## 验证步骤
- 点击“连接”后：
  - 浏览器控制台应看到连接日志与握手结果；
  - DevTools › Network › WS 显示到 `ws://127.0.0.1:8000/ws/traffic/` 的连接；
  - 后端终端出现新的 `WebSocket CONNECT` 与心跳；
  - 折线图与指标开始刷新。

## 兜底
- 若后端暂时不推流：开发态可暂时启用模拟数据源以验证前端刷新回路，后端就绪后移除。

确认后，我将执行上述改动并提交验证结果。