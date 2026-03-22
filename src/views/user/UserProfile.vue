<script setup>
import { ref, reactive, onMounted, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useUserStore } from '@/stores/userStore'
import { getUserInfo, updateUserInfo, updatePassword } from '@/api/user'
import { getMyPublish, deleteMissingPerson, getMissingDetail } from '@/api/missing'
import { getMyClueList, deleteClue } from '@/api/clue'
import { ElMessage, ElMessageBox, ElPagination } from 'element-plus'
import { Plus, User, Phone, Message, Lock, Edit, Delete, Picture } from '@element-plus/icons-vue'

// 路由实例
const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

// 状态管理
const loading = ref(true)
const activeTab = ref('profile')
const btnLoading = ref({
  saveProfile: false,
  changePassword: false,
  deletePublish: false,
  deleteClue: false,
})

// 表单数据
const profileForm = reactive({
  username: '',
  realName: '',
  phone: '',
  email: '',
  avatar: '',
})

const passwordForm = reactive({
  oldPassword: '',
  newPassword: '',
  confirmPassword: '',
})

// 表单引用
const profileFormRef = ref(null)
const passwordFormRef = ref(null)

// 验证规则
const profileRules = {
  realName: [
    { required: true, message: '请输入真实姓名', trigger: 'blur' },
    { min: 2, max: 10, message: '姓名长度在2-10个字符之间', trigger: 'blur' },
  ],
  phone: [
    { required: true, message: '请输入手机号', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号格式', trigger: 'blur' },
  ],
  email: [
    {
      pattern: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
      message: '请输入正确的邮箱格式',
      trigger: 'blur',
    },
  ],
}

const passwordRules = {
  oldPassword: [{ required: true, message: '请输入原密码', trigger: 'blur' }],
  newPassword: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 6, max: 20, message: '密码长度在6-20个字符之间', trigger: 'blur' },
  ],
  confirmPassword: [
    { required: true, message: '请确认新密码', trigger: 'blur' },
    {
      validator: (rule, value, callback) => {
        if (value !== passwordForm.newPassword) {
          callback(new Error('两次输入的密码不一致'))
        } else {
          callback()
        }
      },
      trigger: 'blur',
    },
  ],
}

// 我的发布/线索状态
const myPublish = ref({ list: [], loading: false, currentPage: 1, pageSize: 10, total: 0 })
const myClue = ref({ list: [], loading: false, currentPage: 1, pageSize: 10, total: 0 })

// 获取用户信息
const fetchUserInfo = async () => {
  try {
    loading.value = true
    const res = await getUserInfo(userStore.userId)
    if (res.code === 200) {
      const userData = res.data
      profileForm.username = userData.username || ''
      profileForm.realName = userData.realName || ''
      profileForm.phone = userData.phone || ''
      profileForm.email = userData.email || ''
      profileForm.avatar = userData.avatar || ''
    } else {
      ElMessage.error(res.msg || '获取信息失败')
    }
  } catch (error) {
    console.error('获取用户信息失败', error)
    ElMessage.error('获取信息失败，请刷新页面重试')
  } finally {
    loading.value = false
  }
}

// 获取我的发布
const fetchMyPublish = async () => {
  try {
    myPublish.value.loading = true
    const res = await getMyPublish(userStore.userId, {
      page: myPublish.value.currentPage,
      size: myPublish.value.pageSize,
    })
    if (res.code === 200) {
      myPublish.value.list = res.data.records || []
      myPublish.value.total = res.data.total || 0
    } else {
      ElMessage.error(res.msg || '获取发布记录失败')
    }
  } catch (error) {
    console.error('获取我的发布失败', error)
    ElMessage.error('获取发布记录失败，请稍后重试')
  } finally {
    myPublish.value.loading = false
  }
}

// 获取我的线索
const fetchMyClue = async () => {
  try {
    myClue.value.loading = true
    const res = await getMyClueList(userStore.userId, {
      pageNum: myClue.value.currentPage,
      pageSize: myClue.value.pageSize,
    })
    if (res.code === 200) {
      // 将后端返回的missingName映射为前端需要的missingTitle
      myClue.value.list = (res.data.records || []).map((clue) => ({
        ...clue,
        missingTitle: clue.missingName || '未关联发布',
      }))
      myClue.value.total = res.data.total || 0
    } else {
      ElMessage.error(res.msg || '获取线索记录失败')
    }
  } catch (error) {
    console.error('获取我的线索失败', error)
    ElMessage.error('获取线索记录失败，请稍后重试')
  } finally {
    myClue.value.loading = false
  }
}

// 监听标签页切换
watch(activeTab, (newTab) => {
  if (newTab === 'myPublish') fetchMyPublish()
  if (newTab === 'myClue') fetchMyClue()
})

// 处理URL参数中的activeTab
const handleActiveTabParam = () => {
  const tabParam = route.query.activeTab
  if (tabParam && ['profile', 'password', 'myPublish', 'myClue'].includes(tabParam)) {
    activeTab.value = tabParam
  }
}

// 页面初始化
onMounted(() => {
  if (!userStore.userId) {
    ElMessage.warning('请先登录')
    userStore.showLogin()
    router.push('/home')
    return
  }
  fetchUserInfo()
  handleActiveTabParam()
})

// 监听路由变化，处理activeTab参数
watch(
  () => route.query.activeTab,
  () => {
    handleActiveTabParam()
  },
)

// 保存个人信息
const saveProfile = async () => {
  try {
    await profileFormRef.value.validate()
    btnLoading.value.saveProfile = true
    const res = await updateUserInfo(userStore.userId, profileForm)
    if (res.code === 200) {
      ElMessage.success('信息更新成功')
      // 先更新本地数据
      await fetchUserInfo()
      // 再更新全局用户信息，确保右上角头像等全局使用的地方能及时更新
      await userStore.getUserInfo()
    } else {
      ElMessage.error(res.msg || '更新失败')
    }
  } catch (error) {
    console.error('更新信息失败', error)
    if (error.name !== 'ValidationError') ElMessage.error('更新信息失败，请稍后重试')
  } finally {
    btnLoading.value.saveProfile = false
  }
}

// 修改密码
const changePassword = async () => {
  try {
    await ElMessageBox.confirm('确定要修改密码吗？修改后需要重新登录', '确认修改', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    })
    await passwordFormRef.value.validate()
    btnLoading.value.changePassword = true
    const res = await updatePassword(userStore.userId, {
      oldPassword: passwordForm.oldPassword,
      newPassword: passwordForm.newPassword,
    })
    if (res.code === 200) {
      ElMessage.success('密码修改成功，请重新登录')
      userStore.logout()
      userStore.showLogin()
      router.push('/home')
    } else {
      ElMessage.error(res.msg || '修改密码失败')
    }
  } catch (error) {
    console.error('修改密码失败', error)
    if (error === 'cancel' || error.name === 'ValidationError') return
    ElMessage.error('修改密码失败，请稍后重试')
  } finally {
    btnLoading.value.changePassword = false
  }
}

// 取消修改密码
const cancelPasswordChange = () => {
  passwordFormRef.value.resetFields()
}

// 头像上传处理
const handleAvatarUpload = (response) => {
  if (response.code === 200) {
    profileForm.avatar = response.msg
    ElMessage.success('头像上传成功')
  } else {
    ElMessage.error(response.msg || '头像上传失败')
  }
}

const beforeAvatarUpload = (file) => {
  const isImage = file.type.startsWith('image/')
  if (!isImage) {
    ElMessage.error('请上传图片文件')
    return false
  }
  const isLt5M = file.size / 1024 / 1024 < 5
  if (!isLt5M) {
    ElMessage.error('上传头像大小不能超过5MB')
    return false
  }
  return true
}

// 我的发布操作
const viewPublishDetail = (id) => viewMissingDetail(id) // 修改为显示弹窗
const editPublish = (id) => router.push(`/missing/publish?id=${id}`)

// 查看失踪人员详情弹窗
const viewMissingDetail = async (id) => {
  try {
    const res = await getMissingDetail(id)
    if (res.code === 200) {
      const missing = res.data
      // 对所有动态内容进行转义，避免特殊字符导致解析错误
      const escapedName = escapeHtml(missing.name || '')
      const escapedAge = escapeHtml(missing.age || '')
      const escapedGender = escapeHtml(missing.gender === 'male' ? '男' : '女')
      const escapedMissingTime = escapeHtml(missing.missingTime || '')
      const escapedMissingLocation = escapeHtml(missing.missingLocation || '')
      const escapedFeatures = escapeHtml(missing.features || '')
      const escapedContactName = escapeHtml(missing.contactName || '')
      const escapedContactPhone = escapeHtml(missing.contactPhone || '')
      const escapedCreateTime = escapeHtml(formatDate(missing.createTime) || '')
      const escapedStatus = escapeHtml(getPublishStatusText(missing.status) || '')

      // 对发布者用户名进行转义
      const escapedUsername = escapeHtml(missing.username || '匿名用户')

      // 拼接HTML字符串
      const missingDetailHtml =
        '<div class="missing-detail">' +
        '<p><span class="label">姓名：</span>' +
        escapedName +
        '</p>' +
        '<p><span class="label">年龄：</span>' +
        escapedAge +
        '岁</p>' +
        '<p><span class="label">性别：</span>' +
        escapedGender +
        '</p>' +
        '<p><span class="label">失踪时间：</span>' +
        escapedMissingTime +
        '</p>' +
        '<p><span class="label">失踪地点：</span>' +
        escapedMissingLocation +
        '</p>' +
        '<p><span class="label">体貌特征：</span>' +
        escapedFeatures +
        '</p>' +
        '<p><span class="label">联系人：</span>' +
        escapedContactName +
        '</p>' +
        '<p><span class="label">联系电话：</span>' +
        escapedContactPhone +
        '</p>' +
        '<p><span class="label">发布者：</span>' +
        escapedUsername +
        '</p>' +
        '<p><span class="label">发布时间：</span>' +
        escapedCreateTime +
        '</p>' +
        '<p><span class="label">审核状态：</span>' +
        escapedStatus +
        '</p>' +
        '</div>'

      ElMessageBox({
        title: '失踪人员详情',
        message: missingDetailHtml,
        dangerouslyUseHTMLString: true,
        confirmButtonText: '确定',
        type: 'info',
        width: '600px',
      })
    } else {
      ElMessage.error('获取详情失败')
    }
  } catch (error) {
    console.error('获取详情失败', error)
    ElMessage.error('获取详情失败，请稍后重试')
  }
}

const deletePublish = async (id) => {
  try {
    await ElMessageBox.confirm('确定要删除这条发布吗？删除后不可恢复', '确认删除', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'error',
    })
    btnLoading.value.deletePublish = true
    const res = await deleteMissingPerson(userStore.userId, id)
    if (res.code === 200) {
      ElMessage.success('删除成功')
      fetchMyPublish()
    } else {
      ElMessage.error(res.msg || '删除失败')
    }
  } catch (error) {
    console.error('删除发布失败', error)
    if (error === 'cancel') return
    ElMessage.error('删除失败，请稍后重试')
  } finally {
    btnLoading.value.deletePublish = false
  }
}

// ---------------------- 关键修复：处理特殊字符 ----------------------
// HTML转义函数：避免特殊字符破坏HTML结构
const escapeHtml = (str) => {
  if (str === null || str === undefined) return ''
  // 确保str是字符串类型
  const stringStr = String(str)
  return stringStr
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

// 我的线索 - 查看详情（修复特殊字符问题）
const viewClueDetail = (clue) => {
  // 对所有动态内容进行转义，避免特殊字符导致解析错误
  const escapedMissingTitle = escapeHtml(clue.missingTitle)
  const escapedCreateTime = escapeHtml(formatDate(clue.createTime))
  const escapedUpdateTime = escapeHtml(clue.updateTime ? formatDate(clue.updateTime) : '')
  const escapedContent = escapeHtml(clue.content)
  const escapedStatus = escapeHtml(getClueStatusText(clue.status))
  const escapedFeedback = clue.feedback ? escapeHtml(clue.feedback) : ''
  const escapedContactInfo = escapeHtml(clue.contactInfo)
  const escapedHandlerId = escapeHtml(clue.handlerId || '')
  const escapedHandleOpinion = clue.handleOpinion ? escapeHtml(clue.handleOpinion) : ''

  // 拼接HTML字符串（确保无特殊字符干扰）
  const clueDetailHtml =
    '<div class="clue-detail">' +
    '<div class="clue-detail-section">' +
    '<h4 class="section-title">基本信息</h4>' +
    '<p><span class="label">关联发布：</span>' +
    escapedMissingTitle +
    '</p>' +
    '<p><span class="label">提交时间：</span>' +
    escapedCreateTime +
    '</p>' +
    (clue.updateTime
      ? '<p><span class="label">更新时间：</span>' + escapedUpdateTime + '</p>'
      : '') +
    '</div>' +
    '<div class="clue-detail-section">' +
    '<h4 class="section-title">线索内容</h4>' +
    '<p><span class="label">联系方式：</span>' +
    escapedContactInfo +
    '</p>' +
    '<p class="content-field"><span class="label">详细内容：</span>' +
    escapedContent +
    '</p>' +
    '</div>' +
    '<div class="clue-detail-section">' +
    '<h4 class="section-title">处理信息</h4>' +
    '<p><span class="label">处理状态：</span>' +
    escapedStatus +
    '</p>' +
    (clue.handlerId ? '<p><span class="label">处理人ID：</span>' + escapedHandlerId + '</p>' : '') +
    (clue.handleOpinion
      ? '<p class="content-field"><span class="label">处理意见：</span>' +
        escapedHandleOpinion +
        '</p>'
      : '') +
    (clue.feedback
      ? '<p class="content-field"><span class="label">官方反馈：</span>' + escapedFeedback + '</p>'
      : '') +
    '</div>' +
    '</div>'

  ElMessageBox({
    title: '线索详情',
    message: clueDetailHtml,
    dangerouslyUseHTMLString: true,
    confirmButtonText: '确定',
    type: 'info',
    width: '600px',
  })
}

// 我的线索 - 删除
const deleteClueItem = async (id) => {
  try {
    await ElMessageBox.confirm('确定要删除这条线索吗？删除后不可恢复', '确认删除', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'error',
    })
    btnLoading.value.deleteClue = true
    const res = await deleteClue(userStore.userId, id)
    if (res.code === 200) {
      ElMessage.success('删除成功')
      fetchMyClue()
    } else {
      ElMessage.error(res.msg || '删除失败')
    }
  } catch (error) {
    console.error('删除线索失败', error)
    if (error === 'cancel') return
    ElMessage.error('删除失败，请稍后重试')
  } finally {
    btnLoading.value.deleteClue = false
  }
}

// 工具函数 - 格式化日期，显示完整的年月日小时分钟
const formatDate = (dateString) => {
  if (!dateString) return '-'

  const targetDate = new Date(dateString)

  // 总是显示完整的年月日小时分钟
  return targetDate.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

const getClueStatusText = (status) => {
  const statusMap = { 0: '待处理', 1: '已核实', 2: '已驳回' }
  return statusMap[status] || '未知状态'
}

const getPublishStatusText = (status) => {
  const statusMap = { 0: '待审核', 1: '已通过', 2: '已驳回' }
  return statusMap[status] || '未知状态'
}

// 分页切换
const handlePublishPageChange = (pageNum) => {
  myPublish.value.currentPage = pageNum
  fetchMyPublish()
}

const handleCluePageChange = (pageNum) => {
  myClue.value.currentPage = pageNum
  fetchMyClue()
}
</script>

<template>
  <div class="user-profile-container">
    <el-card v-loading="loading" :loading-text="'加载中...'">
      <template #header>
        <div class="card-header">
          <h2>个人中心</h2>
          <p class="header-desc">管理您的个人信息、发布记录和线索提交</p>
        </div>
      </template>

      <el-tabs v-model="activeTab" type="card" class="profile-tabs">
        <!-- 基本信息 -->
        <el-tab-pane label="基本信息" name="profile" icon="User">
          <el-form
            ref="profileFormRef"
            :model="profileForm"
            :rules="profileRules"
            label-width="120px"
            class="profile-form"
          >
            <el-form-item label="用户名">
              <el-input
                v-model="profileForm.username"
                disabled
                placeholder="用户名不可修改"
                prefix-icon="User"
              ></el-input>
            </el-form-item>
            <el-form-item label="真实姓名" prop="realName">
              <el-input
                v-model="profileForm.realName"
                placeholder="请输入真实姓名"
                prefix-icon="User"
              ></el-input>
            </el-form-item>
            <el-form-item label="手机号" prop="phone">
              <el-input
                v-model="profileForm.phone"
                placeholder="请输入手机号"
                prefix-icon="Phone"
              ></el-input>
            </el-form-item>
            <el-form-item label="邮箱" prop="email">
              <el-input
                v-model="profileForm.email"
                placeholder="请输入邮箱（选填）"
                prefix-icon="Mail"
              ></el-input>
            </el-form-item>
            <el-form-item label="头像">
              <el-upload
                class="avatar-uploader"
                action="/api/upload/avatar"
                :show-file-list="false"
                :on-success="handleAvatarUpload"
                :before-upload="beforeAvatarUpload"
                accept="image/*"
              >
                <div class="avatar-wrapper">
                  <template v-if="profileForm.avatar">
                    <img :src="profileForm.avatar" class="avatar" alt="用户头像" />
                    <div class="avatar-overlay">
                      <el-icon class="upload-icon"><Plus /></el-icon>
                      <span class="upload-text">更换头像</span>
                    </div>
                  </template>
                  <el-icon v-else class="avatar-uploader-icon"><Plus /></el-icon>
                </div>
              </el-upload>
              <div class="avatar-hint">支持JPG、PNG格式，大小不超过5MB</div>
            </el-form-item>
            <el-form-item>
              <el-button type="primary" @click="saveProfile" :loading="btnLoading.saveProfile">
                保存信息
              </el-button>
            </el-form-item>
          </el-form>
        </el-tab-pane>

        <!-- 修改密码 -->
        <el-tab-pane label="修改密码" name="password" icon="Lock">
          <el-form
            ref="passwordFormRef"
            :model="passwordForm"
            :rules="passwordRules"
            label-width="120px"
            class="password-form"
          >
            <el-form-item label="原密码" prop="oldPassword">
              <el-input
                type="password"
                v-model="passwordForm.oldPassword"
                placeholder="请输入原密码"
                prefix-icon="Lock"
              ></el-input>
            </el-form-item>
            <el-form-item label="新密码" prop="newPassword">
              <el-input
                type="password"
                v-model="passwordForm.newPassword"
                placeholder="请输入新密码（6-20个字符）"
                prefix-icon="Lock"
              ></el-input>
            </el-form-item>
            <el-form-item label="确认新密码" prop="confirmPassword">
              <el-input
                type="password"
                v-model="passwordForm.confirmPassword"
                placeholder="请再次输入新密码"
                prefix-icon="Lock"
              ></el-input>
            </el-form-item>
            <el-form-item>
              <el-button
                type="primary"
                @click="changePassword"
                :loading="btnLoading.changePassword"
              >
                确认修改
              </el-button>
              <el-button @click="cancelPasswordChange" style="margin-left: 10px"> 取消 </el-button>
            </el-form-item>
          </el-form>
        </el-tab-pane>

        <!-- 我的发布 -->
        <el-tab-pane label="我的登记" name="myPublish" icon="FileText">
          <div class="my-record-container">
            <el-table
              v-loading="myPublish.loading"
              :data="myPublish.list"
              border
              stripe
              class="record-table"
              empty-text="暂无发布记录"
              :default-expand-all="false"
            >
              <el-table-column label="图片" width="100">
                <template #default="scope">
                  <div class="table-image-wrapper">
                    <el-image
                      v-if="scope.row.imageUrls && scope.row.imageUrls.length > 0"
                      :src="scope.row.imageUrls[0]"
                      :preview-src-list="scope.row.imageUrls"
                      fit="cover"
                      class="table-image"
                    >
                      <template #error>
                        <div class="image-placeholder">
                          <el-icon class="image-icon"><Picture /></el-icon>
                          <div class="image-text">暂无图片</div>
                        </div>
                      </template>
                    </el-image>
                    <div v-else class="image-placeholder">
                      <el-icon class="image-icon"><Picture /></el-icon>
                      <div class="image-text">暂无图片</div>
                    </div>
                  </div>
                </template>
              </el-table-column>
              <el-table-column label="姓名" prop="name" width="100">
                <template #default="scope">
                  <span class="title-text" @click="viewPublishDetail(scope.row.id)">{{
                    scope.row.name
                  }}</span>
                </template>
              </el-table-column>
              <el-table-column label="年龄" prop="age" width="80">
                <template #default="scope">{{ scope.row.age }}岁</template>
              </el-table-column>
              <el-table-column label="性别" prop="gender" width="80">
                <template #default="scope">{{
                  scope.row.gender === 'male' ? '男' : '女'
                }}</template>
              </el-table-column>
              <el-table-column label="失踪时间" prop="missingTime" width="120">
                <template #default="scope">{{ formatDate(scope.row.missingTime) }}</template>
              </el-table-column>
              <el-table-column label="失踪地点" prop="missingLocation" min-width="150">
                <template #default="scope">
                  <span
                    class="location-text"
                    @click="viewPublishDetail(scope.row.id)"
                    title="{{ scope.row.missingLocation }}"
                  >
                    {{ scope.row.missingLocation }}
                  </span>
                </template>
              </el-table-column>
              <el-table-column label="联系人" prop="contactName" width="100">
                <template #default="scope">{{ scope.row.contactName }}</template>
              </el-table-column>
              <el-table-column label="联系电话" prop="contactPhone" width="120">
                <template #default="scope">{{ scope.row.contactPhone }}</template>
              </el-table-column>
              <el-table-column label="发布时间" prop="createTime" width="140">
                <template #default="scope">{{ formatDate(scope.row.createTime) }}</template>
              </el-table-column>
              <el-table-column label="审核状态" prop="status" width="100">
                <template #default="scope">
                  <el-tag
                    :type="
                      scope.row.status === 1
                        ? 'success'
                        : scope.row.status === 0
                          ? 'warning'
                          : 'danger'
                    "
                  >
                    {{ getPublishStatusText(scope.row.status) }}
                  </el-tag>
                </template>
              </el-table-column>
              <el-table-column label="操作" width="180" fixed="right">
                <template #default="scope">
                  <el-button-group>
                    <el-button
                      type="text"
                      icon="Eye"
                      size="small"
                      @click="viewPublishDetail(scope.row.id)"
                      >详情</el-button
                    >
                    <el-button
                      type="text"
                      icon="Edit"
                      size="small"
                      @click="editPublish(scope.row.id)"
                      :disabled="scope.row.status === 1"
                      >编辑</el-button
                    >
                    <el-button
                      type="text"
                      icon="Delete"
                      size="small"
                      @click="deletePublish(scope.row.id)"
                      text-color="#ff4d4f"
                      >删除</el-button
                    >
                  </el-button-group>
                </template>
              </el-table-column>
            </el-table>

            <div class="pagination-container" v-if="myPublish.total > 0">
              <el-pagination
                @current-change="handlePublishPageChange"
                :current-page="myPublish.currentPage"
                :page-size="myPublish.pageSize"
                :total="myPublish.total"
                layout="total, prev, pager, next, jumper"
                background
              ></el-pagination>
            </div>
          </div>
        </el-tab-pane>

        <!-- 我的线索 -->
        <el-tab-pane label="我的线索" name="myClue" icon="AlertCircle">
          <div class="my-record-container">
            <el-table
              v-loading="myClue.loading"
              :data="myClue.list"
              border
              stripe
              class="record-table"
              empty-text="暂无线索记录"
            >
              <el-table-column label="关联发布" prop="missingTitle" min-width="200">
                <template #default="scope">
                  <span class="title-text" @click="viewPublishDetail(scope.row.missingId)">{{
                    scope.row.missingTitle
                  }}</span>
                </template>
              </el-table-column>
              <el-table-column label="线索内容" prop="content" min-width="300">
                <template #default="scope">
                  <el-tooltip :content="scope.row.content" placement="top">
                    <div class="clue-content">{{ scope.row.content }}</div>
                  </el-tooltip>
                </template>
              </el-table-column>
              <el-table-column label="联系方式" prop="contactInfo" width="150">
                <template #default="scope">{{ scope.row.contactInfo || '-' }}</template>
              </el-table-column>
              <el-table-column label="提交时间" prop="createTime" width="180">
                <template #default="scope">{{ formatDate(scope.row.createTime) }}</template>
              </el-table-column>
              <el-table-column label="处理状态" prop="status" width="120">
                <template #default="scope">
                  <el-tag
                    :type="
                      scope.row.status === 1
                        ? 'success'
                        : scope.row.status === 0
                          ? 'info'
                          : 'danger'
                    "
                  >
                    {{ getClueStatusText(scope.row.status) }}
                  </el-tag>
                </template>
              </el-table-column>
              <el-table-column label="操作" width="160" fixed="right">
                <template #default="scope">
                  <el-button-group>
                    <el-button
                      type="text"
                      icon="View"
                      size="small"
                      @click="viewClueDetail(scope.row)"
                      >查看</el-button
                    >
                    <el-button
                      type="text"
                      :icon="Delete"
                      size="small"
                      @click="deleteClueItem(scope.row.id)"
                      text-color="#ff4d4f"
                      >删除</el-button
                    >
                  </el-button-group>
                </template>
              </el-table-column>
            </el-table>

            <div class="pagination-container" v-if="myClue.total > 0">
              <el-pagination
                @current-change="handleCluePageChange"
                :current-page="myClue.currentPage"
                :page-size="myClue.pageSize"
                :total="myClue.total"
                layout="total, prev, pager, next, jumper"
                background
              ></el-pagination>
            </div>
          </div>
        </el-tab-pane>
      </el-tabs>
    </el-card>
  </div>
</template>

<style scoped>
.user-profile-container {
  width: 100%;
  max-width: 1200px;
  margin: 20px auto;
  padding: 0 20px;
}

.card-header {
  padding: 10px 0;
}

.card-header h2 {
  margin: 0;
  font-size: 1.5rem;
  color: #333;
}

.header-desc {
  margin: 5px 0 0;
  color: #666;
  font-size: 0.9rem;
}

.profile-tabs {
  margin-top: 20px;
}

.profile-form,
.password-form {
  margin-top: 20px;
  max-width: 600px;
  background: #fafafa;
  padding: 20px;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

.profile-form .el-form-item,
.password-form .el-form-item {
  margin-bottom: 20px;
}

.profile-form .el-form-item__label,
.password-form .el-form-item__label {
  font-weight: 500;
  color: #333;
}

.profile-form .el-input__wrapper,
.password-form .el-input__wrapper {
  border-radius: 6px;
  transition: all 0.3s ease;
}

.profile-form .el-input__wrapper:focus-within,
.password-form .el-input__wrapper:focus-within {
  box-shadow: 0 0 0 2px rgba(66, 185, 131, 0.2);
}

.profile-form .el-button,
.password-form .el-button {
  border-radius: 6px;
  padding: 8px 20px;
  font-weight: 500;
  transition: all 0.3s ease;
}

.profile-form .el-button:hover,
.password-form .el-button:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(66, 185, 131, 0.3);
}

.avatar-uploader {
  display: flex;
  align-items: center;
}

.avatar-wrapper {
  position: relative;
  display: inline-block;
}

.avatar {
  width: 120px;
  height: 120px;
  border-radius: 50%;
  object-fit: cover;
  border: 2px solid #e0e0e0;
  transition: all 0.3s ease;
}

.avatar:hover {
  transform: scale(1.05);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.avatar-overlay {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  border-radius: 50%;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: opacity 0.3s ease;
  cursor: pointer;
  color: white;
}

.avatar-wrapper:hover .avatar-overlay {
  opacity: 1;
}

.upload-icon {
  font-size: 24px;
  margin-bottom: 5px;
}

.upload-text {
  font-size: 12px;
}

.avatar-uploader-icon {
  width: 120px;
  height: 120px;
  border-radius: 50%;
  background-color: #f5f7fa;
  border: 2px dashed #ddd;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  color: #999;
  cursor: pointer;
  transition: all 0.3s ease;
}

.avatar-uploader-icon:hover {
  border-color: #42b983;
  color: #42b983;
  background-color: #f0f9f4;
}

.avatar-hint {
  margin-top: 10px;
  font-size: 0.85rem;
  color: #888;
  display: block;
}

.upload-text {
  font-size: 14px;
  font-weight: 500;
}

.my-record-container {
  padding: 15px;
  background: #fafafa;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

.record-table {
  width: 100%;
  margin-bottom: 20px;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
}

.record-table .el-table__header-wrapper th {
  background-color: #f8f9fa;
  font-weight: 600;
  color: #333;
  border-bottom: 2px solid #42b983;
}

.record-table .el-table__body-wrapper tr {
  transition: all 0.3s ease;
}

.record-table .el-table__body-wrapper tr:hover {
  background-color: #f0f9f4;
}

.title-text {
  color: #42b983;
  cursor: pointer;
  text-decoration: none;
  font-weight: 500;
  transition: all 0.3s ease;
}

.clue-content {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.title-text:hover {
  color: #359e6d;
  text-decoration: underline;
}

.pagination-container {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  padding: 15px 0;
}

.pagination-container .el-pagination {
  gap: 10px;
}

.pagination-container .el-pagination__sizes .el-input__wrapper {
  border-radius: 6px;
}

.pagination-container .el-pager li {
  border-radius: 6px;
  transition: all 0.3s ease;
}

.pagination-container .el-pager li:hover {
  background-color: #f0f9f4;
  color: #42b983;
}

.pagination-container .el-pager li.is-active {
  background-color: #42b983;
  color: white;
  border-radius: 6px;
}

.clue-detail {
  line-height: 2;
  padding: 15px;
}

.clue-detail-section {
  margin-bottom: 25px;
  padding: 15px;
  background-color: #f8f9fa;
  border-radius: 8px;
  border-left: 4px solid #42b983;
}

.section-title {
  margin: 0 0 15px 0;
  font-size: 16px;
  font-weight: 600;
  color: #333;
  border-bottom: 1px solid #e0e0e0;
  padding-bottom: 8px;
}

.clue-detail .label {
  display: inline-block;
  width: 120px;
  font-weight: 600;
  color: #42b983;
  margin-right: 10px;
  vertical-align: top;
}

.clue-detail p {
  margin: 12px 0;
  word-break: break-word;
}

.content-field {
  display: flex;
  flex-direction: column;
}

.content-field .label {
  margin-bottom: 5px;
}

.content-field .label::after {
  content: '';
  display: block;
}

.clue-detail-section:last-child {
  margin-bottom: 0;
}

/* 标签样式优化 - 提高审核状态颜色区分度 */
.record-table .el-tag {
  border-radius: 12px;
  padding: 4px 16px;
  font-size: 12px;
  font-weight: 600;
  border: 1px solid transparent;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  transition: all 0.3s ease;
}

/* 待审核 - 黄色系 */
.record-table .el-tag--warning {
  background-color: #fff7e6;
  border-color: #ffd591;
  color: #fa8c16;
}

/* 已通过 - 绿色系 */
.record-table .el-tag--success {
  background-color: #f6ffed;
  border-color: #b7eb8f;
  color: #52c41a;
}

/* 已驳回 - 红色系 */
.record-table .el-tag--danger {
  background-color: #fff2f0;
  border-color: #ffccc7;
  color: #ff4d4f;
}

/* 待处理 - 蓝色系 */
.record-table .el-tag--info {
  background-color: #f0f5ff;
  border-color: #adc6ff;
  color: #1890ff;
}

/* 鼠标悬停效果 */
.record-table .el-tag:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.15);
}

/* 按钮组样式优化 */
.record-table .el-button-group {
  gap: 5px;
}

.record-table .el-button {
  border-radius: 4px;
  padding: 4px 10px;
  font-size: 12px;
  transition: all 0.3s ease;
}

.record-table .el-button:hover {
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
}

/* 表格图片样式 */
.table-image-wrapper {
  width: 80px;
  height: 80px;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  border-radius: 4px;
  border: 1px solid #e0e0e0;
}

.table-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  cursor: pointer;
  transition: transform 0.3s ease;
}

.table-image:hover {
  transform: scale(1.05);
}

.image-placeholder {
  width: 80px;
  height: 80px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background-color: #f5f7fa;
  border: 1px dashed #ddd;
  border-radius: 4px;
}

.image-icon {
  font-size: 24px;
  color: #999;
  margin-bottom: 5px;
}

.image-text {
  font-size: 12px;
  color: #999;
  text-align: center;
}

@media (max-width: 768px) {
  .user-profile-container {
    padding: 0 10px;
  }

  .profile-form,
  .password-form {
    max-width: 100%;
  }

  .el-form-item__label {
    width: 100px !important;
  }

  .record-table .el-table__column--fixed-right {
    right: 0 !important;
  }

  .pagination-container {
    justify-content: center;
  }
}
</style>
