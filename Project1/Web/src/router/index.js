import { createRouter, createWebHistory } from 'vue-router'
import { getToken } from '../utils/auth'

const routes = [
  {
    path: '/login',
    name: 'login',
    component: () => import('../views/LoginView.vue'),
    meta: { public: true, title: '登录' },
  },
  {
    path: '/',
    component: () => import('../layouts/MainLayout.vue'),
    redirect: '/tasks',
    children: [
      {
        path: 'tasks',
        name: 'tasks',
        component: () => import('../views/TaskBoardView.vue'),
        meta: { title: '任务看板' },
      },
    ],
  },
  { path: '/:pathMatch(.*)*', redirect: '/tasks' },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

// 未登录访问受保护页面时跳转登录页，并带上原始目标地址。
router.beforeEach((to) => {
  if (!to.meta.public && !getToken()) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }
  if (to.name === 'login' && getToken()) {
    return { name: 'tasks' }
  }
  return true
})

router.afterEach((to) => {
  document.title = to.meta.title ? `${to.meta.title} · Study-Demo` : 'Study-Demo'
})

export default router
