<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import * as echarts from 'echarts'
import request, { USE_MOCK, isOkCode } from '../api/request'

// Check role from login (VIEWER is read-only)
const role = localStorage.getItem('role') || 'ADMIN'
const canEdit = computed(() => role === 'ADMIN' || role === 'OPERATOR')

const searchText = ref('')
const filterGroup = ref('ALL')
const filterStatus = ref('ALL')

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
const commandText = ref('{"fan": "ON"}')

// Add device dialog state (HLD Table 7: productId, groupId, deviceName)
const showAddDialog = ref(false)
const newDevice = ref({ productId: 1, groupId: 1, deviceName: '' })

const historyChartRef = ref(null)
let historyChart = null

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
  if (isOkCode(res.code)) {
    devices.value = res.data
    if (devices.value.length > 0) selectDevice(devices.value[0])
  }
}

async function selectDevice(row) {
  selectedDevice.value = row

  if (!USE_MOCK) {
    const shadowRes = await request.get(`/devices/${row.id}/shadow`)
    if (isOkCode(shadowRes.code)) {
      selectedDevice.value.shadow = shadowRes.data
    }
    const telRes = await request.get(`/devices/${row.id}/telemetry?range=24h&agg=avg`)
    if (isOkCode(telRes.code)) {
      const items = telRes.data.items || []
      selectedDevice.value.history = {
        times: items.map((p) => p.ts),
        values: items.map((p) => p.temp),
      }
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
    ElMessage.warning('Please enter a command JSON')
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
    let payloadObj
    try {
      payloadObj = JSON.parse(commandText.value)
    } catch {
      payloadObj = { command: commandText.value }
    }
    const res = await request.post(`/devices/${selectedDevice.value.id}/commands`, {
      payload: payloadObj,
    })
    if (!isOkCode(res.code)) return
  }

  ElMessage.success(`Command sent to ${selectedDevice.value.name} (PENDING)`)
}

async function handleAddDevice() {
  if (!newDevice.value.deviceName.trim()) {
    ElMessage.warning('Please enter a device name')
    return
  }

  if (!USE_MOCK) {
    const res = await request.post('/devices', newDevice.value)
    if (!isOkCode(res.code)) return
    devices.value.push({
      id: res.data.id,
      name: newDevice.value.deviceName,
      deviceKey: res.data.deviceKey,
      group: `Group-${newDevice.value.groupId}`,
      status: res.data.status || 'OFFLINE',
      shadow: { temp: '--', humidity: '--', lastSeen: 'Never' },
      history: { times: ['08:00', '10:00'], values: [0, 0] },
    })
  } else {
    devices.value.push({
      id: 'dev-' + Date.now(),
      name: newDevice.value.deviceName,
      deviceKey: 'KEY-NEW-' + Math.floor(Math.random() * 1000),
      group: newDevice.value.groupId === 1 ? 'Lab-A' : 'Lab-B',
      status: 'OFFLINE',
      shadow: { temp: '--', humidity: '--', lastSeen: 'Never' },
      history: { times: ['08:00', '10:00'], values: [0, 0] },
    })
  }

  newDevice.value = { productId: 1, groupId: 1, deviceName: '' }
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
    <el-card style="margin-bottom: 16px">
      <div class="toolbar">
        <div class="filters">
          <el-input v-model="searchText" placeholder="Search device..." clearable style="width: 200px" />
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
          <el-descriptions title="Device Shadow" :column="1" border size="small">
            <el-descriptions-item label="deviceKey">{{ selectedDevice.deviceKey }}</el-descriptions-item>
            <el-descriptions-item label="Temperature">{{ selectedDevice.shadow.temp }}</el-descriptions-item>
            <el-descriptions-item label="Humidity">{{ selectedDevice.shadow.humidity }}</el-descriptions-item>
            <el-descriptions-item label="Last Seen">{{ selectedDevice.shadow.lastSeen }}</el-descriptions-item>
          </el-descriptions>

          <div v-if="canEdit" style="margin-top: 16px">
            <div class="section-title">Send Command</div>
            <div class="command-row">
              <el-input v-model="commandText" placeholder='{"fan": "ON"}' />
              <el-button type="warning" @click="handleSendCommand">Send</el-button>
            </div>
          </div>

          <div style="margin-top: 16px">
            <div class="section-title">History Chart</div>
            <div ref="historyChartRef" style="width: 100%; height: 200px"></div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-dialog v-model="showAddDialog" title="Add Device" width="420px">
      <el-form label-position="top">
        <el-form-item label="Product ID">
          <el-input-number v-model="newDevice.productId" :min="1" style="width: 100%" />
        </el-form-item>
        <el-form-item label="Group ID">
          <el-select v-model="newDevice.groupId" style="width: 100%">
            <el-option label="Lab-A (ID: 1)" :value="1" />
            <el-option label="Lab-B (ID: 2)" :value="2" />
          </el-select>
        </el-form-item>
        <el-form-item label="Device Name">
          <el-input v-model="newDevice.deviceName" placeholder="Room 101 Sensor" />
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
.toolbar { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
.filters { display: flex; gap: 10px; }
.section-title { font-weight: 600; font-size: 14px; margin-bottom: 8px; }
.command-row { display: flex; gap: 8px; }
</style>