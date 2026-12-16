<template>
  <div class="login-page">
    <div class="login-shell">
      <div class="brand-panel">
        <div class="brand-mark">SD</div>
        <h1>任务管理 API</h1>
        <p>全栈 + Agent 工程师学习计划 · 项目一</p>
        <ul class="feature-list">
          <li><el-icon><CircleCheck /></el-icon> JWT 注册登录</li>
          <li><el-icon><CircleCheck /></el-icon> 项目 / 任务 CRUD</li>
        </ul>
        <div class="feature-list">
          <li><el-icon><CircleCheck /></el-icon> 状态流转与筛选</li>
          <li><el-icon><CircleCheck /></el-icon> Vue3 + Element Plus</li>
        </div>
      </div>

      <div class="form-panel">
        <el-card class="login-card" shadow="never">
          <el-tabs v-model="mode" class="login-tabs">
            <el-tab-pane label="登录" name="login" />
            <el-tab-pane label="注册" name="register" />
          </el-tabs>

          <h2 class="form-title">{{ mode === 'login' ? '欢迎回来' : '创建账号' }}</h2>
          <p class="form-subtitle muted">
            {{ mode === 'login' ? '登录后开始管理你的项目与任务' : '填写信息，加入 Study-Demo' }}
          </p>

          <el-form
            ref="formRef"
            :model="form"
            :rules="rules"
            label-position="top"
            @keyup.enter="submit"
          >
            <el-form-item label="用户名" prop="userName">
              <el-input
                v-model="form.userName"
                placeholder="请输入用户名"
                :prefix-icon="User"
                clearable
              />
            </el-form-item>

            <el-form-item label="密码" prop="password">
              <el-input
                v-model="form.password"
                type="password"
                placeholder="请输入密码"
                :prefix-icon="Lock"
                show-password
                clearable
              />
            </el-form-item>

            <template v-if="mode === 'register'">
              <el-form-item label="确认密码" prop="confirm_pwd">
                <el-input
                  v-model="form.confirm_pwd"
                  type="password"
                  placeholder="请再次输入密码"
                  :prefix-icon="Lock"
                  show-password
                  clearable
                />
              </el-form-item>
              <el-form-item label="邮箱 / 手机号（至少填一项）" prop="contact">
                <el-input
                  v-model="form.contact"
                  placeholder="邮箱或 11 位手机号"
                  :prefix-icon="Message"
                  clearable
                />
              </el-form-item>
            </template>

            <el-button
              type="primary"
              class="submit-btn"
              size="large"
              :loading="loading"
              @click="submit"
            >
              {{ mode === 'login' ? '登 录' : '注 册' }}
            </el-button>
          </el-form>
        </el-card>
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { User, Lock, Message, CircleCheck } from '@element-plus/icons-vue'
import { login, register } from '../api'
import { setSession } from '../utils/auth'

const route = useRoute()
const router = useRouter()
const formRef = ref(null)
const mode = ref('login')
const loading = ref(false)

const form = reactive({
  userName: '',
  password: '',
  confirm_pwd: '',
  contact: '',
})

const rules = {
  userName: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码至少 6 位', trigger: 'blur' },
  ],
  confirm_pwd: [
    {
      validator: (_rule, value, callback) => {
        if (mode.value !== 'register') return callback()
        if (!value) return callback(new Error('请再次输入密码'))
        if (value !== form.password) return callback(new Error('两次密码输入不一致'))
        callback()
      },
      trigger: 'blur',
    },
  ],
  contact: [
    {
      validator: (_rule, value, callback) => {
        if (mode.value !== 'register') return callback()
        const v = (value || '').trim()
        if (!v) return callback(new Error('邮箱和手机号至少填一项'))
        const isPhone = /^\d{11}$/.test(v)
        const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)
        if (!isPhone && !isEmail) return callback(new Error('请输入有效邮箱或 11 位手机号'))
        callback()
      },
      trigger: 'blur',
    },
  ],
}

function buildRegisterPayload() {
  const payload = {
    userName: form.userName.trim(),
    password: form.password,
    confirm_pwd: form.confirm_pwd,
  }
  const contact = form.contact.trim()
  if (/^\d{11}$/.test(contact)) {
    payload.phone = contact
  } else {
    payload.email = contact
  }
  return payload
}

async function submit() {
  if (!formRef.value) return
  try {
    await formRef.value.validate()
  } catch {
    return
  }

  loading.value = true
  try {
    if (mode.value === 'login') {
      const res = await login({
        userName: form.userName.trim(),
        password: form.password,
      })
      const { token, ...user } = res
      setSession(token, user)
      ElMessage.success(`欢迎回来，${user.userName || '用户'}`)
      router.replace(route.query.redirect || '/tasks')
    } else {
      await register(buildRegisterPayload())
      ElMessage.success('注册成功，请登录')
      mode.value = 'login'
      form.confirm_pwd = ''
      form.contact = ''
      form.password = ''
      formRef.value.clearValidate()
    }
  } catch {
    // 错误提示已在 axios 拦截器中统一处理
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.login-page {
  min-height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 32px 16px;
  background: linear-gradient(135deg, #eef2ff 0%, #f5f7fb 45%, #e0e7ff 100%);
}

.login-shell {
  width: 100%;
  max-width: 960px;
  display: grid;
  grid-template-columns: 1fr 1fr;
  min-height: 560px;
  background: #fff;
  border-radius: 18px;
  box-shadow: 0 24px 60px rgba(79, 70, 229, 0.14);
  overflow: hidden;
}

.brand-panel {
  padding: 56px 48px;
  color: #fff;
  background: linear-gradient(160deg, #4f46e5 0%, #6366f1 55%, #818cf8 100%);
}

.brand-mark {
  width: 52px;
  height: 52px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.2);
  font-size: 20px;
  font-weight: 700;
  letter-spacing: 1px;
  margin-bottom: 36px;
}

.brand-panel h1 {
  margin: 0 0 12px;
  font-size: 30px;
  font-weight: 700;
}

.brand-panel p {
  margin: 0 0 40px;
  opacity: 0.85;
  font-size: 14px;
}

.feature-list {
  list-style: none;
  padding: 0;
  margin: 0 0 14px;
}

.feature-list li {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;
  font-size: 15px;
}

.form-panel {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px;
}

.login-card {
  width: 100%;
  max-width: 380px;
  border: none;
}

.login-tabs :deep(.el-tabs__header) {
  margin-bottom: 18px;
}

.form-title {
  margin: 0 0 6px;
  font-size: 24px;
  font-weight: 600;
}

.form-subtitle {
  margin: 0 0 24px;
}

.submit-btn {
  width: 100%;
  margin-top: 8px;
}

@media (max-width: 760px) {
  .login-shell {
    grid-template-columns: 1fr;
  }
  .brand-panel {
    padding: 32px;
  }
  .brand-panel h1 {
    font-size: 24px;
  }
}
</style>
