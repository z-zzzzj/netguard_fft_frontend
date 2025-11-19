## 目标
- 启动后端与前端，建立 WebSocket 实时连接，验证 Pinia 状态更新与图表渲染、告警推送。

## 后端启动
- 进入后端目录：`E:\code\py\PythonProject\NetGuard-FTT-api`。
- 启动服务：`python manage.py runserver 0.0.0.0:8000`（使用 ASGI/Channels 配置）。
- 启动数据模拟（如需）：`python manage.py start_simulation`（从 CICIDS CSV 推送流量，触发推理与告警）。
- 观察终端日志：确保 WebSocket consumer 注册、消息推送无报错。

## 前端配置
- 在前端根目录创建 `.env.local`：
  - `VITE_WS_URL=ws://localhost:8000/ws`
- 保持 `src/stores/traffic.js` 默认读取 `VITE_WS_URL`；无配置时回退到 `ws://localhost:8000/ws`。

## 前端启动
- 进入 `e:\code\web\netguard_ftt_frontend`。
- 安装缺失依赖：`npm i pinia echarts axios`。
- 启动：`npm run dev`，打开提示的本地预览地址。

## 验证步骤
- 页脚点击“连接”；状态应从 `Connecting`→`Connected`。
- 浏览器开发者工具：
  - Network › WebSocket：观察持续收到 JSON 消息；若路径不同，调整 `VITE_WS_URL` 后重试。
  - Console：无错误堆栈（如 CORS 或 101 协商失败），若有，针对性修正。
- Vue DevTools：Pinia `traffic` 的 `state/getters` 随消息更新：
  - `systemStats.totalPackets` 递增；`anomalyCount` 在异常时递增。
  - `trafficHistory` 长度受限（≈100）；`protocolDistribution` 累计。
  - `lastFiveAlerts` 倒序返回最新 5 条。
- 组件联动：
  - 折线图随 `trafficHistory` 增量更新；
  - 饼图随 `protocolDistribution` 更新；
  - 告警面板出现新条目并闪烁；
  - KPI 异常率超过 5% 时高亮。

## 排错指引
- 若 WebSocket 失败：
  - 确认后端 WS 路径（假设为 `/ws`）；如后端采用 Channels 路由为 `/ws/traffic/`，将 `VITE_WS_URL` 改为 `ws://localhost:8000/ws/traffic/`。
  - 检查跨域/CORS 与反向代理（本地直连通常无需额外配置）。
- 若图表不更新：确认消息字段包含 `timestamp`、`metrics.flow_packets_s` 与 `protocol`；如命名不同，调整 `processNewMessage` 映射。

## 交付
- 完成联调后，运行 `npm run build` 输出生产构建用于进一步部署验证。