<template>
  <div class="provide-clue-container">
    <el-card>
      <template #header>
        <div class="card-header">
          <h2>提供线索</h2>
        </div>
      </template>

      <!-- 关联失踪人员信息 -->
      <el-card v-loading="loading" class="missing-info-card">
        <template #header>
          <div class="sub-header">
            <h3>关联失踪人员信息</h3>
            <el-tag
              :type="getStatusType(missingInfo?.status)"
              v-if="missingInfo?.status"
              class="status-tag"
            >
              {{ getStatusText(missingInfo.status) }}
            </el-tag>
          </div>
        </template>
        <div v-if="missingInfo" class="missing-info-content">
          <div class="missing-info-main">
            <div class="image-wrapper">
              <img
                :src="missingInfo.avatar || '/api/images/missing/dd.jpg'"
                alt="失踪人员照片"
                class="missing-photo"
                @error="handleImgError"
              />
            </div>
            <div class="missing-info-grid">
              <div class="info-row">
                <div class="info-item">
                  <span class="info-label">姓名</span>
                  <span class="info-value">{{ missingInfo.name }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">年龄</span>
                  <span class="info-value">{{ missingInfo.age }}岁</span>
                </div>
                <div class="info-item">
                  <span class="info-label">性别</span>
                  <span class="info-value gender-{{ missingInfo.gender }}">{{
                    missingInfo.gender === 'male' ? '男' : '女'
                  }}</span>
                </div>
              </div>
              <div class="info-row">
                <div class="info-item">
                  <span class="info-label">失踪时间</span>
                  <span class="info-value">{{ missingInfo.missingTime || '未知' }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">失踪地点</span>
                  <span class="info-value">{{ missingInfo.missingLocation || '未知' }}</span>
                </div>
              </div>
              <div class="info-row">
                <div class="info-item full-width">
                  <span class="info-label">体貌特征</span>
                  <span class="info-value">{{ missingInfo.features || '暂无描述' }}</span>
                </div>
              </div>
              <div class="info-row">
                <div class="info-item">
                  <span class="info-label">联系人</span>
                  <span class="info-value">{{ missingInfo.contactName || '未知' }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">联系电话</span>
                  <div class="phone-wrapper" @click="copyPhone(missingInfo.contactPhone)">
                    <span class="info-value phone">{{ missingInfo.contactPhone || '未知' }}</span>
                    <el-icon class="copy-icon">
                      <CopyDocument v-if="!copied" />
                      <Check v-else />
                    </el-icon>
                  </div>
                </div>
              </div>
              <div class="info-row">
                <div class="info-item">
                  <span class="info-label">发布时间</span>
                  <span class="info-value">{{
                    missingInfo.createTime
                      ? new Date(missingInfo.createTime).toLocaleString()
                      : '未知'
                  }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">编号</span>
                  <span class="info-value">{{ missingInfo.id || '未知' }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div v-else class="no-info">
          <el-empty description="未找到关联的失踪人员信息" />
        </div>
      </el-card>

      <el-form
        ref="clueFormRef"
        :model="formData"
        :rules="rules"
        label-width="120px"
        class="clue-form"
      >
        <h3>线索信息</h3>
        <el-form-item label="线索内容" prop="content">
          <textarea
            v-model="formData.content"
            placeholder="请详细描述您所知道的线索信息..."
            rows="8"
            style="
              width: 100%;
              resize: vertical;
              padding: 8px;
              border: 1px solid #dcdfe6;
              border-radius: 4px;
              font-size: 14px;
            "
          ></textarea>
        </el-form-item>

        <h3>联系方式</h3>
        <el-form-item label="联系人" prop="contactName">
          <el-input v-model="formData.contactName" placeholder="请输入您的姓名"></el-input>
        </el-form-item>

        <el-form-item label="联系电话" prop="contactPhone">
          <el-input v-model="formData.contactPhone" placeholder="请输入您的联系电话"></el-input>
        </el-form-item>

        <el-form-item class="form-actions">
          <el-button type="primary" @click="submitForm" :loading="submitting">提交线索</el-button>
          <el-button @click="resetForm">重置</el-button>
          <el-button @click="goBack">返回</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores/userStore'
import { provideClue as provideClueApi } from '@/api/clue'
import { getMissingDetail } from '@/api/missing'
// 导入图标
import { Plus, User, InfoFilled, CopyDocument, Check } from '@element-plus/icons-vue'

// 路由实例
const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

// 状态管理
const loading = ref(false)
const submitting = ref(false)
const missingInfo = ref(null)
const copied = ref(false) // 复制状态

// 图片加载失败处理
const handleImgError = (e) => {
  e.target.src = '/api/images/missing/dd.jpg'
}

// 复制电话号码
const copyPhone = (phone) => {
  if (!phone || phone === '未知') {
    ElMessage.warning('暂无有效电话号码可复制')
    return
  }
  navigator.clipboard
    .writeText(phone)
    .then(() => {
      copied.value = true
      ElMessage.success('电话号码已复制')
      setTimeout(() => (copied.value = false), 2000)
    })
    .catch(() => {
      ElMessage.error('复制失败，请手动复制')
    })
}

// 获取状态文本
const getStatusText = (status) => {
  const statusMap = { 0: '待审核', 1: '已通过', 2: '已驳回' }
  return statusMap[status] || '未知状态'
}

// 获取状态类型
const getStatusType = (status) => {
  const typeMap = { 0: 'warning', 1: 'success', 2: 'danger' }
  return typeMap[status] || 'info'
}

// 表单数据
const formData = reactive({
  missingId: route.params.id || '',
  content: '',
  contactName: '',
  contactPhone: '',
})

// 表单引用
const clueFormRef = ref(null)

// 表单验证规则
const rules = {
  content: [
    {
      required: true,
      message: '请输入线索内容',
      trigger: ['blur', 'change'],
    },
  ],
  contactName: [
    {
      required: true,
      message: '请输入联系人姓名',
      trigger: ['blur', 'change'],
    },
    {
      min: 2,
      max: 20,
      message: '联系人姓名长度在2-20个字符之间',
      trigger: ['blur', 'change'],
    },
  ],
  contactPhone: [
    {
      required: true,
      message: '请输入联系电话',
      trigger: ['blur', 'change'],
    },
    {
      pattern: /^1[3-9]\d{9}$/,
      message: '请输入正确的手机号格式，如：13800138000',
      trigger: ['blur', 'change'],
    },
  ],
}

// 获取失踪人员详情
const fetchMissingDetail = async () => {
  try {
    if (!route.params.id) return // 如果没有 id，直接返回，不调用接口
    loading.value = true
    const res = await getMissingDetail(route.params.id)
    if (res.code === 200) {
      missingInfo.value = res.data
    } else {
      ElMessage.warning('获取失踪人员信息失败')
    }
  } catch (error) {
    console.error('获取失踪人员详情失败', error)
    ElMessage.error('获取失踪人员信息失败，请稍后重试')
  } finally {
    loading.value = false
  }
}

// 提交表单
const submitForm = async () => {
  try {
    // 1. 检查用户是否登录
    if (!userStore.userId) {
      ElMessage.warning('请先登录后再提交线索')
      userStore.showLogin() // 显示登录弹窗
      return
    }

    // 2. 验证表单
    await clueFormRef.value.validate()
    submitting.value = true

    // 3. 构造提交数据，将contactName和contactPhone合并为contactInfo
    const submitData = {
      missingId: formData.missingId,
      content: formData.content,
      contactInfo: `${formData.contactName} ${formData.contactPhone}`, // 合并联系方式
      status: 0, // 待处理状态
      userId: userStore.userId, // 已登录，直接使用userId
    }

    // 4. 调用提供线索接口
    const res = await provideClueApi(submitData)
    if (res && res.code === 200) {
      ElMessage.success('线索提交成功，感谢您的帮助！')
      if (formData.missingId) {
        router.push(`/missing/detail/${formData.missingId}`)
      } else {
        router.push('/missing/list')
      }
    } else {
      ElMessage.error(res?.msg || '提交失败，请重试')
    }
  } catch (error) {
    console.error('提交线索失败', error)
    if (error.name !== 'ValidationError') {
      if (error.response && error.response.status === 500) {
        ElMessage.error('服务器内部错误，请稍后重试')
      } else {
        ElMessage.error('提交失败，请重试')
      }
    }
  } finally {
    submitting.value = false
  }
}

// 页面初始化
onMounted(() => {
  fetchMissingDetail()
})

// 重置表单
const resetForm = () => {
  clueFormRef.value.resetFields()
}

// 返回列表
const goBack = () => {
  router.push(`/missing/detail/${formData.missingId}`)
}
</script>

<style scoped>
.provide-clue-container {
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
  background-color: #f5f7fa;
  min-height: 100vh;
}

/* 主卡片样式 */
.detail-card {
  border-radius: 12px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
  overflow: hidden;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 20px;
  border-radius: 12px 12px 0 0;
}

.card-header h2 {
  margin: 0;
  font-size: 1.8rem;
  font-weight: 600;
}

/* 表单容器 */
.clue-form {
  margin-top: 20px;
  background-color: white;
  padding: 30px;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

.form-actions {
  margin-top: 30px;
  text-align: center;
}

.form-actions .el-button {
  min-width: 120px;
  margin: 0 10px;
  border-radius: 8px;
  padding: 10px 20px;
  font-weight: 500;
  transition: all 0.3s ease;
}

.form-actions .el-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

/* 失踪人员信息卡片样式 */
.missing-info-card {
  margin-bottom: 20px;
  border: none;
  border-radius: 12px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
  overflow: hidden;
  transition: all 0.3s ease;
}

.missing-info-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
}

.sub-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background-color: #f8f9fa;
  padding: 16px 20px;
  border-bottom: 1px solid #e9ecef;
}

.sub-header h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #333;
  display: flex;
  align-items: center;
  gap: 8px;
}

.status-tag {
  font-weight: 600;
}

.missing-info-content {
  padding: 20px;
  background-color: white;
}

.missing-info-main {
  display: flex;
  gap: 30px;
  align-items: flex-start;
  flex-wrap: wrap;
}

/* 图片容器 */
.image-wrapper {
  position: relative;
  width: 150px;
  height: 200px;
  flex-shrink: 0;
}

.missing-photo {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 12px;
  border: 2px solid #f0f0f0;
  transition: all 0.3s ease;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.missing-photo:hover {
  transform: scale(1.02);
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.15);
}

.image-placeholder {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 14px;
  font-weight: 500;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.placeholder-icon {
  font-size: 48px;
  margin-bottom: 8px;
  opacity: 0.8;
}

/* 信息网格布局 */
.missing-info-grid {
  flex: 1;
  min-width: 300px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.info-row {
  display: flex;
  gap: 20px;
  flex-wrap: wrap;
  align-items: flex-start;
}

.info-item {
  flex: 1;
  min-width: 200px;
  background-color: #f8f9fa;
  padding: 12px 16px;
  border-radius: 8px;
  transition: all 0.3s ease;
}

.info-item:hover {
  background-color: #e9ecef;
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

.info-item.full-width {
  flex: 100%;
  min-width: 100%;
}

.info-label {
  display: block;
  font-size: 12px;
  font-weight: 600;
  color: #666;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin-bottom: 6px;
}

.info-value {
  display: block;
  font-size: 14px;
  font-weight: 500;
  color: #333;
  line-height: 1.5;
}

/* 性别样式 */
.info-value.gender-male {
  color: #1e40af;
  font-weight: 600;
}

.info-value.gender-female {
  color: #9d174d;
  font-weight: 600;
}

/* 电话样式 */
.info-value.phone {
  color: #10b981;
  font-weight: 600;
}

/* 电话号码复制区域 */
.phone-wrapper {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  width: fit-content;
  transition: all 0.3s ease;
  padding: 4px 0;
}

.phone-wrapper:hover {
  transform: translateX(-2px);
}

.copy-icon {
  color: #6b7280;
  font-size: 16px;
  transition: color 0.2s ease;
}

.phone-wrapper:hover .copy-icon {
  color: #10b981;
}

.phone-wrapper:hover .info-value.phone {
  text-decoration: underline;
}

/* 无信息状态 */
.no-info {
  padding: 40px;
  text-align: center;
  background-color: #f8f9fa;
  border-radius: 12px;
}

/* 表单样式优化 */
.clue-form .el-form-item {
  margin-bottom: 24px;
}

.clue-form .el-form-item__label {
  font-weight: 500;
  color: #4b5563;
  font-size: 14px;
}

.clue-form .el-input__wrapper,
.clue-form .el-textarea__wrapper {
  border-radius: 8px;
  transition: all 0.3s ease;
}

.clue-form .el-input__wrapper:focus-within,
.clue-form .el-textarea__wrapper:focus-within {
  box-shadow: 0 0 0 2px rgba(102, 126, 234, 0.2);
  border-color: #667eea;
}

.clue-form .el-textarea {
  resize: vertical;
  min-height: 120px;
}

/* 表单标题样式 */
.clue-form h3 {
  margin: 30px 0 20px 0;
  font-size: 16px;
  font-weight: 600;
  color: #333;
  border-left: 4px solid #667eea;
  padding-left: 12px;
  display: flex;
  align-items: center;
  gap: 8px;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .provide-clue-container {
    padding: 10px;
  }

  .missing-info-main {
    flex-direction: column;
    align-items: center;
    text-align: center;
  }

  .image-wrapper {
    width: 120px;
    height: 160px;
  }

  .missing-info-grid {
    min-width: auto;
    width: 100%;
  }

  .info-row {
    flex-direction: column;
    gap: 12px;
  }

  .info-item {
    min-width: auto;
    width: 100%;
  }

  .form-actions {
    flex-direction: column;
    gap: 10px;
  }

  .form-actions .el-button {
    margin: 5px 0;
    width: 100%;
  }

  .clue-form {
    padding: 20px;
  }

  .card-header h2 {
    font-size: 1.5rem;
  }
}

/* 加载状态优化 */
.loading {
  padding: 30px;
  background-color: white;
  border-radius: 12px;
}

/* 输入框和文本域样式 */
textarea {
  width: 100%;
  resize: vertical;
  padding: 12px;
  border: 1px solid #dcdfe6;
  border-radius: 8px;
  font-size: 14px;
  line-height: 1.6;
  transition: all 0.3s ease;
}

textarea:focus {
  outline: none;
  border-color: #667eea;
  box-shadow: 0 0 0 2px rgba(102, 126, 234, 0.2);
}

/* 计数器样式 */
.clue-form :deep(.el-textarea__count) {
  font-size: 12px;
  color: #909399;
  margin-top: 8px;
  text-align: right;
}
</style>
