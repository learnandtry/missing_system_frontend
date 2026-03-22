import { defineStore } from 'pinia'
// 1. 首先确保导入了 register 接口（关键）
import { getUserInfo, login, logout, register } from '@/api/user'
import { ElMessage } from 'element-plus'

export const useUserStore = defineStore('user', {
  state: () => ({
    userId: parseInt(localStorage.getItem('userId') || '') || '',
    role: localStorage.getItem('role') || '',
    userInfo: JSON.parse(localStorage.getItem('userInfo') || '{}'),
    // 控制登录和注册弹窗显示
    showLoginDialog: false,
  }),
  actions: {
    // 显示登录/注册弹窗
    showLogin() {
      this.showLoginDialog = true
    },
    // 隐藏登录/注册弹窗
    hideLogin() {
      this.showLoginDialog = false
    },
    // 登录方法（已存在，保持不变）
    async login(loginForm) {
      try {
        console.log('登录表单数据：', loginForm)
        const res = await login(loginForm)
        console.log('登录接口返回数据：', res)
        if (res.code === 200) {
          console.log('即将存储的用户ID：', res.data.userId)
          console.log('后端返回的role：', res.data.role)
          console.log('登录表单中的role：', loginForm.role)
          this.userId = parseInt(res.data.userId)
          this.role = res.data.role || loginForm.role
          console.log('最终存储的role：', this.role)
          localStorage.setItem('userId', this.userId)
          localStorage.setItem('role', this.role)
          await this.getUserInfo()
          console.log('getUserInfo后role：', this.role)
          ElMessage.success('登录成功')
        }
        return res
      } catch (error) {
        ElMessage.error('登录失败，请检查账号密码')
        console.error('登录接口错误', error)
        throw error
      }
    },

    // 2. 新增：注册方法（解决核心错误）
    async register(registerForm) {
      try {
        // 调用注册接口（需要确保 api/user.js 中已实现 register 方法）
        const res = await register(registerForm)
        return res // 返回接口结果给组件处理
      } catch (error) {
        // 错误提示优先使用接口返回的信息，否则用默认提示
        ElMessage.error(error.response?.data?.msg || '注册失败，请稍后重试')
        console.error('注册接口错误', error)
        throw error // 抛出错误，方便组件捕获处理
      }
    },

    // 获取用户信息（已存在，保持不变）
    async getUserInfo() {
      if (!this.userId) return

      try {
        const res = await getUserInfo(this.userId)
        if (res.code === 200) {
          this.userInfo = res.data
          // 更新role字段，确保角色信息正确
          if (res.data.role) {
            this.role = res.data.role
            localStorage.setItem('role', this.role)
          }
          localStorage.setItem('userInfo', JSON.stringify(this.userInfo))
        }
        return res
      } catch (error) {
        ElMessage.error('获取用户信息失败')
        console.error('用户信息接口错误', error)
      }
    },

    // 退出登录（已存在，保持不变）
    logout() {
      logout().catch((err) => console.error('退出接口错误', err))

      this.userId = ''
      this.role = ''
      this.userInfo = {}
      localStorage.removeItem('userId')
      localStorage.removeItem('role')
      localStorage.removeItem('userInfo')

      ElMessage.success('退出登录成功')
    },
  },
})
