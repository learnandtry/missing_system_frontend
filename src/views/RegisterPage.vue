<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/userStore'
import { ElMessage } from 'element-plus'

// 路由实例
const router = useRouter()

// 用户状态管理
const userStore = useUserStore()

// 表单数据
const registerForm = reactive({
  username: '',
  password: '',
  confirmPassword: '',
  phone: '',
})

// 表单引用
const registerFormRef = ref(null)

// 是否显示密码
const showPassword = ref(false)
const showConfirmPassword = ref(false)

// 表单验证规则
const rules = {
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

// 处理注册
const handleRegister = async () => {
  try {
    // 表单验证
    await registerFormRef.value.validate()

    // 调用注册接口
    const res = await userStore.register(registerForm)

    if (res.code === 200) {
      ElMessage.success('注册成功，请登录')
      userStore.showLogin()
      router.push('/home')
    }
  } catch (error) {
    console.error('注册失败', error)
  }
}

// 跳转到登录页面
const goToLogin = () => {
  userStore.showLogin()
  router.push('/home')
}
</script>

<template>
  <div class="register-container">
    <el-card class="register-card">
      <template v-slot:header>
        <div class="register-title">用户注册</div>
      </template>
      <el-form ref="registerFormRef" :model="registerForm" :rules="rules" label-width="100px">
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
            :show-password="showPassword"
          >
            <template #suffix>
              <el-icon @click="showPassword = !showPassword">
                <Eye v-if="showPassword" />
                <EyeOff v-else />
              </el-icon>
            </template>
          </el-input>
        </el-form-item>
        <el-form-item label="确认密码" prop="confirmPassword">
          <el-input
            type="password"
            v-model="registerForm.confirmPassword"
            placeholder="请再次输入密码"
            :show-password="showConfirmPassword"
          >
            <template #suffix>
              <el-icon @click="showConfirmPassword = !showConfirmPassword">
                <Eye v-if="showConfirmPassword" />
                <EyeOff v-else />
              </el-icon>
            </template>
          </el-input>
        </el-form-item>
        <el-form-item label="手机号" prop="phone">
          <el-input v-model="registerForm.phone" placeholder="请输入手机号"></el-input>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleRegister" class="register-btn">注册</el-button>
          <el-button @click="goToLogin" class="login-btn">返回登录</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<style scoped>
.register-container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  background-color: #f5f7fa;
  background-image:
    radial-gradient(circle at 25% 75%, rgba(64, 158, 255, 0.1) 0%, transparent 20%),
    radial-gradient(circle at 75% 25%, rgba(64, 158, 255, 0.1) 0%, transparent 20%);
}

.register-card {
  width: 500px;
  padding: 30px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
  border-radius: 10px;
}

.register-title {
  text-align: center;
  font-size: 22px;
  font-weight: bold;
  color: #333;
  margin-bottom: 20px;
}

.register-btn,
.login-btn {
  width: 48%;
}

.login-btn {
  margin-left: 4%;
}
</style>
