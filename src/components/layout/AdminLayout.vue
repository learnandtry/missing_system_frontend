<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/userStore'
import { ElMessage } from 'element-plus'
import {
  SwitchButton,
  Menu,
  Flag,
  HomeFilled,
  Document,
  Message,
  User,
  Setting,
  Star,
} from '@element-plus/icons-vue'

// 路由实例
const router = useRouter()
const userStore = useUserStore()

// 侧边栏折叠状态
const isCollapse = ref(false)

// 导航菜单（仅保留图标名称字符串）
const menuItems = [
  {
    path: '/admin/dashboard',
    name: 'Dashboard',
    label: '控制台',
    icon: 'HomeFilled', // 直接使用图标名称
  },
  {
    path: '/admin/missing-audit',
    name: 'MissingAudit',
    label: '失踪信息审核',
    icon: 'Document',
  },
  {
    path: '/admin/missing-manage',
    name: 'MissingManage',
    label: '失踪信息管理',
    icon: 'Document',
  },
  {
    path: '/admin/clue-manage',
    name: 'ClueManage',
    label: '线索管理',
    icon: 'Message',
  },
  {
    path: '/admin/user-manage',
    name: 'UserManage',
    label: '用户管理',
    icon: 'User',
  },
  {
    path: '/admin/success-case-manage',
    name: 'SuccessCaseManage',
    label: '成功案例管理',
    icon: 'Star',
  },
  {
    path: '/admin/message-board-manage',
    name: 'MessageBoardManage',
    label: '留言板管理',
    icon: 'Message',
  },
]

// 页面加载时检查权限（不变）
onMounted(() => {
  if (!userStore.userId) {
    ElMessage.warning('请先登录')
    userStore.showLogin()
    router.push('/home')
    return
  }
  if (userStore.role !== 'admin' && userStore.userInfo.role !== 'admin') {
    ElMessage.error('没有管理员权限，禁止访问')
    router.push('/home')
  }
})

// 退出登录和导航方法（不变）
const handleLogout = () => {
  userStore.logout()
  userStore.showLogin()
  router.push('/home')
}
const navigateTo = (path) => {
  router.push(path)
}
</script>

<template>
  <div class="admin-layout-container">
    <div class="admin-sidebar" :class="{ collapsed: isCollapse }">
      <div class="sidebar-header">
        <el-icon class="logo-icon"><Flag /></el-icon>
        <span class="logo-text" v-if="!isCollapse">管理员后台</span>
      </div>

      <el-menu
        :collapse="isCollapse"
        background-color="#0f172a"
        text-color="#94a3b8"
        active-text-color="#ffffff"
        :default-active="$route.path"
        class="admin-menu"
        @select="navigateTo"
      >
        <el-menu-item v-for="item in menuItems" :key="item.path" :index="item.path">
          <template #icon>
            <!-- 动态渲染图标 -->
            <el-icon class="menu-icon">
              <component :is="item.icon"></component>
            </el-icon>
          </template>
          <span class="menu-text">{{ item.label }}</span>
        </el-menu-item>
      </el-menu>

      <el-button class="logout-btn" @click="handleLogout">
        <el-icon><SwitchButton /></el-icon>
        <!-- 直接使用全局图标 -->
        <span v-if="!isCollapse">退出登录</span>
      </el-button>
    </div>

    <div class="admin-main">
      <div class="admin-header">
        <el-button class="menu-toggle" @click="isCollapse = !isCollapse">
          <el-icon><Menu /></el-icon>
          <!-- 直接使用全局图标 -->
        </el-button>

        <div class="admin-user-info">
          <el-avatar
            :src="userStore.userInfo.avatar || 'https://picsum.photos/id/64/200'"
            class="avatar"
          ></el-avatar>
          <span class="username">{{ userStore.userInfo.username }}</span>
        </div>
      </div>

      <div class="admin-content">
        <router-view></router-view>
      </div>
    </div>
  </div>
</template>

<!-- style 部分不变 -->

<style scoped>
.admin-layout-container {
  display: flex;
  height: 100vh;
  overflow: hidden;
}

.admin-sidebar {
  width: 220px;
  background-color: #0f172a;
  color: #fff;
  display: flex;
  flex-direction: column;
  transition: width 0.3s;
}

.admin-sidebar.collapsed {
  width: 60px;
}

.sidebar-header {
  height: 60px;
  display: flex;
  align-items: center;
  padding: 0 15px;
  border-bottom: 1px solid #1e293b;
}

.logo-icon {
  font-size: 24px;
  color: #409eff;
}

.logo-text {
  margin-left: 10px;
  font-size: 16px;
  font-weight: bold;
}

.admin-menu {
  flex: 1;
  border-right: none;
}

.menu-icon {
  font-size: 18px;
}

.menu-text {
  font-size: 14px;
}

.logout-btn {
  margin: 15px;
  width: calc(100% - 30px);
  background-color: #3b82f6;
  color: white;
  border: none;
}

.logout-btn:hover {
  background-color: #2563eb;
}

.admin-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  background-color: #f1f5f9;
  overflow: hidden;
}

.admin-header {
  height: 60px;
  background-color: #fff;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.menu-toggle {
  background: none;
  border: none;
  color: #666;
}

.admin-user-info {
  display: flex;
  align-items: center;
  gap: 10px;
}

.avatar {
  width: 36px;
  height: 36px;
}

.username {
  font-size: 14px;
  color: #333;
}

.admin-content {
  flex: 1;
  padding: 20px;
  overflow-y: auto;
}
</style>
