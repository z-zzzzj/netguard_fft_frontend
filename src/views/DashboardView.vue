<template>
  <div class="dashboard-container">
    <section class="metrics-section">
      <KeyMetrics />
    </section>
    <section class="main-section">
      <div class="charts-column">
        <div class="card flow-chart-card">
          <TrafficFlowChart />
        </div>
      </div>
      <div class="side-column">
        <div class="card pie-chart-card">
          <AttackTypePieChart />
        </div>
        <div class="card alert-card">
          <AlertPanel />
        </div>
      </div>
    </section>
  </div>
</template>
<script setup>
import KeyMetrics from '@/components/KeyMetrics.vue'
import TrafficFlowChart from '@/components/charts/TrafficFlowChart.vue'
import AttackTypePieChart from '@/components/charts/AttackTypePieChart.vue'
import AlertPanel from '@/components/AlertPanel.vue'
</script>
<style scoped>
.dashboard-container { height: calc(100vh - 60px); padding: 1rem 2rem; display: flex; flex-direction: column; gap: 1.5rem }
.metrics-section { flex: 0 0 auto }
.main-section { flex: 1; display: grid; grid-template-columns: 2fr 1fr; gap: 1.5rem; min-height: 0 }
.charts-column { display: flex; flex-direction: column }
.flow-chart-card { flex: 1; position: relative; min-height: 0 }
.side-column { display: flex; flex-direction: column; gap: 1.5rem }
.pie-chart-card { flex: 0 0 250px }
.alert-card { flex: 1; min-height: 0; display: flex; flex-direction: column; overflow: hidden }
</style>
