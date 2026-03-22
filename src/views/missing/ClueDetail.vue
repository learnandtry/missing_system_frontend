<template>
  <div class="clue-detail-container">
    <el-card v-loading="loading">
      <template #header>
        <div class="card-header">
          <h2>线索详情</h2>
          <el-button type="primary" @click="goBack">返回</el-button>
        </div>
      </template>

      <div v-if="clueInfo" class="clue-content">
        <!-- 线索基本信息 -->
        <el-card class="info-card">
          <template #header>
            <h3>线索基本信息</h3>
          </template>
          <div class="info-item">
            <span class="label">线索ID：</span>
            <span class="value">{{ clueInfo.id }}</span>
          </div>
          <div class="info-item">
            <span class="label">提交时间：</span>
            <span class="value">{{ clueInfo.createTime }}</span>
          </div>
          <div class="info-item">
            <span class="label">线索状态：</span>
            <el-tag :type="getStatusTagType(clueInfo.status)">
              {{ getStatusText(clueInfo.status) }}
            </el-tag>
          </div>
          <div class="info-item">
            <span class="label">处理意见：</span>
            <span class="value">{{ clueInfo.handleOpinion || '暂无处理意见' }}</span>
          </div>
        </el-card>

        <!-- 线索内容 -->
        <el-card class="content-card">
          <template #header>
            <h3>线索内容</h3>
          </template>
          <div class="clue-text">
            {{ clueInfo.content }}
          </div>
        </el-card>

        <!-- 线索图片 -->
        <el-card v-if="clueInfo.imageUrls && clueInfo.imageUrls.length > 0" class="image-card">
          <template #header>
            <h3>线索图片</h3>
          </template>
          <div class="image-list">
            <el-image
              v-for="(url, index) in clueInfo.imageUrls"
              :key="index"
              :src="url"
              :preview-src-list="clueInfo.imageUrls"
              fit="cover"
              class="clue-image"
            ></el-image>
          </div>
        </el-card>

        <!-- 关联失踪人员信息 -->
        <el-card class="missing-info-card">
          <template #header>
            <h3>关联失踪人员信息</h3>
          </template>
          <div class="missing-info">
            <div v-if="missingInfo" class="missing-content">
              <div class="missing-main">
                <img
                  v-if="missingInfo.avatar"
                  :src="missingInfo.avatar"
                  alt="失踪人员照片"
                  class="missing-photo"
                />
                <div class="missing-text">
                  <h4>
                    {{ missingInfo.name }} <span class="age">({{ missingInfo.age }}岁)</span>
                  </h4>
                  <p class="gender">性别：{{ missingInfo.gender === 'male' ? '男' : '女' }}</p>
                  <p class="missing-time">失踪时间：{{ missingInfo.missingTime }}</p>
                  <p class="missing-place">失踪地点：{{ missingInfo.missingLocation }}</p>
                  <p class="description">体貌特征：{{ missingInfo.features || '暂无描述' }}</p>
                  <p class="contact-name">联系人：{{ missingInfo.contactName || '未知' }}</p>
                  <p class="contact-phone">联系电话：{{ missingInfo.contactPhone || '未知' }}</p>
                </div>
              </div>
            </div>
            <div v-else class="no-missing-info">
              <p>未找到关联的失踪人员信息</p>
            </div>
          </div>
        </el-card>

        <!-- 联系方式 -->
        <el-card class="contact-card">
          <template #header>
            <h3>联系方式</h3>
          </template>
          <div class="contact-info">
            <div class="info-item">
              <span class="label">联系人：</span>
              <span class="value">{{ clueInfo.contactName }}</span>
            </div>
            <div class="info-item">
              <span class="label">联系电话：</span>
              <span class="value">{{ clueInfo.contactPhone }}</span>
            </div>
          </div>
        </el-card>
      </div>

      <div v-else class="no-clue-info">
        <el-empty description="未找到线索信息"></el-empty>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { getClueDetail } from '@/api/clue'
import { getMissingDetail } from '@/api/missing'

// 路由实例
const router = useRouter()
const route = useRoute()

// 状态管理
const loading = ref(true)
const clueInfo = ref(null)
const missingInfo = ref(null)

// 获取线索详情
const fetchClueDetail = async () => {
  try {
    const clueId = route.params.id
    if (!clueId) {
      ElMessage.error('线索ID不能为空')
      return
    }
    loading.value = true
    const res = await getClueDetail(clueId)
    if (res.code === 200) {
      clueInfo.value = res.data
      // 获取关联的失踪人员信息
      if (res.data.missingId) {
        fetchMissingDetail(res.data.missingId)
      }
    } else {
      ElMessage.error(res.msg || '获取线索详情失败')
    }
  } catch (error) {
    console.error('获取线索详情失败', error)
    ElMessage.error('获取线索详情失败，请稍后重试')
  } finally {
    loading.value = false
  }
}

// 获取失踪人员详情
const fetchMissingDetail = async (missingId) => {
  try {
    const res = await getMissingDetail(missingId)
    if (res.code === 200) {
      missingInfo.value = res.data
    }
  } catch (error) {
    console.error('获取失踪人员详情失败', error)
  }
}

// 返回上一页
const goBack = () => {
  router.back()
}

// 格式化状态文本
const getStatusText = (status) => {
  switch (status) {
    case 0:
      return '待处理'
    case 1:
      return '已核实'
    case 2:
      return '无效线索'
    default:
      return '未知状态'
  }
}

// 格式化状态标签类型
const getStatusTagType = (status) => {
  switch (status) {
    case 0:
      return 'info'
    case 1:
      return 'success'
    case 2:
      return 'danger'
    default:
      return ''
  }
}

// 页面初始化
onMounted(() => {
  fetchClueDetail()
})
</script>

<style scoped>
.clue-detail-container {
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.clue-content {
  margin-top: 20px;
}

.info-card,
.content-card,
.image-card,
.missing-info-card,
.contact-card {
  margin-bottom: 20px;
  border-radius: 8px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
}

.info-card h3,
.content-card h3,
.image-card h3,
.missing-info-card h3,
.contact-card h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #333;
}

.info-item {
  display: flex;
  margin-bottom: 15px;
  align-items: center;
}

.info-item:last-child {
  margin-bottom: 0;
}

.label {
  display: inline-block;
  width: 120px;
  font-weight: 600;
  color: #666;
  margin-right: 10px;
}

.value {
  color: #333;
}

.clue-text {
  font-size: 16px;
  line-height: 1.8;
  color: #333;
  white-space: pre-wrap;
  word-break: break-word;
  padding: 10px 0;
}

.image-list {
  display: flex;
  gap: 15px;
  flex-wrap: wrap;
  margin-top: 15px;
}

.clue-image {
  width: 200px;
  height: 200px;
  object-fit: cover;
  border-radius: 8px;
  cursor: pointer;
  transition: transform 0.3s ease;
}

.clue-image:hover {
  transform: scale(1.05);
}

.missing-main {
  display: flex;
  gap: 20px;
  align-items: flex-start;
  flex-wrap: wrap;
}

.missing-photo {
  width: 150px;
  height: 200px;
  object-fit: cover;
  border-radius: 8px;
  border: 2px solid #f0f0f0;
}

.missing-text {
  flex: 1;
  min-width: 300px;
}

.missing-text h4 {
  margin: 0 0 15px 0;
  font-size: 18px;
  font-weight: 600;
  color: #333;
}

.missing-text p {
  margin: 8px 0;
  color: #666;
  font-size: 14px;
}

.age {
  font-size: 14px;
  color: #666;
  font-weight: normal;
}

.no-clue-info,
.no-missing-info {
  text-align: center;
  padding: 50px 0;
  color: #999;
}

.contact-info {
  margin-top: 15px;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .clue-detail-container {
    padding: 10px;
  }

  .card-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;
  }

  .missing-main {
    flex-direction: column;
    align-items: center;
    text-align: center;
  }

  .missing-text {
    min-width: auto;
  }

  .image-list {
    justify-content: center;
  }

  .clue-image {
    width: 150px;
    height: 150px;
  }
}
</style>
