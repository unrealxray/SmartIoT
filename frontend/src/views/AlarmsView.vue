<script setup>
import { ref, computed } from 'vue'
import { ElMessage } from 'element-plus'
import request, { USE_MOCK } from '../api/request'

const role = localStorage.getItem('role') || 'Admin'
const canEdit = computed(() => role === 'Admin' || role === 'Operator')

// Alarm rules (HLD M04: POST /api/alarm-rules)
const rules = ref([
  { id: 1, metric: 'Temperature', threshold: '> 80 °C', consecutive: 3, silenceSeconds: 300, enabled: true },
  { id: 2, metric: 'Humidity', threshold: '> 85 %', consecutive: 2, silenceSeconds: 180, enabled: true },
])

// Alarm log (HLD M04: POST /api/alarms/{id}/ack)
const alarms = ref([
  { id: 101, time: '2026-12-30 14:12', device: 'Temp-Sensor-02', message: 'High temperature (84.5 °C)', status: 'ACTIVE' },
  { id: 102, time: '2026-12-30 13:40', device: 'Temp-Sensor-02', message: 'Device went offline', status: 'ACK' },
  { id: 103, time: '2026-12-30 11:05', device: 'Hum-Sensor-01', message: 'Humidity spike (88%)', status: 'RESOLVED' },
])

const showRuleDialog = ref(false)
const newRule = ref({
  metric: 'Temperature',
  threshold: '> 75 °C',
  consecutive: 3,
  silenceSeconds: 300,
})

function statusTagType(status) {
  if (status === 'ACTIVE') return 'danger'
  if (status === 'ACK') return 'warning'
  return 'success'
}

async function handleAddRule() {
  if (!newRule.value.metric || !newRule.value.threshold) {
    ElMessage.warning('Please fill in metric and threshold')
    return
  }

  if (!USE_MOCK) {
    const res = await request.post('/alarm-rules', newRule.value)
    if (res.code !== 200) return
  }

  rules.value.push({
    id: Date.now(),
    ...newRule.value,
    enabled: true,
  })
  showRuleDialog.value = false
  ElMessage.success('Alarm rule created')
}

async function handleAck(row) {
  if (!USE_MOCK) {
    const res = await request.post(`/alarms/${row.id}/ack`, { note: 'Checked by operator' })
    if (res.code !== 200) return
  }
  row.status = 'ACK'
  ElMessage.success(`Alarm #${row.id} acknowledged`)
}

function handleResolve(row) {
  row.status = 'RESOLVED'
  ElMessage.success(`Alarm #${row.id} resolved`)
}
</script>

<template>
  <div>
    <!-- Alarm Rules Card -->
    <el-card style="margin-bottom: 16px">
      <template #header>
        <div class="card-header">
          <span>Alarm Rules</span>
          <el-button v-if="canEdit" type="primary" size="small" @click="showRuleDialog = true">
            + Add Rule
          </el-button>
        </div>
      </template>

      <el-table :data="rules" style="width: 100%">
        <el-table-column prop="metric" label="Metric" />
        <el-table-column prop="threshold" label="Threshold" />
        <el-table-column prop="consecutive" label="Consecutive (N)" width="140" />
        <el-table-column prop="silenceSeconds" label="Silence (sec)" width="130" />
        <el-table-column label="Enabled" width="100">
          <template #default="{ row }">
            <el-switch v-model="row.enabled" :disabled="!canEdit" />
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- Alarm Log Card -->
    <el-card header="Alarm Log">
      <el-table :data="alarms" style="width: 100%">
        <el-table-column prop="time" label="Time" width="160" />
        <el-table-column prop="device" label="Device" width="150" />
        <el-table-column prop="message" label="Message" />
        <el-table-column label="Status" width="110">
          <template #default="{ row }">
            <el-tag :type="statusTagType(row.status)">{{ row.status }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column v-if="canEdit" label="Actions" width="210">
          <template #default="{ row }">
            <el-button
              v-if="row.status === 'ACTIVE'"
              type="warning"
              size="small"
              @click="handleAck(row)"
            >
              Acknowledge
            </el-button>
            <el-button
              v-if="row.status !== 'RESOLVED'"
              type="success"
              size="small"
              @click="handleResolve(row)"
            >
              Resolve
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- Add Rule Dialog -->
    <el-dialog v-model="showRuleDialog" title="Add Alarm Rule" width="420px">
      <el-form label-position="top">
        <el-form-item label="Metric">
          <el-input v-model="newRule.metric" placeholder="Temperature" />
        </el-form-item>
        <el-form-item label="Threshold">
          <el-input v-model="newRule.threshold" placeholder="> 80 °C" />
        </el-form-item>
        <el-form-item label="Consecutive Count (N)">
          <el-input-number v-model="newRule.consecutive" :min="1" :max="20" />
        </el-form-item>
        <el-form-item label="Silence Seconds">
          <el-input-number v-model="newRule.silenceSeconds" :min="0" :step="60" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showRuleDialog = false">Cancel</el-button>
        <el-button type="primary" @click="handleAddRule">Save</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: 600;
}
</style>