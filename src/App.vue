<template>
  <CosmicBackground />
  <div class="app">
    <DashboardView />
    <StatusBar />
  </div>
  </template>
<script setup lang="ts">
import DashboardView from '@/views/DashboardView.vue'
import StatusBar from '@/components/layout/StatusBar.vue'
import CosmicBackground from '@/components/background/CosmicBackground.vue'
</script>
<style>
html, body, #app { height: 100% }
.app { min-height: 100%; display: grid; grid-template-rows: 1fr auto; position: relative; z-index: 3 }
</style>
