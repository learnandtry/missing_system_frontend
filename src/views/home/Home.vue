<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { getMissingList, getSuccessStories, getAllSuccessStories } from '@/api/missing'
import { getStatistics } from '@/api/user'
import { ElMessage } from 'element-plus'

const router = useRouter()

// 响应式数据
const carouselItems = ref([])
const latestItems = ref([])
const successCases = ref([])
const reunionCount = ref(237)
const clueCount = ref(125683)
const currentPage = ref(1)
const pageSize = ref(12)
const totalLatest = ref(0)

// 分页处理
const currentPageItems = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  const end = start + pageSize.value
  return latestItems.value.slice(start, end)
})

// 获取轮播图数据（最新发布的前9个）
const fetchCarouselItems = async () => {
  try {
    const res = await getMissingList({
      page: 1,
      size: 9,
      sortBy: 'createTime',
      sortOrder: 'desc',
    })

    if (res.code === 200) {
      // 确保只取前9个数据
      const items = res.data.list.slice(0, 9).map((item) => {
        // 从localStorage获取已保存的助力次数
        const savedHelpCount = localStorage.getItem(`helpCount_${item.id}`)
        const helpCount = savedHelpCount ? parseInt(savedHelpCount, 10) : 0

        return {
          id: item.id,
          img:
            item.imageUrls && item.imageUrls.length > 0
              ? item.imageUrls[0]
              : '/api/images/missing/dd.jpg',
          title: `${item.name}`,
          name: item.name,
          age: item.age || '未知',
          gender: item.gender === 'male' ? '男' : '女',
          missingDate: item.missingTime,
          missingPlace: item.missingLocation,
          features: item.features || '暂无描述',
          helpCount: helpCount, // 使用localStorage中的数据
        }
      })
      carouselItems.value = items
    }
  } catch (error) {
    console.error('获取轮播数据失败:', error)
    ElMessage.error('获取轮播数据失败')
  }
}

// 获取最新发布数据
const fetchLatestItems = async () => {
  try {
    const res = await getMissingList({
      page: currentPage.value,
      size: pageSize.value,
      sortBy: 'createTime',
      sortOrder: 'desc',
    })

    if (res.code === 200) {
      latestItems.value = res.data.list.map((item, index) => {
        // 从localStorage获取已保存的助力次数
        const savedHelpCount = localStorage.getItem(`helpCount_${item.id}`)
        const helpCount = savedHelpCount ? parseInt(savedHelpCount, 10) : 0

        return {
          id: item.id,
          img:
            item.imageUrls && item.imageUrls.length > 0
              ? item.imageUrls[0]
              : '/api/images/missing/dd.jpg',
          title: `${item.name}`,
          age: item.age || '未知',
          gender: item.gender,
          missingPlace: item.missingLocation,
          missingDate: item.missingTime,
          features: item.features || '暂无描述',
          createTime: item.createTime,
          helpCount: helpCount, // 使用localStorage中的数据
        }
      })
      totalLatest.value = res.data.total
    }
  } catch (error) {
    console.error('获取最新发布数据失败:', error)
    ElMessage.error('获取最新发布数据失败')
  }
}

// 处理图片加载错误
const handleImgError = (e) => {
  e.target.src = '/api/images/missing/dd.jpg'
}

// 格式化日期 - 根据日期远近显示不同精度
const formatDate = (date) => {
  if (!date) return '未知'

  const targetDate = new Date(date)
  const now = new Date()
  const diffTime = Math.abs(now - targetDate)
  const diffYears = diffTime / (1000 * 60 * 60 * 24 * 365)

  // 最近1年以内：显示完整年月日
  if (diffYears < 1) {
    return targetDate.toLocaleDateString('zh-CN')
  }
  // 1-10年：显示年月
  else if (diffYears < 10) {
    return targetDate.toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit' })
  }
  // 10年以上：只显示年份
  else {
    return targetDate.getFullYear() + '年'
  }
}

// 格式化地点
const formatLocation = (location) => {
  if (!location) return '未知地点'
  if (location.length > 6) {
    return location.substring(0, 6) + '...'
  }
  return location
}

// 截断文本
const truncateText = (text, length) => {
  if (text.length <= length) return text
  return text.substring(0, length) + '...'
}

// 计算天数
const calculateDays = (missingDate, foundDate) => {
  if (!missingDate || !foundDate) return 'N'
  const missing = new Date(missingDate)
  const found = new Date(foundDate)
  const diffTime = Math.abs(found - missing)
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
  return diffDays
}

// 跳转到详情页
const goToDetail = (id) => {
  router.push(`/missing/detail/${id}`)
}

// 处理分页变化
const handleCurrentChange = (page) => {
  currentPage.value = page
  fetchLatestItems()
}

// 处理转发功能
const handleShare = (id) => {
  // 增加助力次数
  const item = carouselItems.value.find((item) => item.id === id)
  if (item) {
    item.helpCount = (item.helpCount || 0) + 1
    // 将助力次数保存到localStorage，实现持久化
    localStorage.setItem(`helpCount_${id}`, item.helpCount.toString())
  }

  const shareUrl = `${window.location.origin}/missing/detail/${id}`

  // 检查浏览器是否支持 Web Share API
  if (navigator.share) {
    // 使用 Web Share API 实现真正的分享功能
    navigator
      .share({
        title: '帮助寻找失踪人员',
        text: '请帮忙转发寻找失踪人员的信息',
        url: shareUrl,
      })
      .then(() => {
        ElMessage.success('分享成功')
      })
      .catch((err) => {
        console.error('分享失败:', err)
        // 如果分享取消或失败，回退到复制链接
        copyToClipboard(shareUrl)
      })
  } else {
    // 不支持 Web Share API 时，回退到复制链接
    copyToClipboard(shareUrl)
  }
}

// 复制链接到剪贴板的辅助函数
const copyToClipboard = (url) => {
  navigator.clipboard
    .writeText(url)
    .then(() => {
      ElMessage.success('链接已复制到剪贴板')
    })
    .catch((err) => {
      console.error('复制失败:', err)
      ElMessage.error('复制链接失败')
    })
}

// 获取成功案例数据
const fetchSuccessCases = async () => {
  try {
    // 使用getAllSuccessStories接口获取完整的成功案例数据，确保获取到足够的案例
    const res = await getAllSuccessStories({
      page: 1,
      size: 10, // 获取10个案例，确保有足够的数据显示6个
    })
    if (res.code === 200) {
      const stories = res.data.records || []
      successCases.value = stories.map((story) => {
        // 处理成功案例数据，简化数据结构
        return {
          id: story.id,
          name: story.title || '未知姓名',
          age: story.age || '未知',
          photoUrl: story.imageUrl || '/api/images/missing/dd.jpg',
          missingDate: story.publishTime,
          foundDate: story.publishTime,
          durationDays: story.durationDays || 30,
          successStory: story.content || '这是一个温暖的团圆故事',
        }
      })
    }
  } catch (error) {
    console.error('获取成功案例数据失败:', error)
    successCases.value = []
  }
}

// 获取统计数据
const fetchStats = async () => {
  try {
    const res = await getStatistics()
    if (res.code === 200) {
      clueCount.value = res.data.totalClueCount || 0
      // 同时更新团圆家庭数量，确保数据一致
      reunionCount.value = res.data.reunionCount || 0
    }
  } catch (error) {
    console.error('获取统计数据失败:', error)
    clueCount.value = 0
  }
}

// 组件挂载时获取数据
onMounted(async () => {
  fetchCarouselItems()
  fetchLatestItems()
  await fetchSuccessCases()
  fetchStats()
})
</script>

<template>
  <div class="home-container">
    <!-- 英雄区域 - 轮播图 -->
    <div class="hero-section">
      <div class="hero-content">
        <div class="hero-text">
          <h1 class="hero-title">帮助寻亲，点亮希望</h1>
          <p class="hero-subtitle">每一个失踪人员的背后，都有一个等待团圆的家庭</p>
        </div>

        <!-- 轮播图 -->
        <div class="carousel-section">
          <el-carousel
            v-if="carouselItems.length > 0"
            height="400px"
            class="home-carousel"
            indicator-position="outside"
          >
            <el-carousel-item v-for="item in carouselItems" :key="item.id">
              <div class="carousel-item" @click="goToDetail(item.id)">
                <div class="carousel-image-wrapper">
                  <img
                    v-lazy="item.img"
                    class="carousel-image"
                    :alt="`失踪人员${item.name}照片`"
                    @error="handleImgError"
                  />
                  <div class="image-overlay"></div>
                </div>
                <div class="carousel-info">
                  <h3 class="info-title">{{ item.title }}</h3>
                  <div class="info-details">
                    <div class="info-row">
                      <span class="info-label">年龄：</span>
                      <span class="info-value">{{ item.age || '未知' }}岁</span>
                    </div>
                    <div class="info-row">
                      <span class="info-label">性别：</span>
                      <span class="info-value gender-tag" :class="item.gender">{{
                        item.gender || '未知'
                      }}</span>
                    </div>
                    <div class="info-row">
                      <span class="info-label">失踪日期：</span>
                      <span class="info-value">{{ formatDate(item.missingDate) }}</span>
                    </div>
                    <div class="info-row">
                      <span class="info-label">失踪地点：</span>
                      <span class="info-value">{{ item.missingPlace || '未知' }}</span>
                    </div>
                    <div class="info-row features">
                      <span class="info-label">特征描述：</span>
                      <span class="info-value features-text">{{
                        item.features || '暂无描述'
                      }}</span>
                    </div>
                  </div>
                  <div class="info-actions">
                    <span class="help-count"
                      >已获得 {{ (item.helpCount || 0).toLocaleString() }} 次助力传播</span
                    >
                    <el-button type="primary" @click.stop="handleShare(item.id)"
                      >点击转发</el-button
                    >
                  </div>
                </div>
              </div>
            </el-carousel-item>
          </el-carousel>

          <div v-else class="empty-carousel">
            <el-empty description="暂无轮播数据" />
          </div>
        </div>
      </div>
    </div>

    <!-- 统计数据区域 -->
    <div class="stats-section">
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-icon">🏠</div>
          <div class="stat-content">
            <div class="stat-number">{{ reunionCount }}</div>
            <div class="stat-label">成功团聚家庭</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon">🔍</div>
          <div class="stat-content">
            <div class="stat-number">{{ clueCount }}</div>
            <div class="stat-label">累计线索</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon">👥</div>
          <div class="stat-content">
            <div class="stat-number">专业团队</div>
            <div class="stat-label">高效服务</div>
          </div>
        </div>
      </div>
    </div>

    <!-- 主要内容区域 -->
    <div class="main-content">
      <!-- 最新发布 -->
      <div class="content-section">
        <div class="section-header">
          <h2 class="section-title">最新发布</h2>
          <span class="section-subtitle">近期发布的寻人信息</span>
        </div>

        <div v-if="latestItems.length > 0">
          <el-row :gutter="20">
            <el-col
              :xs="12"
              :sm="8"
              :md="6"
              :lg="4"
              v-for="item in currentPageItems"
              :key="item.id"
            >
              <div class="missing-person-card" @click="goToDetail(item.id)">
                <div class="card-image-wrapper">
                  <img
                    v-lazy="item.img"
                    class="card-image"
                    :alt="`失踪人员${item.title}照片`"
                    @error="handleImgError"
                  />
                  <div class="image-overlay"></div>
                </div>
                <div class="card-content">
                  <h3 class="card-title">{{ item.title }}</h3>
                  <div class="card-details">
                    <div class="detail-item">
                      <i class="el-icon-user"></i>
                      <span>{{ item.age || '未知' }}岁</span>
                      <span class="gender-tag" :class="item.gender">{{
                        item.gender === 'male' ? '男' : '女'
                      }}</span>
                    </div>
                    <div class="detail-item">
                      <i class="el-icon-location"></i>
                      <span class="location-text">{{ item.missingPlace || '未知地点' }}</span>
                    </div>
                    <div class="detail-item">
                      <i class="el-icon-date"></i>
                      <span>失踪：{{ formatDate(item.missingDate) }}</span>
                    </div>
                    <div class="detail-item features">
                      <i class="el-icon-info"></i>
                      <span class="features-text">{{
                        item.features
                          ? item.features.length > 20
                            ? item.features.substring(0, 20) + '...'
                            : item.features
                          : '暂无描述'
                      }}</span>
                    </div>
                  </div>
                </div>
              </div>
            </el-col>
          </el-row>

          <div class="pagination-container">
            <el-pagination
              @current-change="handleCurrentChange"
              :current-page="currentPage"
              :page-size="pageSize"
              layout="total, prev, pager, next"
              :total="totalLatest"
            ></el-pagination>
          </div>

          <div class="view-more-container">
            <el-button type="text" @click="$router.push('/missing/list')" class="view-more-btn">
              查看更多 <i class="el-icon-arrow-right"></i>
            </el-button>
          </div>
        </div>

        <div v-else class="empty-latest">
          <el-empty description="暂无最新发布" />
        </div>
      </div>

      <!-- 成功案例 -->
      <div class="content-section">
        <div class="section-header">
          <h2 class="section-title">成功案例</h2>
          <span class="section-subtitle">近期成功找到家人的失踪人员</span>
        </div>

        <div v-if="successCases.length > 0">
          <el-row :gutter="20">
            <el-col
              :xs="24"
              :sm="12"
              :md="8"
              v-for="item in successCases.slice(0, 6)"
              :key="item.id"
            >
              <div class="success-story-card" @click="$router.push('/success-cases')">
                <div class="success-badge">
                  <i class="el-icon-check"></i>
                  <span>已团圆</span>
                </div>
                <div class="success-content">
                  <div class="user-avatar-wrapper">
                    <img
                      v-lazy="item.photoUrl || '/api/images/missing/dd.jpg'"
                      class="user-avatar-large"
                      :alt="`${item.name}照片`"
                      @error="handleImgError"
                    />
                    <div class="avatar-frame"></div>
                  </div>
                  <div class="user-info-detail">
                    <h3 class="user-name">{{ item.name }}</h3>
                    <p class="user-age">失踪时 {{ item.age || '未知' }} 岁</p>
                  </div>
                </div>
                <div class="reunion-info">
                  <div class="info-item">
                    <span class="info-label">失踪日期</span>
                    <span class="info-value">{{ formatDate(item.missingDate) || '未知' }}</span>
                  </div>
                  <div class="info-item">
                    <span class="info-label">团圆日期</span>
                    <span class="info-value">{{ formatDate(item.foundDate) || '未知' }}</span>
                  </div>
                </div>
                <div class="success-message">
                  <p class="story-preview">
                    {{ truncateText(item.successStory || '这是一个温暖的团圆故事', 40) }}
                  </p>
                </div>
                <div class="days-to-reunion">
                  <span class="days-count">{{ item.durationDays }}</span>
                  <span class="days-label">天后团圆</span>
                </div>
              </div>
            </el-col>
          </el-row>

          <div class="view-more-container">
            <el-button type="text" @click="$router.push('/success-cases')" class="view-more-btn">
              查看更多 <i class="el-icon-arrow-right"></i>
            </el-button>
          </div>
        </div>

        <div v-else class="empty-success">
          <el-empty description="暂无成功案例">
            <el-button type="primary" @click="$router.push('/success-cases')"
              >查看更多成功案例</el-button
            >
          </el-empty>
        </div>
      </div>

      <!-- 快速操作区域 -->
      <div class="quick-actions">
        <div class="action-card">
          <div class="action-icon">📝</div>
          <h3>发布寻人信息</h3>
          <p>如果您有亲人失踪，可以在此发布寻人信息</p>
          <el-button type="primary" @click="$router.push('/missing/publish')">立即发布</el-button>
        </div>
        <div class="action-card">
          <div class="action-icon">🔍</div>
          <h3>查看所有案例</h3>
          <p>浏览平台上的所有失踪人员信息</p>
          <el-button @click="$router.push('/missing/list')">查看全部</el-button>
        </div>
        <div class="action-card">
          <div class="action-icon">💬</div>
          <h3>留言板</h3>
          <p>与其他用户交流寻人经验</p>
          <el-button @click="$router.push('/board')">进入留言板</el-button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.home-container {
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 20px;
}

/* 英雄区域 */
.hero-section {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 12px;
  margin: 20px 0 40px;
  padding: 40px;
  color: white;
}

.hero-content {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  flex-wrap: wrap;
}

.hero-text {
  flex: 1;
  min-width: 300px;
}

.hero-title {
  font-size: 2.5rem;
  font-weight: 700;
  margin-bottom: 16px;
  line-height: 1.2;
  word-break: break-word;
}

.hero-subtitle {
  font-size: 1.1rem;
  margin-bottom: 30px;
  opacity: 0.9;
  line-height: 1.6;
  word-break: break-word;
}

.hero-button {
  font-size: 1.1rem;
  padding: 12px 32px;
  border-radius: 8px;
}

.carousel-section {
  flex: 1;
  min-width: 300px;
  max-width: 100%; /* 允许轮播图区域占据全部可用宽度 */
}

.home-carousel {
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.15);
}

.empty-carousel {
  height: 400px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 12px;
  background-color: rgba(255, 255, 255, 0.1);
}

.carousel-item {
  height: 100%;
  display: flex;
  background-color: white;
  align-items: flex-start;
  cursor: pointer;
  transition: all 0.3s ease;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
  min-width: 0; /* 允许flex子元素缩小 */
}

.carousel-image-wrapper {
  position: relative;
  width: 200px; /* 减小图片宽度，给文本内容更多空间 */
  height: 100%;
  overflow: hidden;
  flex-shrink: 0; /* 图片宽度保持固定，不随容器缩小 */
}

.carousel-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.5s ease;
}

.carousel-item:hover .carousel-image {
  transform: scale(1.05);
}

.carousel-item:hover {
  transform: translateY(-5px);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.2);
}

.carousel-info {
  flex: 1;
  padding: 25px;
  display: flex;
  flex-direction: column;
  background: linear-gradient(135deg, #fff 0%, #f9f9ff 100%);
  min-width: 0; /* 允许flex子元素缩小 */
}

.info-title {
  font-size: 1.8rem;
  color: #1a1a1a;
  margin: 0 0 20px 0;
  font-weight: 700;
  line-height: 1.3;
  word-break: break-word; /* 允许标题换行 */
}

.info-details {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0; /* 允许flex子元素缩小 */
}

.info-row {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  font-size: 16px;
  line-height: 1.8;
  flex-wrap: wrap; /* 允许行内元素换行 */
  word-break: break-word; /* 允许长文本换行 */
}

.info-label {
  display: inline-block;
  min-width: 90px;
  color: #666;
  font-weight: 600;
  font-size: 16px;
  flex-shrink: 0;
}

.info-value {
  color: #333;
  font-weight: 500;
  font-size: 16px;
  flex: 1;
  min-width: 0; /* 允许值元素缩小 */
  word-break: break-word; /* 允许长文本换行 */
}

.info-row.features {
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
}

.info-row.features .info-value {
  font-size: 15px;
  color: #555;
  line-height: 1.6;
  /* 只显示两行 */
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  text-overflow: ellipsis;
  width: 100%;
  word-break: break-word;
}

.gender-tag {
  padding: 4px 12px;
  border-radius: 20px;
  font-size: 14px;
  font-weight: 600;
  display: inline-block;
  margin-top: 2px;
}

.gender-tag.male {
  background-color: #dbeafe;
  color: #1e40af;
}

.gender-tag.female {
  background-color: #fce7f3;
  color: #9d174d;
}

.image-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  padding: 15px;
  display: flex;
  justify-content: flex-end;
}

.urgent-tag {
  background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
  color: white;
  padding: 6px 16px;
  border-radius: 20px;
  font-size: 14px;
  font-weight: 700;
  box-shadow: 0 4px 12px rgba(239, 68, 68, 0.4);
  z-index: 10;
}

.info-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 15px;
  margin-top: 25px;
  padding-top: 20px;
  border-top: 2px solid #f0f0f0;
}

.help-count {
  color: #e63946;
  font-weight: 700;
  font-size: 16px;
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  flex-shrink: 1;
  word-break: break-word;
  line-height: 1.4;
}

.help-count::before {
  content: '❤️';
  font-size: 18px;
}

.info-actions .el-button {
  font-size: 15px;
  padding: 10px 24px;
  font-weight: 600;
  border-radius: 8px;
}

/* 统计数据区域 */
.stats-section {
  margin-bottom: 40px;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 20px;
}

.stat-card {
  background: white;
  padding: 30px;
  border-radius: 12px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08);
  display: flex;
  align-items: center;
  gap: 20px;
  transition:
    transform 0.3s ease,
    box-shadow 0.3s ease;
}

.stat-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
}

.stat-icon {
  font-size: 3rem;
}

.stat-content {
  flex: 1;
}

.stat-number {
  font-size: 2.5rem;
  font-weight: 700;
  color: #409eff;
  margin-bottom: 8px;
}

.stat-label {
  font-size: 1rem;
  color: #666;
  font-weight: 500;
}

/* 主要内容区域 */
.main-content {
  margin-bottom: 60px;
}

.content-section {
  background: white;
  border-radius: 12px;
  padding: 30px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08);
  margin-bottom: 40px;
}

.section-header {
  margin-bottom: 25px;
}

.section-title {
  font-size: 1.5rem;
  color: #333;
  margin-bottom: 8px;
  font-weight: 600;
}

.section-subtitle {
  color: #666;
  font-size: 0.9rem;
}

/* 最新发布卡片 */
.missing-person-card {
  background: white;
  border-radius: 12px;
  overflow: hidden;
  margin-bottom: 20px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
  transition: all 0.3s ease;
  cursor: pointer;
  border: 1px solid #eee;
  height: 100%;
  display: flex;
  flex-direction: column;
}

.missing-person-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.1);
  border-color: #e0e7ff;
}

.card-image-wrapper {
  position: relative;
  height: 180px;
  overflow: hidden;
}

.card-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.5s ease;
}

.missing-person-card:hover .card-image {
  transform: scale(1.05);
}

.image-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  padding: 15px;
  display: flex;
  justify-content: flex-end;
}

.urgent-tag {
  background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
  color: white;
  padding: 4px 10px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
  box-shadow: 0 2px 6px rgba(239, 68, 68, 0.3);
}

.card-content {
  padding: 16px;
  flex: 1;
  display: flex;
  flex-direction: column;
}

.card-title {
  margin: 0 0 12px 0;
  font-size: 16px;
  font-weight: 700;
  color: #1e293b;
  line-height: 1.4;
  min-height: 40px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.card-details {
  flex: 1;
}

.detail-item {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 12px;
  font-size: 14px;
  color: #64748b;
  line-height: 1.5;
}

.detail-item:last-child {
  margin-bottom: 0;
}

.detail-item i {
  font-size: 14px;
  color: #94a3b8;
  width: 16px;
  text-align: center;
}

.location-text {
  display: inline-block;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.gender-tag {
  padding: 2px 8px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 500;
  margin-left: auto;
}

.gender-tag.male {
  background-color: #dbeafe;
  color: #1e40af;
}

.gender-tag.female {
  background-color: #fce7f3;
  color: #9d174d;
}

.features {
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
}

.features-text {
  font-size: 13px;
  color: #64748b;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  text-overflow: ellipsis;
  width: 100%;
}

.help-section {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 16px;
  padding-top: 12px;
  border-top: 1px solid #f1f5f9;
}

.help-count {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: #64748b;
}

.help-count i {
  color: #f43f5e;
  font-size: 14px;
}

.detail-button {
  border-radius: 6px;
  font-size: 12px;
  padding: 6px 12px;
}

/* 成功案例卡片 */
.success-story-card {
  position: relative;
  background: linear-gradient(135deg, #fff 0%, #f9f9ff 100%);
  border-radius: 12px;
  overflow: hidden;
  margin-bottom: 20px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
  transition: all 0.3s ease;
  cursor: pointer;
  border: 1px solid #eee;
  height: 380px;
  display: flex;
  flex-direction: column;
}

.success-story-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.1);
  border-color: #e0e7ff;
}

.success-badge {
  position: absolute;
  top: 15px;
  right: 15px;
  background: linear-gradient(135deg, #10b981 0%, #059669 100%);
  color: white;
  padding: 6px 12px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 4px;
  z-index: 2;
  box-shadow: 0 4px 6px rgba(16, 185, 129, 0.3);
}

.success-content {
  padding: 25px 20px 15px;
  text-align: center;
  position: relative;
}

.user-avatar-wrapper {
  position: relative;
  display: inline-block;
  margin-bottom: 15px;
}

.user-avatar-large {
  width: 80px;
  height: 80px;
  border-radius: 50%;
  object-fit: cover;
  border: 3px solid #fff;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.avatar-frame {
  position: absolute;
  top: -5px;
  left: -5px;
  right: -5px;
  bottom: -5px;
  border: 2px solid #10b981;
  border-radius: 50%;
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0% {
    transform: scale(0.9);
    opacity: 0.7;
  }
  50% {
    transform: scale(1.1);
    opacity: 0.4;
  }
  100% {
    transform: scale(0.9);
    opacity: 0.7;
  }
}

.user-info-detail {
  text-align: center;
}

.user-name {
  margin: 0 0 5px 0;
  font-size: 18px;
  font-weight: 700;
  color: #1e293b;
}

.user-age {
  margin: 0;
  font-size: 14px;
  color: #64748b;
}

.reunion-info {
  display: flex;
  justify-content: space-around;
  background: #f1f5f9;
  padding: 12px 15px;
  margin: 0 20px;
  border-radius: 8px;
}

.info-item {
  text-align: center;
}

.info-label {
  display: block;
  font-size: 12px;
  color: #64748b;
  margin-bottom: 3px;
}

.info-value {
  display: block;
  font-size: 13px;
  font-weight: 600;
  color: #1e293b;
}

.success-message {
  padding: 15px 20px 10px;
  text-align: center;
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}

.story-preview {
  margin: 0;
  font-size: 13px;
  color: #475569;
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.days-to-reunion {
  text-align: center;
  padding: 15px 20px 20px;
}

.days-count {
  font-size: 24px;
  font-weight: 800;
  color: #10b981;
  margin-right: 5px;
}

.days-label {
  font-size: 14px;
  color: #64748b;
}

/* 空状态 */
.empty-latest,
.empty-success {
  padding: 40px 0;
  text-align: center;
}

/* 快速操作区域 */
.quick-actions {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 24px;
}

.action-card {
  background: white;
  padding: 30px;
  border-radius: 12px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08);
  text-align: center;
  transition:
    transform 0.3s ease,
    box-shadow 0.3s ease;
}

.action-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
}

.action-icon {
  font-size: 3rem;
  margin-bottom: 16px;
}

.action-card h3 {
  font-size: 1.3rem;
  color: #333;
  margin-bottom: 12px;
  font-weight: 600;
}

.action-card p {
  color: #666;
  margin-bottom: 20px;
  line-height: 1.5;
}

/* 按钮样式 */
.el-button {
  transition: all 0.3s ease;
  border-radius: 6px;
}
.el-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(64, 158, 255, 0.3);
}
.el-button:active {
  transform: translateY(0);
}

/* 轮播图自定义样式 */
.home-carousel :deep(.el-carousel__indicator .el-carousel__button) {
  background-color: rgba(255, 255, 255, 0.5);
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.home-carousel :deep(.el-carousel__indicator.is-active .el-carousel__button) {
  background-color: #ffffff;
  width: 12px;
  height: 12px;
}

.home-carousel :deep(.el-carousel__arrow) {
  background-color: rgba(255, 255, 255, 0.3);
  color: white;
  border: none;
}

.home-carousel :deep(.el-carousel__arrow:hover) {
  background-color: rgba(255, 255, 255, 0.5);
}

.carousel-item:hover {
  transform: translateY(-2px);
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.2);
}

/* 查看更多按钮样式 */
.view-more-container {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
}

.view-more-btn {
  color: #409eff;
  font-size: 14px;
  font-weight: 500;
}

.view-more-btn:hover {
  color: #66b1ff;
  background-color: rgba(64, 158, 255, 0.1);
}
</style>
