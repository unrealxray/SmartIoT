<script setup>
import { useRoute, useRouter } from 'vue-router'

// useRoute = current URL info | useRouter = navigate to another page
const route = useRoute()
const router = useRouter()

// Read user role saved at login (fallback to Admin for now)
const role = localStorage.getItem('role') || 'Admin'

function handleLogout() {
  localStorage.removeItem('token')
  localStorage.removeItem('role')
  router.push('/login')
}
</script>

<template>
  <el-container style="min-height: 100vh">
    <!-- Left Sidebar -->
    <el-aside width="220px" style="background-color: #1f2d3d; color: #fff">
      <div class="logo">SmartIoT</div>

      <!-- router prop navigates to each menu item's index path -->
      <el-menu
        router
        :default-active="route.path"
        background-color="#1f2d3d"
        text-color="#bfcbd9"
        active-text-color="#409eff"
        style="border-right: none"
      >
        <el-menu-item index="/dashboard">
          <el-icon><DataLine /></el-icon>
          <span>Dashboard</span>
        </el-menu-item>

        <el-menu-item index="/devices">
          <el-icon><Cpu /></el-icon>
          <span>Devices & Commands</span>
        </el-menu-item>

        <el-menu-item index="/alarms">
          <el-icon><Bell /></el-icon>
          <span>Alarms & Rules</span>
        </el-menu-item>

        <el-menu-item index="/users">
          <el-icon><User /></el-icon>
          <span>Users & Groups</span>
        </el-menu-item>
      </el-menu>
    </el-aside>

    <!-- Right Area (Header + Main Content) -->
    <el-container>
      <el-header class="header">
        <span class="title">SmartIoT Console</span>
        <div>
          <el-tag style="margin-right: 12px">{{ role }}</el-tag>
          <el-button type="danger" plain size="small" @click="handleLogout">
            Logout
          </el-button>
        </div>
      </el-header>

      <el-main style="background-color: #f5f7fa">
        <!-- Nested pages (Dashboard, Devices, Alarms, Users) render here -->
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<style scoped>
.logo {
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  font-weight: bold;
  border-bottom: 1px solid #2f4052;
}
.header {
  background-color: #fff;
  border-bottom: 1px solid #e4e7ed;
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.title {
  font-size: 16px;
  font-weight: 600;
}
</style>