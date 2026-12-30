<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import * as echarts from 'echarts'
import request, { USE_MOCK } from '../api/request'

// Check role from login (Viewer is read-only)
const role = localStorage.getItem('role') || 'Admin'
const canEdit = computed(() => role === 'Admin' || role === 'Operator')

// Filter controls
const searchText = ref('')
const filterGroup = ref('ALL')
const filterStatus = ref('ALL')

// Mock device list (matches HLD M02 & M03)
const devices = ref([
  {
    id: 'dev-001',
    name: 'Temp-Sensor-01',
    deviceKey: 'KEY-LABA-001',
    group: 'Lab-A',
    status: 'ONLINE',
    shadow: { temp: '26.5 °C', humidity: '54%', lastSeen: '10 sec ago' },
    history: { times: ['08:00', '10:00', '12:00', '14:00'], values: [24, 26, 29, 26.5] },
  },
  {
    id: 'dev-002',
    name: 'Temp-Sensor-02',
    deviceKey: 'KEY-LABA-002',
    group: 'Lab-A',
    status: 'OFFLINE',
    shadow: { temp: '82.1 °C', humidity: '40%', lastSeen: '18 min ago' },
    history: { times: ['08:00', '10:00', '12:00', '14:00'], values: [50, 68, 84, 82.1] },
  },
  {
    id: 'dev-003',
    name: 'Hum-Sensor-01',
    deviceKey: 'KEY-LABB-001',
    group: 'Lab-B',
    status: 'ONLINE',
    shadow: { temp: '23.0 °C', humidity: '58%', lastSeen: '5 sec ago' },
    history: { times: ['08:00', '10:00', '12:00', '14:00'], values: [52, 55, 60, 58] },
  },
])

const selectedDevice = ref(devices.value[0])
const commandText = ref('reboot')

// Add device dialog state
const showAddDialog = ref(false)
const newDevice = ref({ name: '', deviceKey: '', group: 'Lab-A' })

// Chart reference
const historyChartRef = ref(null)
let historyChart = null

// Auto-filtered list for table
const filteredDevices = computed(() => {
  return devices.value.filter((d) => {
    const matchName = d.name.toLowerCase().includes(searchText.value.toLowerCase())
    const matchGroup = filterGroup.value === 'ALL' || d.group === filterGroup.value
    const matchStatus = filterStatus.value === 'ALL' || d.status === filterStatus.value
    return matchName && matchGroup && matchStatus
  })
})

async function loadDevices() {
  if (USE_MOCK) return
  const res = await request.get('/devices')
  if (res.code === 200) {
    devices.value = res.data
    if (devices.value.length > 0) selectDevice(devices.value[0])
  }
}

async function selectDevice(row) {
  selectedDevice.value = row

  if (!USE_MOCK) {
    const shadowRes = await request.get(`/devices/${row.id}/shadow`)
    if (shadowRes.code === 200) {
      selectedDevice.value.shadow = shadowRes.data
    }
    const telRes = await request.get(`/devices/${row.id}/telemetry?range=24h&agg=avg`)
    if (telRes.code === 200) {
      selectedDevice.value.history = telRes.data
    }
  }

  updateHistoryChart()
}

function updateHistoryChart() {
  if (!historyChart || !selectedDevice.value) return
  const h = selectedDevice.value.history
  historyChart.setOption({
    tooltip: { trigger: 'axis' },
    grid: { left: 40, right: 20, top: 20, bottom: 30 },
    xAxis: { type: 'category', data: h.times },
    yAxis: { type: 'value' },
    series: [{ type: 'line', smooth: true, data: h.values, color: '#409eff' }],
  })
}

// Confirmation pop-up before sending remote command (NF-USA-01)
async function handleSendCommand() {
  if (!commandText.value.trim()) {
    ElMessage.warning('Please enter a command')
    return
  }

  try {
    await ElMessageBox.confirm(
      `Send command "${commandText.value}" to ${selectedDevice.value.name}?`,
      'Confirm Command',
      { type: 'warning', confirmButtonText: 'Send', cancelButtonText: 'Cancel' }
    )
  } catch {
    return
  }

  if (!USE_MOCK) {
    const res = await request.post(`/devices/${selectedDevice.value.id}/commands`, {
      command: commandText.value,
    })
    if (res.code !== 200) return
  }

  ElMessage.success(`Command "${commandText.value}" sent (ACK pending)`)
}

async function handleAddDevice() {
  if (!newDevice.value.name || !newDevice.value.deviceKey) {
    ElMessage.warning('Please fill in device name and deviceKey')
    return
  }

  if (!USE_MOCK) {
    const res = await request.post('/devices', newDevice.value)
    if (res.code !== 200) return
  }

  devices.value.push({
    id: 'dev-' + Date.now(),
    name: newDevice.value.name,
    deviceKey: newDevice.value.deviceKey,
    group: newDevice.value.group,
    status: 'OFFLINE',
    shadow: { temp: '--', humidity: '--', lastSeen: 'Never' },
    history: { times: ['08:00', '10:00'], values: [0, 0] },
  })

  newDevice.value = { name: '', deviceKey: '', group: 'Lab-A' }
  showAddDialog.value = false
  ElMessage.success('Device added')
}

onMounted(() => {
  historyChart = echarts.init(historyChartRef.value)
  loadDevices()
  updateHistoryChart()
})

onBeforeUnmount(() => {
  if (historyChart) historyChart.dispose()
})
</script>

<template>
  <div>
    <!-- Filter Bar -->
    <el-card style="margin-bottom: 16px">
      <div class="toolbar">
        <div class="filters">
          <el-input
            v-model="searchText"
            placeholder="Search device..."
            clearable
            style="width: 200px"
          />
          <el-select v-model="filterGroup" style="width: 140px">
            <el-option label="All Groups" value="ALL" />
            <el-option label="Lab-A" value="Lab-A" />
            <el-option label="Lab-B" value="Lab-B" />
          </el-select>
          <el-select v-model="filterStatus" style="width: 140px">
            <el-option label="All Status" value="ALL" />
            <el-option label="ONLINE" value="ONLINE" />
            <el-option label="OFFLINE" value="OFFLINE" />
          </el-select>
        </div>

        <el-button v-if="canEdit" type="primary" @click="showAddDialog = true">
          + Add Device
        </el-button>
      </div>
    </el-card>

    <!-- Left Table + Right Detail Panel -->
    <el-row :gutter="16">
      <el-col :span="13">
        <el-card header="Device List">
          <el-table
            :data="filteredDevices"
            highlight-current-row
            style="width: 100%; cursor: pointer"
            @row-click="selectDevice"
          >
            <el-table-column prop="name" label="Device Name" />
            <el-table-column prop="group" label="Group" width="100" />
            <el-table-column label="Status" width="110">
              <template #default="{ row }">
                <el-tag :type="row.status === 'ONLINE' ? 'success' : 'info'">
                  {{ row.status }}
                </el-tag>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>

      <el-col :span="11">
        <el-card v-if="selectedDevice" :header="`Device Detail — ${selectedDevice.name}`">
          <!-- Device Shadow -->
          <el-descriptions title="Device Shadow" :column="1" border size="small">
            <el-descriptions-item label="deviceKey">
              {{ selectedDevice.deviceKey }}
            </el-descriptions-item>
            <el-descriptions-item label="Temperature">
              {{ selectedDevice.shadow.temp }}
            </el-descriptions-item>
            <el-descriptions-item label="Humidity">
              {{ selectedDevice.shadow.humidity }}
            </el-descriptions-item>
            <el-descriptions-item label="Last Seen">
              {{ selectedDevice.shadow.lastSeen }}
            </el-descriptions-item>
          </el-descriptions>

          <!-- Send Command (hidden for Viewer) -->
          <div v-if="canEdit" style="margin-top: 16px">
            <div class="section-title">Send Command</div>
            <div class="command-row">
              <el-input v-model="commandText" placeholder="e.g. reboot, set_temp:25" />
              <el-button type="warning" @click="handleSendCommand">Send</el-button>
            </div>
          </div>

          <!-- History Chart -->
          <div style="margin-top: 16px">
            <div class="section-title">History Chart</div>
            <div ref="historyChartRef" style="width: 100%; height: 200px"></div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- Add Device Dialog -->
    <el-dialog v-model="showAddDialog" title="Add Device" width="420px">
      <el-form label-position="top">
        <el-form-item label="Device Name">
          <el-input v-model="newDevice.name" placeholder="Temp-Sensor-03" />
        </el-form-item>
        <el-form-item label="deviceKey">
          <el-input v-model="newDevice.deviceKey" placeholder="KEY-LABA-003" />
        </el-form-item>
        <el-form-item label="Group">
          <el-select v-model="newDevice.group" style="width: 100%">
            <el-option label="Lab-A" value="Lab-A" />
            <el-option label="Lab-B" value="Lab-B" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showAddDialog = false">Cancel</el-button>
        <el-button type="primary" @click="handleAddDevice">Save</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}
.filters {
  display: flex;
  gap: 10px;
}
.section-title {
  font-weight: 600;
  font-size: 14px;
  margin-bottom: 8px;
}
.command-row {
  display: flex;
  gap: 8px;
}
</style>