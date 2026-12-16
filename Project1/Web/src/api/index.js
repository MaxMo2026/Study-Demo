import request from './request'

/**
 * 项目一接口清单（见《项目与课程详细设计》W1–2），后端均已实现。
 *
 *   POST   /api/auth/register          注册
 *   POST   /api/auth/login             登录，返回 JWT
 *   GET    /api/project/               项目列表（当前用户）
 *   POST   /api/project/               新建项目
 *   GET    /api/project/{id}/tasks     任务列表，支持 ?status=&priority=
 *   POST   /api/project/{id}/tasks     新建任务
 *   PATCH  /api/tasks/{id}             更新任务（局部更新）
 *   DELETE /api/tasks/{id}             删除任务
 *
 * 后端目前使用单数 /project，路径集中在这里，改为 /projects 时只需改这一处。
 */
const PROJECT_ROOT = '/project'

/**
 * 后端 tasks.status 列是 MySQL ENUM('TODO','DOING','DONE')，
 * 返回的是大写；前端统一用小写 todo/doing/done，这里做一次归一化。
 */
function normalizeTask(task) {
  if (!task) return task
  return {
    ...task,
    status: task.status ? String(task.status).toLowerCase() : task.status,
  }
}

/* ---------------- 认证 ---------------- */

export function register(data) {
  return request.post('/auth/register', data)
}

export function login(data) {
  return request.post('/auth/login', data)
}

/* ---------------- 项目 ---------------- */

export function getProjects() {
  return request.get(`${PROJECT_ROOT}/`)
}

export function createProject(data) {
  return request.post(`${PROJECT_ROOT}/`, data)
}

/* ---------------- 任务 ---------------- */

export async function getTasks(projectId, params = {}) {
  const res = await request.get(`${PROJECT_ROOT}/${projectId}/tasks`, { params })
  return (res || []).map(normalizeTask)
}

export async function createTask(projectId, data) {
  const res = await request.post(`${PROJECT_ROOT}/${projectId}/tasks`, data)
  return normalizeTask(res)
}

export async function updateTask(taskId, data) {
  const res = await request.patch(`/tasks/${taskId}`, data)
  return normalizeTask(res)
}

export function deleteTask(taskId) {
  return request.delete(`/tasks/${taskId}`)
}
