<template>
  <el-container class="app-layout">
    <el-header class="app-header">
      <div class="header-left">
        <div class="logo">SD</div>
        <div>
          <div class="app-name">任务管理</div>
          <div class="app-sub">Study-Demo · 项目一</div>
        </div>
      </div>
      <div class="header-right">
        <el-tag type="info" size="small" effect="plain">{{ displayName }}</el-tag>
        <el-button text bg :icon="SwitchButton" @click="logout">退出登录</el-button>
      </div>
    </el-header>

    <el-main class="app-main">
      <router-view />
    </el-main>
  </el-container>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessageBox } from 'element-plus'
import { SwitchButton } from '@element-plus/icons-vue'
import { clearSession, getUser } from '../utils/auth'

const router = useRouter()
const displayName = computed(() => getUser()?.userName || '未登录用户')

async function logout() {
  try {
    await ElMessageBox.confirm('确定要退出登录吗？', '提示', {
      confirmButtonText: '退出',
      cancelButtonText: '取消',
      type: 'warning',
    })
  } catch {
    return
  }
  clearSession()
  router.replace('/login')
}
</script>

<style scoped>
.app-layout {
  min-height: 100%;
}

.app-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 64px;
  padding: 0 28px;
  background: #fff;
  border-bottom: 1px solid #e5e7eb;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.logo {
  width: 38px;
  height: 38px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 10px;
  background: #4f46e5;
  color: #fff;
  font-weight: 700;
  font-size: 14px;
}

.app-name {
  font-size: 16px;
  font-weight: 600;
  line-height: 1.3;
}

.app-sub {
  font-size: 12px;
  color: #9ca3af;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 14px;
}

.app-main {
  padding: 0;
}
</style>
