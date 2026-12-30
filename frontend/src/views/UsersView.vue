<script setup>
import { ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import request, { USE_MOCK } from '../api/request'

const currentRole = localStorage.getItem('role') || 'Admin'
const isAdmin = currentRole === 'Admin'
const activeTab = ref('users')

// Mock users (HLD M01: GET/POST /api/users)
const users = ref([
  { id: 1, username: 'meret', email: 'unrealxray@gmail.com', role: 'Admin', group: 'All' },
  { id: 2, username: 'akmuhammet', email: 'akmuhammetorazmuhammedow005@gmail.com', role: 'Operator', group: 'Lab-A' },
  { id: 3, username: 'guest', email: 'guest@smartiot.edu', role: 'Viewer', group: 'Lab-A' },
])

// Mock device groups (HLD M02: GET/POST /api/groups)
const groups = ref([
  { id: 1, name: 'Lab-A', deviceCount: 14, description: 'Temperature monitoring room' },
  { id: 2, name: 'Lab-B', deviceCount: 10, description: 'Humidity test area' },
])

const showUserDialog = ref(false)
const newUser = ref({ username: '', email: '', role: 'Operator', group: 'Lab-A' })

async function handleAddUser() {
  if (!newUser.value.username || !newUser.value.email) {
    ElMessage.warning('Please enter username and email')
    return
  }

  if (!USE_MOCK) {
    const res = await request.post('/users', newUser.value)
    if (res.code !== 200) return
  }

  users.value.push({ id: Date.now(), ...newUser.value })
  newUser.value = { username: '', email: '', role: 'Operator', group: 'Lab-A' }
  showUserDialog.value = false
  ElMessage.success('User created')
}

function handleRoleChange(row) {
  ElMessage.success(`Updated ${row.username} role to ${row.role}`)
}

async function handleDeleteUser(row) {
  try {
    await ElMessageBox.confirm(
      `Delete user "${row.username}"?`,
      'Confirm Delete',
      { type: 'warning', confirmButtonText: 'Delete', cancelButtonText: 'Cancel' }
    )
  } catch {
    return
  }

  users.value = users.value.filter((u) => u.id !== row.id)
  ElMessage.success('User deleted')
}
</script>

<template>
  <div>
    <!-- Non-admin users see access warning -->
    <el-alert
      v-if="!isAdmin"
      title="Admin Only — You do not have permission to manage users and groups."
      type="warning"
      show-icon
      :closable="false"
    />

    <el-card v-else>
      <div class="top-row">
        <el-tabs v-model="activeTab" style="flex: 1">
          <el-tab-pane label="Users" name="users" />
          <el-tab-pane label="Device Groups" name="groups" />
        </el-tabs>
        <el-button
          v-if="activeTab === 'users'"
          type="primary"
          size="small"
          @click="showUserDialog = true"
        >
          + Add User
        </el-button>
      </div>

      <!-- Users Table -->
      <el-table v-if="activeTab === 'users'" :data="users" style="width: 100%">
        <el-table-column prop="username" label="Username" />
        <el-table-column prop="email" label="Email" />
        <el-table-column label="Role" width="160">
          <template #default="{ row }">
            <el-select v-model="row.role" size="small" @change="handleRoleChange(row)">
              <el-option label="Admin" value="Admin" />
              <el-option label="Operator" value="Operator" />
              <el-option label="Viewer" value="Viewer" />
            </el-select>
          </template>
        </el-table-column>
        <el-table-column prop="group" label="Device Group" width="130" />
        <el-table-column label="Actions" width="120">
          <template #default="{ row }">
            <el-button type="danger" plain size="small" @click="handleDeleteUser(row)">
              Delete
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- Device Groups Table -->
      <el-table v-else :data="groups" style="width: 100%">
        <el-table-column prop="name" label="Group Name" />
        <el-table-column prop="deviceCount" label="Devices" width="120" />
        <el-table-column prop="description" label="Description" />
      </el-table>
    </el-card>

    <!-- Add User Dialog -->
    <el-dialog v-model="showUserDialog" title="Add User" width="420px">
      <el-form label-position="top">
        <el-form-item label="Username">
          <el-input v-model="newUser.username" placeholder="newuser" />
        </el-form-item>
        <el-form-item label="Email">
          <el-input v-model="newUser.email" placeholder="user@smartiot.edu" />
        </el-form-item>
        <el-form-item label="Role">
          <el-select v-model="newUser.role" style="width: 100%">
            <el-option label="Admin" value="Admin" />
            <el-option label="Operator" value="Operator" />
            <el-option label="Viewer" value="Viewer" />
          </el-select>
        </el-form-item>
        <el-form-item label="Device Group">
          <el-select v-model="newUser.group" style="width: 100%">
            <el-option label="All" value="All" />
            <el-option label="Lab-A" value="Lab-A" />
            <el-option label="Lab-B" value="Lab-B" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showUserDialog = false">Cancel</el-button>
        <el-button type="primary" @click="handleAddUser">Save</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.top-row {
  display: flex;
  align-items: center;
  gap: 16px;
}
</style>