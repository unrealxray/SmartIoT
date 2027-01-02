<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import request, { USE_MOCK, isOkCode } from '../api/request'

const router = useRouter()

// Reactive form state bound to inputs via v-model
const username = ref('')
const password = ref('')
const errorMsg = ref('')
const loading = ref(false)

// Demo users for mock mode (matches SRS roles)
const MOCK_USERS = {
  admin: { pass: '123456', role: 'ADMIN' },
  operator: { pass: '123456', role: 'OPERATOR' },
  viewer: { pass: '123456', role: 'VIEWER' },
}

async function handleLogin() {
  errorMsg.value = ''

  if (!username.value || !password.value) {
    errorMsg.value = 'Please enter username and password'
    return
  }

  loading.value = true
  try {
    if (USE_MOCK) {
      const user = MOCK_USERS[username.value]
      if (!user || user.pass !== password.value) {
        errorMsg.value = 'Invalid username or password'
        return
      }
      localStorage.setItem('token', 'mock-jwt-token-' + username.value)
      localStorage.setItem('role', user.role)
      localStorage.setItem('username', username.value)
    } else {
      // Real backend call (HLD Table 6: POST /api/auth/login)
      const res = await request.post('/auth/login', {
        username: username.value,
        password: password.value,
      })
      if (!isOkCode(res.code)) {
        errorMsg.value = res.message || 'Login failed'
        return
      }
      localStorage.setItem('token', res.data.token)
      localStorage.setItem('role', res.data.role)
      localStorage.setItem('username', res.data.username)
    }

    ElMessage.success('Login successful')
    router.push('/dashboard')
  } catch (err) {
    errorMsg.value = 'Cannot connect to server'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="login-page">
    <el-card class="login-card">
      <h2 class="title">SmartIoT Login</h2>

      <el-form label-position="top" @submit.prevent="handleLogin">
        <el-form-item label="Username">
          <el-input v-model="username" placeholder="admin / operator / viewer" />
        </el-form-item>

        <el-form-item label="Password">
          <el-input
            v-model="password"
            type="password"
            show-password
            placeholder="123456"
          />
        </el-form-item>

        <el-button
          type="primary"
          native-type="submit"
          :loading="loading"
          style="width: 100%; margin-top: 8px"
        >
          Login
        </el-button>
      </el-form>

      <el-alert
        v-if="errorMsg"
        :title="errorMsg"
        type="error"
        show-icon
        :closable="false"
        style="margin-top: 16px"
      />
    </el-card>
  </div>
</template>

<style scoped>
.login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #f0f2f5;
}
.login-card {
  width: 380px;
}
.title {
  text-align: center;
  margin-bottom: 24px;
}
</style>