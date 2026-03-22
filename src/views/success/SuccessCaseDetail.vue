<template>
  <div class="success-case-detail">
    <!-- 卡片添加阴影和圆角，增强层次感 -->
    <el-card class="detail-card">
      <template v-slot:header>
        <div class="header">
          <h2>成功案例详情</h2>
          <!-- 可添加编号信息，增强专业性 -->
          <span v-if="caseDetail.id" class="id-tag">案例编号: {{ caseDetail.id }}</span>
        </div>
      </template>

      <!-- 加载状态优化：使用骨架屏风格的加载动画 -->
      <div v-if="loading" class="loading">
        <el-skeleton
          :rows="12"
          :width="[
            '100%',
            '80%',
            '100%',
            '90%',
            '100%',
            '85%',
            '100%',
            '95%',
            '100%',
            '90%',
            '100%',
            '85%',
          ]"
        />
      </div>

      <!-- 详情内容 -->
      <div v-else class="detail-content">
        <!-- 案例标题和日期 -->
        <div class="case-header">
          <h1 class="case-title">{{ caseDetail.title }}</h1>
          <div class="case-meta">
            <span class="case-date">{{ formatDate(caseDetail.date) }}</span>
            <span class="case-category">{{ getCategoryText(caseDetail.category) }}</span>
          </div>
        </div>

        <!-- 案例图片 -->
        <div class="case-images" v-if="caseDetail.imageUrl">
          <el-image
            :src="caseDetail.imageUrl"
            fit="cover"
            class="case-image"
            lazy
            @error="handleImgError"
            alt="案例图片"
          />
        </div>

        <!-- 失踪时长 -->
        <div class="duration-section" v-if="caseDetail.duration">
          <el-tag type="success" size="large">失踪时长: {{ caseDetail.duration }}</el-tag>
        </div>

        <!-- 详细内容 -->
        <div class="case-content">
          <h3>寻回故事</h3>
          <div class="content-text" v-html="caseDetail.description"></div>
        </div>

        <!-- 案例统计信息 -->
        <div class="case-stats">
          <h3>案例信息</h3>
          <el-descriptions column="2" border class="stats-info">
            <el-descriptions-item label="案例编号">{{ caseDetail.id }}</el-descriptions-item>
            <el-descriptions-item label="发布时间">{{
              formatDate(caseDetail.date)
            }}</el-descriptions-item>
            <el-descriptions-item label="分类">{{
              getCategoryText(caseDetail.category)
            }}</el-descriptions-item>
            <el-descriptions-item label="失踪时长">{{
              caseDetail.duration || '未知'
            }}</el-descriptions-item>
            <el-descriptions-item label="寻回时间">{{
              formatDate(caseDetail.foundTime)
            }}</el-descriptions-item>
            <el-descriptions-item label="案例状态">已发布</el-descriptions-item>
          </el-descriptions>
        </div>

        <!-- 操作按钮 -->
        <div class="actions">
          <el-button class="action-btn" @click="goBack">
            <ArrowLeft class="btn-icon" /> 返回案例列表
          </el-button>
          <el-button type="primary" class="action-btn" @click="shareCase">
            <Share class="btn-icon" /> 分享案例
          </el-button>
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
// 引入Element图标
import { ArrowLeft, Share } from '@element-plus/icons-vue'
// 引入API
import { getSuccessStoryDetail } from '@/api/missing'

const route = useRoute()
const router = useRouter()

// 详情数据
const caseDetail = ref({})
const loading = ref(true)

// 图片加载失败处理
const handleImgError = (e) => {
  e.target.src = 'https://picsum.photos/800/400' // 兜底图片
}

// 获取详情数据
const getDetail = async () => {
  try {
    loading.value = true
    const res = await getSuccessStoryDetail(route.params.id)
    if (res.code === 200) {
      const storyData = res.data || {}
      // 构建案例详情数据
      caseDetail.value = {
        id: storyData.id,
        title: storyData.title || '成功寻回',
        date: storyData.publishTime,
        description: storyData.content || '暂无详细的寻回故事描述',
        imageUrl: storyData.imageUrl || '',
        category: 'other', // 默认分类，后续可根据需要从关联数据中获取
        duration: storyData.durationDays || '未知',
        personId: storyData.missingPersonId,
        personName: '', // 后续可从关联的missing_person数据中获取
        personAge: '',
        personGender: '',
        missingTime: '', // 后续可从关联的missing_person数据中获取
        foundTime: storyData.publishTime,
      }
    } else {
      ElMessage.error(res.msg || '获取案例详情失败')
    }
  } catch (error) {
    console.error('获取案例详情失败:', error)
    ElMessage.error('网络错误，无法获取案例详情')
  } finally {
    loading.value = false
  }
}

// 计算失踪时长
const calculateDuration = (missingTime, foundTime) => {
  if (!missingTime || !foundTime) return '未知'

  const missingDate = new Date(missingTime)
  const foundDate = new Date(foundTime)
  const diffTime = Math.abs(foundDate - missingDate)

  // 计算不同时间单位
  const diffSeconds = Math.floor(diffTime / 1000)
  const diffMinutes = Math.floor(diffSeconds / 60)
  const diffHours = Math.floor(diffMinutes / 60)
  const diffDays = Math.floor(diffHours / 24)
  const diffMonths = Math.floor(diffDays / 30)
  const diffYears = Math.floor(diffDays / 365)

  if (diffYears > 0) return `${diffYears}年`
  if (diffMonths > 0) return `${diffMonths}个月`
  if (diffDays > 0) return `${diffDays}天`
  if (diffHours > 0) return `${diffHours}小时`
  if (diffMinutes > 0) return `${diffMinutes}分钟`
  return '当天'
}

// 格式化日期
const formatDate = (dateString) => {
  if (!dateString) return ''
  const targetDate = new Date(dateString)
  return targetDate.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

// 获取分类文本
const getCategoryText = (category) => {
  const categoryMap = {
    child: '儿童寻回',
    elderly: '老人寻回',
    other: '其他案例',
  }
  return categoryMap[category] || '未知类别'
}

// 分享案例
const shareCase = () => {
  // 这里可以实现分享功能，例如复制链接或调用分享API
  const shareUrl = window.location.href
  navigator.clipboard
    .writeText(shareUrl)
    .then(() => {
      ElMessage.success('案例链接已复制到剪贴板')
    })
    .catch(() => {
      ElMessage.error('复制失败，请手动复制链接')
    })
}

// 返回案例列表
const goBack = () => {
  router.push('/success-cases')
}

// 页面加载时获取数据
onMounted(() => {
  getDetail()
})
</script>

<style scoped>
.success-case-detail {
  padding: 20px;
  background-color: #f5f7fa;
  min-height: 100vh;
}

/* 卡片美化 */
.detail-card {
  border-radius: 12px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
  overflow: hidden;
}

/* 标题栏样式 */
.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.header h2 {
  margin: 0;
  color: #1f2329;
  font-weight: 600;
}

.id-tag {
  font-size: 14px;
  color: #6b7280;
  background-color: #f3f4f6;
  padding: 4px 10px;
  border-radius: 12px;
}

/* 加载状态样式 */
.loading {
  padding: 30px 20px;
}

/* 详情内容容器 */
.detail-content {
  padding-top: 10px;
}

/* 案例标题和日期 */
.case-header {
  text-align: center;
  margin-bottom: 30px;
}

.case-title {
  font-size: 2rem;
  color: #1f2329;
  margin-bottom: 10px;
  font-weight: 700;
}

.case-meta {
  display: flex;
  justify-content: center;
  gap: 20px;
  color: #6b7280;
  font-size: 14px;
}

.case-category {
  background-color: #f0f7f0;
  color: #42b983;
  padding: 2px 8px;
  border-radius: 4px;
}

/* 案例图片 */
.case-images {
  margin-bottom: 20px;
  text-align: center;
}

.case-image {
  max-width: 100%;
  height: 400px;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

/* 失踪时长 */
.duration-section {
  margin-bottom: 20px;
  padding: 10px 0;
}

/* 详细内容 */
.case-content {
  margin-bottom: 30px;
}

.case-content h3 {
  color: #1f2329;
  margin-bottom: 15px;
  font-weight: 600;
  font-size: 1.3rem;
}

.content-text {
  line-height: 1.8;
  color: #374151;
  font-size: 16px;
  white-space: pre-wrap;
}

/* 案例统计信息 */
.case-stats {
  margin-bottom: 30px;
}

.case-stats h3 {
  color: #1f2329;
  margin-bottom: 15px;
  font-weight: 600;
  font-size: 1.3rem;
}

.stats-info {
  background-color: white;
  border-radius: 8px;
}

.stats-info .el-descriptions__label {
  font-weight: 500;
  color: #4b5563;
  width: 120px;
}

.stats-info .el-descriptions__content {
  color: #111827;
  line-height: 1.6;
}

/* 操作按钮区域 */
.actions {
  display: flex;
  gap: 16px;
  padding: 10px 0;
  justify-content: center;
}

.action-btn {
  padding: 8px 24px;
  border-radius: 6px;
  transition: all 0.2s;
  min-width: 150px;
}

.action-btn:hover {
  transform: translateY(-2px);
}

.btn-icon {
  margin-right: 8px;
  font-size: 16px;
}

/* 响应式调整 */
@media (max-width: 768px) {
  .success-case-detail {
    padding: 10px;
  }

  .header {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }

  .case-title {
    font-size: 1.5rem;
  }

  .case-meta {
    flex-direction: column;
    gap: 5px;
    align-items: center;
  }

  .case-image {
    height: 250px;
  }

  .actions {
    flex-direction: column;
  }

  .action-btn {
    width: 100%;
  }
}
</style>
