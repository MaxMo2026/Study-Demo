import axios from 'axios'
import { ElMessage } from 'element-plus'
import { clearSession, getToken } from '../utils/auth'

/**
 * Axios 统一封装：
 * - baseURL 使用相对路径 /api，由 vite.config.js 代理到 FastAPI(8000)
 * - 请求拦截器自动附带 JWT: Authorization: Bearer <token>
 * - 响应拦截器拆出 data、统一错误提示、401 时清理会话并跳转登录页
 */
const request = axios.create({
  baseURL: '/api',
  timeout: 15000,
})

request.interceptors.request.use(
  (config) => {
    const token = getToken()
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error),
)

// 把 FastAPI 的 detail（可能是字符串或校验错误数组）转成可读文案
function normalizeDetail(detail, fallback) {
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail)) {
    return detail.map((item) => item.msg || JSON.stringify(item)).join('；')
  }
  return fallback
}

request.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const status = error.response?.status
    const detail = error.response?.data?.detail
    let message = normalizeDetail(detail, error.message || '请求失败')

    if (status === 401) {
      message = '登录已过期，请重新登录'
      clearSession()
      // 登录页自身的 401 只提示，不重复跳转
      if (window.location.pathname !== '/login') {
        const redirect = encodeURIComponent(window.location.pathname + window.location.search)
        window.location.href = `/login?redirect=${redirect}`
      }
    } else if (status === 403) {
      message = '没有权限执行该操作'
    } else if (status === 404) {
      // 后端会给出「任务不存在」「项目不存在」等具体信息，优先展示
      message = detail ? normalizeDetail(detail, message) : '请求的资源不存在'
    } else if (status >= 500) {
      message = '服务器开小差了，请稍后再试'
    }

    ElMessage.error(message)
    return Promise.reject(error)
  },
)

export default request
