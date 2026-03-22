import { createRouter, createWebHistory } from 'vue-router'

// 路由配置（保持不变）
const routes = [
  {
    path: '/',
    name: 'MainLayout',
    component: () => import('@/components/layout/MainLayout.vue'),
    redirect: '/home',
    children: [
      {
        path: '/home',
        name: 'Home',
        component: () => import('@/views/home/Home.vue'),
        meta: { title: 'Home' },
      },
      {
        path: '/missing/list',
        name: 'MissingList',
        component: () => import('@/views/missing/MissingList.vue'),
      },
      {
        path: '/missing/detail/:id',
        name: 'MissingDetail',
        component: () => import('@/views/missing/MissingDetail.vue'),
      },
      {
        path: '/missing/publish',
        name: 'PublishMissing',
        component: () => import('@/views/missing/PublishMissing.vue'),
      },
      {
        path: '/clue/provide',
        name: 'ProvideClue',
        component: () => import('@/views/missing/ProvideClue.vue'),
      },
      {
        path: '/clue/provide/:id',
        name: 'ProvideClueWithId',
        component: () => import('@/views/missing/ProvideClue.vue'),
      },
      {
        path: '/user/profile',
        name: 'UserProfile',
        component: () => import('@/views/user/UserProfile.vue'),
      },
      {
        path: '/user/my-publish',
        name: 'MyPublish',
        component: () => import('@/views/user/MyPublish.vue'),
      },
      { path: '/user/my-clue', name: 'MyClue', component: () => import('@/views/user/MyClue.vue') },
      {
        path: '/clue/detail/:id',
        name: 'ClueDetail',
        component: () => import('@/views/missing/ClueDetail.vue'),
      },
      {
        path: '/volunteer-recruit',
        name: 'VolunteerRecruit',
        component: () => import('@/views/volunteer/VolunteerRecruit.vue'),
      },
      {
        path: '/success-cases',
        name: 'SuccessCases',
        component: () => import('@/views/success/SuccessCases.vue'),
        meta: { title: '成功案例' },
      },
      {
        path: '/success-cases/detail/:id',
        name: 'SuccessCaseDetail',
        component: () => import('@/views/success/SuccessCaseDetail.vue'),
        meta: { title: '成功案例详情' },
      },
      {
        path: '/MessageBoard',
        name: 'MessageBoard',
        component: () => import('@/views/board/MessageBoard.vue'),
      },
    ],
  },
  { path: '/login', redirect: '/home' },
  {
    path: '/admin',
    name: 'AdminLayout',
    component: () => import('@/components/layout/AdminLayout.vue'),
    redirect: '/admin/dashboard',
    children: [
      {
        path: 'dashboard',
        name: 'AdminDashboard',
        component: () => import('@/views/admin/AdminDashboard.vue'),
      },
      {
        path: 'user-manage',
        name: 'UserManage',
        component: () => import('@/views/admin/UserManage.vue'),
      },
      {
        path: 'missing-audit',
        name: 'MissingAudit',
        component: () => import('@/views/admin/MissingAudit.vue'),
      },
      {
        path: 'missing-manage',
        name: 'MissingManage',
        component: () => import('@/views/admin/MissingManage.vue'),
      },
      {
        path: 'clue-manage',
        name: 'ClueManage',
        component: () => import('@/views/admin/ClueManage.vue'),
      },
      {
        path: 'success-case-manage',
        name: 'SuccessCaseManage',
        component: () => import('@/views/admin/SuccessCaseManage.vue'),
      },
      {
        path: 'message-board-manage',
        name: 'MessageBoardManage',
        component: () => import('@/views/admin/MessageBoardManage.vue'),
      },
    ],
  },
]

// 创建路由实例（保持不变）
const router = createRouter({
  history: createWebHistory(),
  routes,
})

// 路由守卫修改：定义无需登录即可访问的公开页面
router.beforeEach((to, from, next) => {
  const userId = localStorage.getItem('userId')
  const role = localStorage.getItem('role')

  // 公开页面白名单（无需登录即可访问）
  const publicPages = [
    'Home', // 主页
    'MissingList', // 失踪人员列表
    'MissingDetail', // 失踪人员详情
    'PublishMissing', // 发布失踪人员信息
    'ProvideClue', // 提供线索
    'ProvideClueWithId', // 提供线索（带ID）
    'ClueDetail', // 线索详情
    'VolunteerRecruit', //志愿者招募
    'SuccessCases', // 成功案例路
    'MessageBoard', //留言板
  ]

  // 1. 未登录用户：仅允许访问公开页面，其他页面跳转首页
  if (!userId) {
    if (publicPages.includes(to.name)) {
      // 允许访问公开页面
      next()
    } else {
      // 非公开页面，跳转首页
      next('/home')
    }
    return
  }

  // 2. 已登录用户：普通用户和志愿者禁止访问管理员页面
  if (userId && (role === 'user' || role === 'volunteer') && to.path.startsWith('/admin')) {
    next('/home') // 普通用户或志愿者访问管理员页面，跳转主页
    return
  }

  // 其他情况正常访问
  next()
})

export default router
