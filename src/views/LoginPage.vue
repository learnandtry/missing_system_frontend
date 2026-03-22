<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/userStore'
import { ElMessage } from 'element-plus'

const router = useRouter()
const userStore = useUserStore()

// 登录表单
const loginForm = reactive({
  username: '',
  password: '',
  role: 'user',
})

// 注册表单
const registerForm = reactive({
  username: '',
  password: '',
  confirmPassword: '',
  phone: '',
})

// 表单引用
const loginFormRef = ref(null)
const registerFormRef = ref(null)

// 密码显示状态
const showPassword = ref(false)
const showRegisterPassword = ref(false)
const showRegisterConfirmPassword = ref(false)

// 注册弹窗显示状态
const registerDialogVisible = ref(false)

// 登录表单验证规则
const loginRules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { min: 3, max: 20, message: '用户名长度在3-20个字符之间', trigger: 'blur' },
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, max: 20, message: '密码长度在6-20个字符之间', trigger: 'blur' },
  ],
}

// 注册表单验证规则
const registerRules = {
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
        if (value !== registerForm.password) {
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
}

// 处理登录
const handleLogin = async () => {
  try {
    await loginFormRef.value.validate()
    const res = await userStore.login(loginForm)
    if (res.code === 200) {
      // 根据后端返回的角色决定跳转页面
      if (res.data.role === 'admin') {
        router.push('/admin/dashboard')
      } else {
        router.push('/home')
      }
    }
  } catch (error) {
    console.error('登录失败', error)
  }
}

// 打开注册弹窗
const openRegisterDialog = () => {
  registerDialogVisible.value = true
}

// 关闭注册弹窗
const closeRegisterDialog = () => {
  registerDialogVisible.value = false
  // 重置表单
  if (registerFormRef.value) {
    registerFormRef.value.resetFields()
  }
}

// 处理注册
const handleRegister = async () => {
  try {
    await registerFormRef.value.validate()
    const res = await userStore.register(registerForm)
    if (res.code === 200) {
      ElMessage.success('注册成功，请登录')
      closeRegisterDialog()
    }
  } catch (error) {
    console.error('注册失败', error)
  }
}
</script>

<template>
  <div class="login-container">
    <el-card class="login-card">
      <template v-slot:header>
        <div class="login-title">失踪人员信息管理系统</div>
      </template>
      <el-form ref="loginFormRef" :model="loginForm" :rules="loginRules" label-width="80px">
        <el-form-item label="用户名" prop="username">
          <el-input v-model="loginForm.username" placeholder="请输入用户名"></el-input>
        </el-form-item>
        <el-form-item label="密码" prop="password">
          <el-input
            type="password"
            v-model="loginForm.password"
            placeholder="请输入密码"
            :show-password="showPassword"
          >
            <template #suffix>
              <el-icon @click="showPassword = !showPassword" class="password-icon">
                <View v-if="showPassword" />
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
        <el-form-item>
          <el-button type="primary" @click="handleLogin" class="login-btn">登录</el-button>
          <el-button @click="openRegisterDialog" class="register-btn">注册</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 注册弹窗 -->
    <el-dialog
      v-model="registerDialogVisible"
      title="用户注册"
      width="500px"
      :close-on-click-modal="false"
    >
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
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="closeRegisterDialog">取消</el-button>
          <el-button type="primary" @click="handleRegister">注册</el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.password-icon {
  cursor: pointer;
  color: #666;
  font-size: 18px;
}
.password-icon:hover {
  color: #409eff;
}

/* 其他样式保持不变 */
.login-container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  background-color: #f5f7fa;
  background-image:
    radial-gradient(circle at 25% 25%, rgba(64, 158, 255, 0.1) 0%, transparent 20%),
    radial-gradient(circle at 75% 75%, rgba(64, 158, 255, 0.1) 0%, transparent 20%);
}

.login-card {
  width: 400px;
  padding: 30px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
  border-radius: 10px;
}

.login-title {
  text-align: center;
  font-size: 22px;
  font-weight: bold;
  color: #333;
  margin-bottom: 20px;
}

.login-btn,
.register-btn {
  width: 48%;
}

.register-btn {
  margin-left: 4%;
}
</style>
