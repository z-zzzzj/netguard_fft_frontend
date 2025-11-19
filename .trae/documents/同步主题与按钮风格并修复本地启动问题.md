## 目标

* 修正告警条目展示为攻击类型而非“BENIGN”。

* 将协议分布与攻击类型分布拆分为两个饼图，分别统计正常流量的协议与异常流量的攻击类型。

* 改善折线图 X 轴标签可读性，避免密集重叠。

## 代码改动

1. 更新 `src/stores/traffic.js`

* `state` 新增 `attackDistribution: {}`。

* `processNewMessage`：

  * 计算 `raw = message.raw_data || {}`。

  * 正常流量更新 `protocolDistribution`（使用 `raw['Protocol']` 或 `message.protocol`）。

  * 异常流量更新 `attackDistribution`（使用 `raw['Label'] || 'Anomaly'`）。

  * 告警对象的 `protocol` 字段改用攻击类型。

1. 新增 `src/components/charts/AttackTypePieChart.vue`

* 复用饼图逻辑，订阅 `useTrafficStore().attackDistribution`，标题为“攻击类型分布”。

1. 更新 `src/components/charts/ProtocolPieChart.vue`

* 保持现有逻辑，订阅 `protocolDistribution`；无需修改。

1. 更新 `src/components/charts/TrafficFlowChart.vue`

* 在 `xAxis` 增加 `axisLabel: { interval: 'auto', rotate: 30 }`，维持增量更新。

1. 更新 `src/views/DashboardView.vue`

* 右侧区域展示两个饼图：协议分布与攻击类型分布。

## 验证

* 运行后端模拟：`python manage.py start_simulation --dataset_dir data\raw --limit 200 --interval 0.5`。

* 点击前端“连接”，Network › WS 中应出现包含 `raw_data` 与 `prediction` 的消息。

* 页面：

  * KPI 递增；

  * 折线图随速率刷新且标签不重叠；

  * 协议饼图显示正常流量协议占比；

  * 攻击类型饼图显示异常类型占比；

  * 告警面板的“protocol”字段展示攻击类型而非“BENIGN”。

