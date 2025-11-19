## 目标
- 替换全局样式为现代深色科技风，提升可读性与一致性。
- 重构仪表盘布局，明确上中结构与左右分栏，卡片化展示。
- 美化关键指标卡、折线图与告警列表，增强层次与数据密度。

## 变更项
1. 更新 `src/style.css`：统一调色板与全局背景、卡片样式、滚动条。
2. 重构 `src/views/DashboardView.vue`：顶部指标区 + 左主图（折线）+ 右侧饼图与告警卡，Grid 布局。
3. 重写 `src/components/KeyMetrics.vue`：四项指标横向排列，数值排版与单位样式。
4. 优化 `src/components/charts/TrafficFlowChart.vue`：时间轴、平滑曲线、面积渐变、仅保留内部缩放。
5. 美化 `src/components/AlertPanel.vue`：表格式布局、列对齐、标签与动画。

## 验证
- 启动前端后页面风格统一，折线图平滑显示且无干扰背景，告警列表对齐清晰，指标卡字体增大且可读。