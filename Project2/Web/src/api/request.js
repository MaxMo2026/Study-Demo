import axios from 'axios'

// Axios 实例骨架：统一 baseURL。
// 后续在此补充：JWT 请求拦截器（从 localStorage 读 token 并携带）、
// 401 响应处理（清 token + 跳登录）、统一错误提示。
const request = axios.create({
  baseURL: '/api',
  timeout: 10000,
})

export default request
