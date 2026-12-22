import axios from 'axios'

import { useAppStore } from '../store'

// Axios 实例：统一 baseURL、JWT 携带与 401 处理。
const request = axios.create({
  baseURL: '/api',
  timeout: 10000,
})

// 请求拦截器：从全局 store（zustand persist 到 localStorage）读 token 统一携带
request.interceptors.request.use((config) => {
  const token = useAppStore.getState().token
  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`)
  }
  return config
})

// 响应拦截器：401 说明登录态失效（token 过期/被清），清除凭证并送回登录页。
// 硬跳转无法携带 router state，来源页先存 sessionStorage，登录页会读取。
request.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status
    const onLoginPage = window.location.pathname.startsWith('/login')
    if (status === 401 && !onLoginPage) {
      sessionStorage.setItem('auth_redirect', window.location.pathname)
      useAppStore.getState().clearAuth()
      window.location.replace('/login')
    }
    return Promise.reject(error)
  },
)

export default request
