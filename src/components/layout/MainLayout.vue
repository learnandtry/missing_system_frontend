<template>
  <div class="layout-container">
    <!-- 顶部导航栏 -->
    <header class="header">
      <div class="logo" @click="$router.push('/home')">
        <div class="logo-icon-wrapper">
          <el-icon class="logo-icon">
            <Search />
          </el-icon>
        </div>
        <div class="logo-text">
          <span class="primary-text">寻人网</span>
          <span class="secondary-text">让每一个家庭都能团聚</span>
        </div>
      </div>

      <!-- 右上角操作区 -->
      <div class="actions">
        <!-- 场景化搜索框 -->
        <el-input
          placeholder="输入姓名/地点/特征（如‘小明 北京 戴眼镜’）"
          class="header-search"
          v-model="searchQuery"
          clearable
          @keyup.enter="handleSearch"
          @clear="handleSearchClear"
        >
          <template #append>
            <el-button type="primary" @click="handleSearch">
              <el-icon><Search /></el-icon>
            </el-button>
          </template>
        </el-input>

        <!-- 寻人登记：带呼吸动画的红色按钮 -->
        <router-link to="/missing/publish" class="register-btn">
          <el-button type="danger" class="publish-btn"> 寻人登记 </el-button>
        </router-link>

        <!-- 用户信息区域 -->
        <div class="user-info">
          <template v-if="userStore.userId">
            <el-dropdown trigger="click" placement="bottom-end">
              <div class="user-avatar">
                <el-avatar
                  :src="userStore.userInfo.avatar || defaultAvatar"
                  :size="40"
                  class="avatar"
                />
                <div class="user-status-indicator"></div>
              </div>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item @click="handleGoProfile">
                    <el-icon><User /></el-icon>
                    <span>个人中心</span>
                  </el-dropdown-item>
                  <el-dropdown-item @click="handleGoMyPublish">
                    <el-icon><Document /></el-icon>
                    <span>我的发布</span>
                  </el-dropdown-item>
                  <el-dropdown-item @click="handleGoMyClue">
                    <el-icon><Message /></el-icon>
                    <span>我的线索</span>
                  </el-dropdown-item>
                  <el-dropdown-item divided @click="handleLogout">
                    <el-icon><SwitchButton /></el-icon>
                    <span>退出登录</span>
                  </el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </template>

          <template v-else>
            <el-button
              type="primary"
              plain
              size="small"
              class="login-btn"
              @click="userStore.showLogin()"
            >
              登录
            </el-button>
            <el-button
              type="default"
              size="small"
              @click="
                () => {
                  userStore.showLogin()
                  activeTab = 'register'
                }
              "
            >
              注册
            </el-button>
          </template>
        </div>
      </div>
    </header>

    <!-- 主内容区 -->
    <main class="main-content">
      <!-- 动态浮动背景 -->
      <div class="floating-elements">
        <div class="element circle"></div>
        <div class="element square"></div>
        <div class="element triangle"></div>
        <div class="element circle small"></div>
      </div>

      <!-- 导航菜单 -->
      <nav class="main-nav">
        <div
          v-for="(item, index) in navItems"
          :key="index"
          @click="handleNavClick(item)"
          class="nav-item"
          :class="{ active: $route.path === item.path }"
        >
          <el-icon class="nav-icon">
            <component :is="item.icon" />
          </el-icon>
          <span>{{ item.label }}</span>
        </div>
      </nav>

      <!-- 路由视图容器 -->
      <div class="router-container">
        <router-view v-slot="{ Component }">
          <transition name="fade-transform" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </div>
    </main>

    <!-- 页脚 -->
    <footer class="footer">
      <div class="footer-content">
        <div class="footer-columns">
          <div class="footer-column">
            <h3>关于我们</h3>
            <p>
              我们是公益寻人互助平台，免费为失踪者家属提供信息发布渠道，联动志愿者与社会力量，助力每一个家庭早日团聚。
            </p>
          </div>
          <div class="footer-column">
            <h3>快速链接</h3>
            <ul>
              <li @click="$router.push('/missing/list')">寻人信息查询</li>
              <li @click="$router.push('/success-cases')">成功案例</li>
              <li @click="$router.push('/volunteer-recruit')">志愿者招募</li>
              <li @click="$router.push('/MessageBoard')">留言板</li>
              <li @click="$router.push('/user/profile')">个人中心</li>
            </ul>
          </div>
          <div class="footer-column">
            <h3>联系方式</h3>
            <p>
              <el-icon><Phone /></el-icon> 24小时热线: <span class="highlight">138-8888-9999</span>
            </p>
            <p>
              <el-icon><Message /></el-icon> 邮箱: contact@findpeople.org
            </p>
            <p>
              <el-icon><Clock /></el-icon> 人工响应时间: 工作日 9:00-18:00
            </p>
          </div>
        </div>
        <div class="footer-bottom">
          <p>© 2025 失踪人员信息发布与管理系统 | 毕业设计作品</p>
          <p class="success-count">
            已成功帮助 <span class="highlight count-number">128</span> 个家庭团聚
          </p>
        </div>
      </div>
    </footer>

    <!-- 登录/注册弹窗 -->
    <el-dialog
      v-model="userStore.showLoginDialog"
      title="用户登录/注册"
      width="500px"
      :close-on-click-modal="false"
    >
      <el-tabs v-model="activeTab" type="card">
        <!-- 登录标签页 -->
        <el-tab-pane label="登录" name="login">
          <el-form ref="loginFormRef" :model="loginForm" :rules="loginRules" label-width="80px">
            <el-form-item label="用户名" prop="username">
              <el-input v-model="loginForm.username" placeholder="请输入用户名"></el-input>
            </el-form-item>
            <el-form-item label="密码" prop="password">
              <el-input
                type="password"
                v-model="loginForm.password"
                placeholder="请输入密码"
                :show-password="showLoginPassword"
              >
                <template #suffix>
                  <el-icon @click="showLoginPassword = !showLoginPassword">
                    <View v-if="showLoginPassword" />
                    <Hide v-else />
                  </el-icon>
                </template>
              </el-input>
            </el-form-item>
            <el-form-item label="角色" prop="role">
              <el-radio-group v-model="loginForm.role">
                <el-radio value="user">普通用户</el-radio>
                <el-radio value="volunteer">志愿者</el-radio>
                <el-radio value="admin">管理员</el-radio>
              </el-radio-group>
            </el-form-item>
          </el-form>
        </el-tab-pane>

        <!-- 注册标签页 -->
        <el-tab-pane label="注册" name="register">
          <el-form
            ref="registerFormRef"
            :model="registerForm"
            :rules="registerRules"
            label-width="100px"
          >
            <el-form-item label="用户名" prop="username">
              <el-input
                v-model="registerForm.username"
                placeholder="请输入用户名（3-20个字符）"
              ></el-input>
            </el-form-item>
            <el-form-item label="密码" prop="password">
              <el-input
                type="password"
                v-model="registerForm.password"
                placeholder="请输入密码（6-20个字符）"
                :show-password="showRegisterPassword"
              >
                <template #suffix>
                  <el-icon @click="showRegisterPassword = !showRegisterPassword">
                    <View v-if="showRegisterPassword" />
                    <Hide v-else />
                  </el-icon>
                </template>
              </el-input>
            </el-form-item>
            <el-form-item label="确认密码" prop="confirmPassword">
              <el-input
                type="password"
                v-model="registerForm.confirmPassword"
                placeholder="请再次输入密码"
                :show-password="showRegisterConfirmPassword"
              >
                <template #suffix>
                  <el-icon @click="showRegisterConfirmPassword = !showRegisterConfirmPassword">
                    <View v-if="showRegisterConfirmPassword" />
                    <Hide v-else />
                  </el-icon>
                </template>
              </el-input>
            </el-form-item>
            <el-form-item label="手机号" prop="phone">
              <el-input v-model="registerForm.phone" placeholder="请输入手机号"></el-input>
            </el-form-item>
          </el-form>
        </el-tab-pane>
      </el-tabs>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="userStore.hideLogin()">取消</el-button>
          <el-button
            type="primary"
            @click="activeTab === 'login' ? handleLogin() : handleRegister()"
          >
            {{ activeTab === 'login' ? '登录' : '注册' }}
          </el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted, watch, markRaw } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/stores/userStore'
import { ElMessage, ElTooltip } from 'element-plus'
import {
  Search,
  User,
  Document,
  Message,
  SwitchButton,
  Phone,
  House,
  DataAnalysis,
  Clock,
  View,
  Hide,
  Star,
} from '@element-plus/icons-vue'

// 状态管理
const userStore = useUserStore()
const router = useRouter()
const route = useRoute()

// 响应式变量
const searchQuery = ref('')
const defaultAvatar = 'https://cdn-icons-png.flaticon.com/512/3135/3135715.png'

// 登录弹窗相关
const loginForm = ref({
  username: '',
  password: '',
  role: 'user',
})
const loginFormRef = ref(null)
const showLoginPassword = ref(false)

// 注册弹窗相关
const registerForm = ref({
  username: '',
  password: '',
  confirmPassword: '',
  phone: '',
})
const registerFormRef = ref(null)
const showRegisterPassword = ref(false)
const showRegisterConfirmPassword = ref(false)

// 标签页切换
const activeTab = ref('login')

// 登录表单验证规则
const loginRules = ref({
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { min: 3, max: 20, message: '用户名长度在3-20个字符之间', trigger: 'blur' },
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, max: 20, message: '密码长度在6-20个字符之间', trigger: 'blur' },
  ],
})

// 搜索框清空处理
const handleSearchClear = () => {
  // 清空搜索框的值
  searchQuery.value = ''
  // 导航到缺失人员列表页面，不携带搜索参数
  router.push({
    path: '/missing/list',
    query: {},
  })
}

// 注册表单验证规则
const registerRules = ref({
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { min: 3, max: 20, message: '用户名长度在3-20个字符之间', trigger: 'blur' },
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, max: 20, message: '密码长度在6-20个字符之间', trigger: 'blur' },
  ],
  confirmPassword: [
    { required: true, message: '请确认密码', trigger: 'blur' },
    {
      validator: (rule, value, callback) => {
        if (value !== registerForm.value.password) {
          callback(new Error('两次输入的密码不一致'))
        } else {
          callback()
        }
      },
      trigger: 'blur',
    },
  ],
  phone: [
    { required: true, message: '请输入手机号', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号', trigger: 'blur' },
  ],
})

// 导航菜单配置
const navItems = ref([
  { path: '/home', label: '首页', icon: markRaw(House) },
  { path: '/missing/list', label: '寻人信息查询', icon: markRaw(Search) },
  { path: '/success-cases', label: '成功案例', icon: markRaw(Star) },
  { path: '/volunteer-recruit', label: '志愿者招募', icon: markRaw(Document) },
  { path: '/MessageBoard', label: '留言板', icon: markRaw(Message) },
  { path: '/user/profile', label: '个人中心', icon: markRaw(User) },
])

// 初始化逻辑
onMounted(() => {
  if (userStore.userId && !userStore.userInfo.id) {
    userStore.getUserInfo().catch(() => {
      ElMessage.error('用户信息加载失败，请重新登录')
      userStore.logout()
      router.push('/home')
    })
  }
})

// 监听路由变化，处理从/login重定向过来的情况
watch(
  () => route.path,
  (newPath, oldPath) => {
    // 当从/login重定向到/home时，显示登录弹窗
    if (newPath === '/home' && oldPath === '/login') {
      userStore.showLogin()
    }
  },
)

// 搜索功能
const handleSearch = () => {
  if (!searchQuery.value.trim()) {
    // 当搜索框内容为空时，导航到缺失人员列表页面，不携带搜索参数
    router.push({
      path: '/missing/list',
      query: {},
    })
    return
  }
  router.push({
    path: '/missing/list',
    query: { keyword: searchQuery.value.trim() },
  })
}

// 导航菜单点击处理
const handleNavClick = (item) => {
  // 判断是否为需要登录的页面
  const requiresAuth = item.path.startsWith('/user/')
  if (requiresAuth && !userStore.userId) {
    userStore.showLogin()
  } else {
    router.push(item.path)
  }
}

// 导航方法
const handleGoProfile = () => {
  if (!userStore.userId) {
    userStore.showLogin()
  } else {
    router.push('/user/profile')
  }
}
const handleGoMyPublish = () => {
  if (!userStore.userId) {
    userStore.showLogin()
  } else {
    router.push('/user/profile?activeTab=myPublish')
  }
}
const handleGoMyClue = () => {
  if (!userStore.userId) {
    userStore.showLogin()
  } else {
    router.push('/user/profile?activeTab=myClue')
  }
}

// 登录处理
const handleLogin = async () => {
  try {
    await loginFormRef.value.validate()
    const res = await userStore.login(loginForm.value)
    if (res.code === 200) {
      userStore.hideLogin()
      // 直接使用后端返回的role字段进行重定向
      const userRole = res.data.role || loginForm.value.role
      if (userRole === 'admin') {
        // 管理员跳转到管理员仪表盘
        router.push('/admin/dashboard')
      } else {
        // 普通用户如果当前在需要登录的页面，刷新页面
        if (
          ![
            'Home',
            'MissingList',
            'MissingDetail',
            'PublishMissing',
            'ProvideClue',
            'ProvideClueWithId', // 添加 ProvideClueWithId 到白名单
            'VolunteerRecruit',
            'SuccessCases',
            'MessageBoard',
          ].includes(route.name)
        ) {
          router.go(0)
        }
      }
    }
  } catch (error) {
    console.error('登录失败', error)
  }
}

// 注册处理
const handleRegister = async () => {
  try {
    await registerFormRef.value.validate()
    const res = await userStore.register(registerForm.value)
    if (res.code === 200) {
      ElMessage.success('注册成功，请登录')
      userStore.hideRegister()
      // 自动打开登录弹窗
      userStore.showLogin()
      // 清空注册表单
      registerFormRef.value.resetFields()
    }
  } catch (error) {
    console.error('注册失败', error)
  }
}

// 退出登录
const handleLogout = () => {
  userStore.logout()
  // 刷新页面
  router.go(0)
}
</script>

<style scoped>
/* 新增：呼吸动画关键帧定义 */
@keyframes btnBreath {
  0% {
    box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.4);
    transform: scale(1);
  }
  50% {
    box-shadow: 0 0 0 6px rgba(239, 68, 68, 0.1);
    transform: scale(1.02);
  }
  100% {
    box-shadow: 0 0 0 0 rgba(239, 68, 68, 0);
    transform: scale(1);
  }
}

/* 全局布局样式 */
.layout-container {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background-color: var(--bg-color);
  color: var(--text-color);
  transition:
    background-color 0.3s,
    color 0.3s;
  /* 全局变量 */
  --spacing-xs: 8px;
  --spacing-sm: 12px;
  --spacing-md: 16px;
  --spacing-lg: 24px;
  --spacing-xl: 32px;
  --bg-color: #f9fbfd;
  --bg-light: #ffffff;
  --bg-hover: #f1f5f9;
  --text-color: #1a2849;
  --text-secondary: #64748b;
  --primary-color: #4361ee;
  --primary-light: #5775f2;
  --primary-dark: #3f37c9;
  --accent-color: #4cc9f0;
  --success-color: #4ade80;
  --warning-color: #f59e0b;
  --danger-color: #ef4444;
  --danger-light: #fca5a5;
  --danger-dark: #dc2626;
  --border-color: #e5e7eb;
  --border-hover: #d1d5db;
  --card-shadow: 0 8px 30px rgba(0, 0, 0, 0.05);
  --card-shadow-hover: 0 12px 35px rgba(0, 0, 0, 0.08);
  --transition-default: all 0.3s ease;
  --radius-sm: 8px;
  --radius-md: 12px;
  --radius-lg: 20px;
}

/* 顶部导航栏样式 */
.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 1%;
  height: 80px;
  background-color: var(--bg-light);
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.03);
  position: sticky;
  top: 0;
  z-index: 1000;
  backdrop-filter: blur(10px);
  transition: var(--transition-default);
  border-bottom: 1px solid var(--border-color);
}

.logo {
  display: flex;
  align-items: center;
  gap: 12px;
  cursor: pointer;
  transition: transform 0.2s ease;
}

.logo:hover {
  transform: scale(1.02);
}

.logo-icon-wrapper {
  width: 50px;
  height: 50px;
  border-radius: var(--radius-sm);
  background: linear-gradient(135deg, var(--primary-color), var(--primary-dark));
  box-shadow: 0 4px 8px rgba(67, 97, 238, 0.2);
  display: flex;
  align-items: center;
  justify-content: center;
  transition: box-shadow 0.3s ease;
}

.logo-icon-wrapper:hover {
  box-shadow: 0 6px 12px rgba(67, 97, 238, 0.3);
}

.logo-icon {
  font-size: 26px;
  color: white;
}

.logo-text {
  display: flex;
  flex-direction: column;
  line-height: 1.2;
}

.primary-text {
  font-size: 20px;
  font-weight: 700;
  color: var(--text-color);
}

.secondary-text {
  font-size: 12px;
  color: var(--primary-color);
  font-weight: 500;
  letter-spacing: 0.5px;
}

/* 右上角操作区样式 */
.actions {
  display: flex;
  align-items: center;
  gap: 18px;
}

.header-search {
  --el-input-bg-color: rgba(67, 97, 238, 0.08);
  --el-input-border-color: transparent;
  --el-input-hover-border-color: transparent;
  --el-input-focus-border-color: transparent;
  --el-input-text-color: var(--text-color);
  --el-input-placeholder-color: var(--text-secondary);
  width: 350px;
  transition: width 0.3s ease;
}

.header-search:focus-within {
  width: 400px;
}

.header-search .el-input__wrapper {
  border-radius: var(--radius-lg);
  padding-right: 0;
  transition: background-color 0.3s ease;
}

.header-search .el-input__wrapper:hover {
  background-color: rgba(67, 97, 238, 0.12);
}

.header-search .el-button {
  border-top-right-radius: var(--radius-lg);
  border-bottom-right-radius: var(--radius-lg);
  padding: 0 18px;
  background-color: var(--primary-color);
  border-color: var(--primary-color);
  transition: var(--transition-default);
}

.header-search .el-button:hover {
  background-color: var(--primary-light);
  border-color: var(--primary-light);
}

.header-search .el-button:active {
  background-color: var(--primary-dark);
  border-color: var(--primary-dark);
}

/* 寻人登记按钮样式：带呼吸动画的红色按钮 */
.publish-btn {
  background-color: var(--danger-color);
  border-color: var(--danger-color);
  border-radius: var(--radius-lg);
  transition: all 0.3s ease;
  /* 应用呼吸动画 */
  animation: btnBreath 2s infinite;
  position: relative;
  overflow: hidden;
}

/* 悬停效果 */
.publish-btn:hover {
  background-color: var(--danger-light);
  border-color: var(--danger-light);
  transform: translateY(-2px);
  animation: none; /* 悬停时暂停动画，突出交互感 */
}

.publish-btn:active {
  background-color: var(--danger-dark);
  border-color: var(--danger-dark);
  transform: translateY(0);
}

/* 用户头像样式 */
.user-avatar {
  position: relative;
  cursor: pointer;
  transition: transform 0.3s ease;
}

.user-avatar:hover {
  transform: scale(1.05);
}

.avatar {
  border: 2px solid transparent;
  transition: border-color 0.3s ease;
}

.user-avatar:hover .avatar {
  border-color: var(--primary-color);
}

.user-status-indicator {
  position: absolute;
  bottom: 0;
  right: 0;
  width: 12px;
  height: 12px;
  background-color: var(--success-color);
  border-radius: 50%;
  border: 2px solid var(--bg-light);
  box-shadow: 0 0 0 2px rgba(74, 222, 128, 0.3);
}

.login-btn {
  background: transparent;
  border: 1px solid var(--primary-color);
  color: var(--primary-color);
  border-radius: var(--radius-sm);
  transition: var(--transition-default);
}

.login-btn:hover {
  background-color: rgba(67, 97, 238, 0.08);
  border-color: var(--primary-light);
  color: var(--primary-light);
}

/* 主内容区样式 */
.main-content {
  flex: 1;
  position: relative;
  padding: 0 5%;
  margin-top: 0;
}

/* 导航菜单样式 */
.main-nav {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 20px;
  margin: 0 -5% 0 !important;
  width: calc(100% + 10%);
  max-width: none !important;
  flex-wrap: wrap;
  padding: var(--spacing-md) 0;
  background-color: var(--bg-light);
  border-radius: var(--radius-md);
  box-shadow: 0 1px 6px rgba(0, 0, 0, 0.03);
  transition: box-shadow 0.3s ease;
}

.main-nav:hover {
  box-shadow: var(--card-shadow-hover);
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 18px;
  text-decoration: none;
  font-size: 15px;
  font-weight: 500;
  color: var(--text-secondary);
  border-radius: var(--radius-sm);
  transition: var(--transition-default);
  position: relative;
}

.nav-item:hover {
  color: var(--primary-color);
  background-color: var(--bg-hover);
  transform: translateY(-2px);
}

.nav-item.active {
  color: var(--primary-color);
  background-color: rgba(67, 97, 238, 0.08);
  font-weight: 600;
}

.nav-item.active::before {
  content: '';
  position: absolute;
  left: 0;
  top: 50%;
  transform: translateY(-50%);
  width: 3px;
  height: 18px;
  background-color: var(--primary-color);
  border-radius: 3px;
}

.nav-icon {
  font-size: 18px;
}

/* 浮动背景样式 */
.floating-elements {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
  z-index: 0;
}

.element {
  position: absolute;
  border-radius: 50%;
  opacity: 0.03;
  transition: transform 12s linear;
}

.circle {
  width: 320px;
  height: 320px;
  background: linear-gradient(120deg, var(--primary-color), var(--accent-color));
  top: 8%;
  left: -120px;
  animation: float 35s infinite ease-in-out;
}

.square {
  width: 220px;
  height: 220px;
  border-radius: 25% !important;
  background: linear-gradient(45deg, #f72585, #b5179e);
  top: 65%;
  right: 40px;
  animation: float 30s infinite ease-in-out reverse;
  animation-delay: 5s;
}

.triangle {
  width: 0;
  height: 0;
  border-left: 110px solid transparent;
  border-right: 110px solid transparent;
  border-bottom: 190px solid var(--warning-color);
  top: 28%;
  right: 18%;
  opacity: 0.05;
  animation: rotate 45s infinite linear;
  background: none !important;
}

.small {
  width: 110px;
  height: 110px;
  background: linear-gradient(45deg, #4cc9f0, #4895ef);
  bottom: 8%;
  left: 12%;
  animation: float 45s infinite ease-in-out;
  animation-delay: 10s;
}

@keyframes float {
  0%,
  100% {
    transform: translate(0, 0) rotate(0deg);
  }
  25% {
    transform: translate(25px, 25px) rotate(5deg);
  }
  50% {
    transform: translate(0, 45px) rotate(0deg);
  }
  75% {
    transform: translate(-25px, 25px) rotate(-5deg);
  }
}

@keyframes rotate {
  from {
    transform: rotate(0deg) scale(1);
  }
  50% {
    transform: rotate(180deg) scale(1.05);
  }
  to {
    transform: rotate(360deg) scale(1);
  }
}

/* 路由容器样式 */
.router-container {
  position: relative;
  z-index: 10;
  min-height: 70vh;
  background-color: var(--bg-light);
  border-radius: var(--radius-md);
  padding: var(--spacing-lg);
  box-shadow: var(--card-shadow);
  transition: box-shadow 0.3s ease;
}

.router-container:hover {
  box-shadow: var(--card-shadow-hover);
}

/* 路由过渡动画 */
.fade-transform-enter-active,
.fade-transform-leave-active {
  transition: all 0.4s cubic-bezier(0.25, 0.8, 0.25, 1);
}

.fade-transform-enter-from,
.fade-transform-leave-to {
  opacity: 0;
  transform: translateY(15px);
}

/* 页脚样式 */
.footer {
  background-color: var(--bg-light);
  padding: 60px 5% 20px;
  margin-top: 80px;
  border-top: 1px solid var(--border-color);
}

.footer-content {
  max-width: 1200px;
  margin: 0 auto;
}

.footer-columns {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 40px;
  padding-bottom: 40px;
}

.footer-column h3 {
  font-size: 18px;
  font-weight: 600;
  margin-bottom: 20px;
  color: var(--text-color);
  position: relative;
  padding-bottom: 8px;
}

.footer-column h3::after {
  content: '';
  position: absolute;
  left: 0;
  bottom: 0;
  width: 30px;
  height: 2px;
  background-color: var(--primary-color);
  border-radius: 2px;
}

.footer-column p {
  color: var(--text-secondary);
  margin-bottom: 15px;
  line-height: 1.7;
  font-size: 14px;
}

.footer-column p .highlight {
  font-size: 16px;
  color: var(--primary-color);
}

.social-links {
  display: flex;
  gap: 15px;
  margin-top: 20px;
}

.social-links .el-icon {
  font-size: 22px;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
  background-color: rgba(67, 97, 238, 0.1);
  padding: 8px;
  border-radius: var(--radius-sm);
  color: var(--text-secondary);
}

.social-links .el-icon:hover {
  background-color: var(--primary-color);
  color: white;
  transform: translateY(-3px) scale(1.1);
  box-shadow: 0 4px 8px rgba(67, 97, 238, 0.2);
}

.footer-column ul {
  list-style: none;
  padding: 0;
}

.footer-column ul li {
  padding: 8px 0;
  cursor: pointer;
  transition: var(--transition-default);
  font-size: 14px;
  color: var(--text-secondary);
  position: relative;
  padding-left: 12px;
}

.footer-column ul li::before {
  content: '';
  position: absolute;
  left: 0;
  top: 50%;
  transform: translateY(-50%);
  width: 4px;
  height: 4px;
  background-color: var(--primary-color);
  border-radius: 50%;
}

.footer-column ul li:hover {
  color: var(--primary-color);
  padding-left: 16px;
}

.footer-column p .el-icon {
  margin-right: 10px;
  position: relative;
  top: 2px;
  color: var(--primary-color);
}

.footer-bottom {
  text-align: center;
  padding: 25px 0;
  border-top: 1px solid var(--border-color);
  font-size: 14px;
  color: var(--text-secondary);
  line-height: 1.8;
}

.highlight {
  font-weight: 700;
  color: var(--primary-color);
  font-size: 16px;
  margin: 0 4px;
}

.success-count .count-number {
  font-size: 18px;
  color: var(--success-color);
  font-weight: 800;
}

/* 响应式设计 */
@media (max-width: 1100px) {
  .main-nav {
    gap: 12px;
    padding: var(--spacing-md) var(--spacing-md);
  }

  .nav-item {
    padding: 8px 14px;
    font-size: 14px;
  }

  .header-search {
    width: 280px;
  }

  .header-search:focus-within {
    width: 320px;
  }

  .publish-btn {
    font-size: 14px;
  }
}

@media (max-width: 768px) {
  .header {
    padding: 0 var(--spacing-md);
    height: 70px;
  }

  .main-content {
    margin-top: var(--spacing-md);
  }

  .main-nav {
    margin-bottom: var(--spacing-md);
    padding: var(--spacing-xs) var(--spacing-sm);
    gap: 8px;
    margin: 0 -20px var(--spacing-md) !important;
    width: calc(100% + 40px);
    overflow-x: auto;
    justify-content: flex-start;
    -ms-overflow-style: none;
    scrollbar-width: none;
  }

  .main-nav::-webkit-scrollbar {
    display: none;
  }

  .nav-item {
    flex-direction: row;
    gap: 6px;
    padding: 8px 12px;
    white-space: nowrap;
  }

  .header-search {
    width: 160px;
  }

  .header-search:focus-within {
    width: 180px;
  }

  .publish-btn {
    padding: 0 12px;
    font-size: 13px;
  }

  .logo-icon-wrapper {
    width: 40px;
    height: 40px;
  }

  .logo-icon {
    font-size: 20px;
  }

  .primary-text {
    font-size: 16px;
  }

  .secondary-text {
    display: none;
  }

  .actions {
    gap: 10px;
  }

  .router-container {
    padding: var(--spacing-md);
  }

  .footer {
    padding: 40px var(--spacing-md) 20px;
  }

  .footer-columns {
    gap: 30px;
  }
}

@media (max-width: 375px) {
  .header-search {
    display: none;
  }

  .publish-btn {
    padding: 0 10px;
    font-size: 12px;
  }

  .user-avatar .avatar {
    width: 36px !important;
    height: 36px !important;
  }

  .user-status-indicator {
    width: 10px;
    height: 10px;
  }
}
</style>
