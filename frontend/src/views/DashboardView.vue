<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import * as echarts from 'echarts'
import request, { USE_MOCK, isOkCode } from '../api/request'

// Summary card counts (HLD Table 11: GET /api/dashboard/summary)
const summary = ref({
  deviceCount: 0,
  onlineCount: 0,
  offlineCount: 0,
  activeAlarmCount: 0,
})

const selectedDevice = ref('dev-001')
const deviceOptions = [
  { id: 'dev-001', label: 'Temp-Sensor-01 (Lab-A)' },
  { id: 'dev-002', label: 'Temp-Sensor-02 (Lab-A)' },
  { id: 'dev-003', label: 'Hum-Sensor-01 (Lab-B)' },
]

const MOCK_TELEMETRY = {
  'dev-001': {
    times: ['08:00', '10:00', '12:00', '14:00', '16:00', '18:00'],
    values: [24.2, 26.8, 31.5, 29.0, 27.4, 25.6],
    unit: '°C',
    name: 'Temperature',
  },
  'dev-002': {
    times: ['08:00', '10:00', '12:00', '14:00', '16:00', '18:00'],
    values: [45.0, 62.3, 81.2, 84.5, 72.1, 60.4],
    unit: '°C',
    name: 'Temperature',
  },
  'dev-003': {
    times: ['08:00', '10:00', '12:00', '14:00', '16:00', '18:00'],
    values: [52, 55, 60, 58, 54, 51],
    unit: '%',
    name: 'Humidity',
  },
}

const chartRef = ref(null)
let chart = null

async function loadSummary() {
  if (USE_MOCK) {
    summary.value = {
      deviceCount: 24,
      onlineCount: 20,
      offlineCount: 4,
      activeAlarmCount: 2,
    }
    return
  }
  const res = await request.get('/dashboard/summary')
  if (isOkCode(res.code)) {
    summary.value = {
      deviceCount: res.data.deviceCount,
      onlineCount: res.data.onlineCount,
      offlineCount:
        res.data.offlineCount ?? res.data.deviceCount - res.data.onlineCount,
      activeAlarmCount: res.data.activeAlarmCount,
    }
  }
}

async function loadChart() {
  let seriesData = MOCK_TELEMETRY[selectedDevice.value]

  if (!USE_MOCK) {
    const res = await request.get(
      `/devices/${selectedDevice.value}/telemetry?range=24h&agg=avg`
    )
    if (isOkCode(res.code)) {
      const items = res.data.items || []
      seriesData = {
        times: items.map((p) => p.ts),
        values: items.map((p) => p.temp),
        unit: '°C',
        name: 'Temperature',
      }
    }
  }

  if (!chart) return
  chart.setOption({
    tooltip: { trigger: 'axis' },
    xAxis: { type: 'category', data: seriesData.times },
    yAxis: { type: 'value', name: seriesData.unit },
    series: [
      {
        name: seriesData.name,
        type: 'line',
        smooth: true,
        data: seriesData.values,
        lineStyle: { width: 3, color: '#409eff' },
      },
    ],
  })
}

function handleResize() {
  if (chart) chart.resize()
}

onMounted(() => {
  chart = echarts.init(chartRef.value)
  loadSummary()
  loadChart()
  window.addEventListener('resize', handleResize)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize)
  if (chart) chart.dispose()
})
</script>

<template>
  <div>
    <!-- 4 Summary Cards -->
    <el-row :gutter="16" style="margin-bottom: 20px">
      <el-col :span="6">
        <el-card shadow="hover">
          <div class="card-label">Total Devices</div>
          <div class="card-value">{{ summary.deviceCount }}</div>
        </el-card>
      </el-col>

      <el-col :span="6">
        <el-card shadow="hover">
          <div class="card-label">Online</div>
          <div class="card-value online">{{ summary.onlineCount }}</div>
        </el-card>
      </el-col>

      <el-col :span="6">
        <el-card shadow="hover">
          <div class="card-label">Offline</div>
          <div class="card-value offline">{{ summary.offlineCount }}</div>
        </el-card>
      </el-col>

      <el-col :span="6">
        <el-card shadow="hover">
          <div class="card-label">Active Alarms</div>
          <div class="card-value alarm">{{ summary.activeAlarmCount }}</div>
        </el-card>
      </el-col>
    </el-row>

    <!-- ECharts Line Chart Card -->
    <el-card>
      <template #header>
        <div class="chart-header">
          <span>Device Telemetry Trend (ECharts)</span>
          <el-select
            v-model="selectedDevice"
            style="width: 240px"
            @change="loadChart"
          >
            <el-option
              v-for="item in deviceOptions"
              :key="item.id"
              :label="item.label"
              :value="item.id"
            />
          </el-select>
        </div>
      </template>

      <div ref="chartRef" style="width: 100%; height: 360px"></div>
    </el-card>
  </div>
</template>

<style scoped>
.card-label {
  font-size: 14px;
  color: #606266;
  margin-bottom: 8px;
}
.card-value {
  font-size: 32px;
  font-weight: bold;
  color: #303133;
}
.online { color: #67c23a; }
.offline { color: #909399; }
.alarm { color: #f56c6c; }
.chart-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-weight: 600;
}
</style>