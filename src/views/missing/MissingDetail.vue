<template>
  <div class="missing-detail">
    <!-- 卡片添加阴影和圆角，增强层次感 -->
    <el-card class="detail-card">
      <template v-slot:header>
        <div class="header">
          <h2>失踪人员详情</h2>
          <!-- 可添加编号信息，增强专业性 -->
          <span v-if="detail.id" class="id-tag">编号: {{ detail.id }}</span>
        </div>
      </template>

      <!-- 加载状态优化：使用骨架屏风格的加载动画 -->
      <div v-if="loading" class="loading">
        <el-skeleton
          :rows="8"
          :width="['100%', '80%', '100%', '90%', '100%', '85%', '100%', '95%']"
        />
      </div>

      <!-- 详情内容 -->
      <div v-else class="detail-content">
        <el-row :gutter="20">
          <!-- 左侧图片：添加边框和悬浮效果 -->
          <el-col :xs="24" :sm="6" class="image-col">
            <div class="image-container">
              <el-image
                v-if="detail.avatar"
                :src="detail.avatar"
                fit="cover"
                class="avatar"
                lazy
                @error="handleImgError"
                alt="失踪人员头像"
              />
              <el-image
                v-else
                :src="'/api/images/missing/dd.jpg'"
                fit="cover"
                class="avatar"
                alt="失踪人员头像"
              />
              <!-- 图片角落添加标识 -->
              <span class="image-tag">失踪人员照片</span>
            </div>
          </el-col>

          <!-- 右侧信息：优化文字间距和行高 -->
          <el-col :xs="24" :sm="18" class="info-col">
            <el-descriptions :column="1" border class="info-descriptions">
              <el-descriptions-item label="姓名" class="info-item">{{
                detail.name || '未知'
              }}</el-descriptions-item>
              <el-descriptions-item label="性别" class="info-item">{{
                detail.gender === 'male' ? '男' : '女'
              }}</el-descriptions-item>
              <el-descriptions-item label="年龄" class="info-item">{{
                detail.age ? `${detail.age}岁` : '未知'
              }}</el-descriptions-item>
              <el-descriptions-item label="失踪时间" class="info-item">{{
                detail.missingTime || '未知'
              }}</el-descriptions-item>
              <el-descriptions-item label="失踪地点" class="info-item">{{
                detail.missingLocation || '未知'
              }}</el-descriptions-item>
              <el-descriptions-item label="体貌特征" class="info-item features-item">{{
                detail.features || '暂无描述'
              }}</el-descriptions-item>
              <el-descriptions-item label="联系人" class="info-item">{{
                detail.contactName || '未知'
              }}</el-descriptions-item>
              <!-- 联系电话：添加复制功能 -->
              <el-descriptions-item label="联系电话" class="info-item">
                <div class="phone-wrapper" @click="copyPhone(detail.contactPhone)">
                  <span class="phone-number">{{ detail.contactPhone || '未知' }}</span>
                  <el-icon class="copy-icon">
                    <CopyDocument v-if="!copied" />
                    <Check v-else />
                  </el-icon>
                </div>
              </el-descriptions-item>
            </el-descriptions>
          </el-col>
        </el-row>

        <!-- 操作按钮：优化间距和悬浮效果 -->
        <div class="actions">
          <el-button type="primary" class="action-btn" @click="provideClue">
            <InfoFilled class="btn-icon" /> 提供线索
          </el-button>
          <el-button class="action-btn" @click="goBack">
            <ArrowLeft class="btn-icon" /> 返回列表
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
import { CopyDocument, Check, InfoFilled, ArrowLeft } from '@element-plus/icons-vue'
// 引入API
import { getMissingDetail } from '@/api/missing'

const route = useRoute()
const router = useRouter()

// 详情数据
const detail = ref({})
const loading = ref(true)
const copied = ref(false) // 复制状态

// 图片加载失败处理
const handleImgError = (e) => {
  e.target.src = '/api/images/missing/dd.jpg' // 兜底图片
}

// 获取详情数据
const getDetail = async () => {
  try {
    loading.value = true
    const res = await getMissingDetail(route.params.id)
    if (res.code === 200) {
      detail.value = res.data || {}
    } else {
      ElMessage.error(res.msg || '获取详情失败')
    }
  } catch (error) {
    console.error('获取详情失败:', error)
    ElMessage.error('网络错误，无法获取详情')
  } finally {
    loading.value = false
  }
}

// 复制电话号码
const copyPhone = (phone) => {
  if (!phone || phone === '未知') {
    ElMessage.warning('暂无有效电话号码可复制')
    return
  }
  // 调用剪贴板API复制
  navigator.clipboard
    .writeText(phone)
    .then(() => {
      copied.value = true
      ElMessage.success('电话号码已复制')
      // 2秒后恢复复制图标
      setTimeout(() => (copied.value = false), 2000)
    })
    .catch(() => {
      ElMessage.error('复制失败，请手动复制')
    })
}

// 页面加载时获取数据
onMounted(() => {
  getDetail()
})

// 提供线索
const provideClue = () => {
  router.push(`/clue/provide/${detail.value.id}`)
}

// 返回列表
const goBack = () => {
  router.push('/missing/list')
}
</script>

<style scoped>
.missing-detail {
  padding: 20px;
  background-color: #f5f7fa; /* 页面背景色，与卡片区分 */
  min-height: 100vh;
}

/* 卡片美化 */
.detail-card {
  border-radius: 12px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08); /* 柔和阴影 */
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

/* 左侧图片区域 */
.image-col {
  display: flex;
  justify-content: center;
  padding: 10px 0;
}

.image-container {
  position: relative;
  width: 100%;
  max-width: 280px;
}

.avatar {
  width: 100%;
  height: 320px;
  border-radius: 8px;
  border: 1px solid #e5e7eb;
  transition: transform 0.3s ease;
}

.avatar:hover {
  transform: scale(1.02); /* 悬浮放大效果 */
}

.image-tag {
  position: absolute;
  top: 10px;
  left: 10px;
  background-color: rgba(236, 72, 72, 0.9);
  color: white;
  font-size: 12px;
  padding: 2px 8px;
  border-radius: 4px;
}

/* 右侧信息区域 */
.info-col {
  padding: 10px 0;
}

.info-descriptions {
  background-color: white;
  border-radius: 8px;
}

/* 描述项样式优化 */
.info-item {
  padding: 14px 16px !important; /* 增大内边距 */
}

.info-item .el-descriptions__label {
  font-weight: 500;
  color: #4b5563; /* 标签文字颜色加深 */
  width: 100px; /* 固定标签宽度，对齐更整齐 */
}

.info-item .el-descriptions__content {
  color: #111827;
  line-height: 1.6; /* 增加行高，提升可读性 */
}

/* 体貌特征项单独优化（可能内容较长） */
.features-item .el-descriptions__content {
  white-space: pre-line; /* 支持换行 */
}

/* 电话号码复制区域 */
.phone-wrapper {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  width: fit-content;
}

.phone-number {
  color: #2563eb; /* 电话号蓝色突出 */
  font-weight: 500;
}

.copy-icon {
  color: #6b7280;
  font-size: 16px;
  transition: color 0.2s;
}

.phone-wrapper:hover .copy-icon {
  color: #2563eb; /* 悬浮时图标变色 */
}

/* 操作按钮区域 */
.actions {
  margin-top: 24px;
  display: flex;
  gap: 16px;
  padding: 10px 0;
}

.action-btn {
  padding: 8px 20px;
  border-radius: 6px;
  transition: all 0.2s;
}

.action-btn:hover {
  transform: translateY(-2px); /* 悬浮上移效果 */
}

.btn-icon {
  margin-right: 6px;
  font-size: 16px;
}

/* 响应式调整 */
@media (max-width: 768px) {
  .missing-detail {
    padding: 10px;
  }

  .header {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }

  .avatar {
    height: 260px;
  }

  .actions {
    flex-direction: column;
  }

  .action-btn {
    width: 100%;
  }
}
</style>
