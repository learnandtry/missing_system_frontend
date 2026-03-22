<template>
  <div class="success-cases-container">
    <!-- 页面标题区域 -->
    <div class="page-header">
      <h1>成功案例</h1>
      <p>这些是我们帮助寻回失踪人员的成功故事，每一个案例都是希望的见证</p>
    </div>

    <!-- 统计信息区域 -->
    <div class="stats-section">
      <div class="stat-card">
        <div class="stat-number">{{ totalCases }}</div>
        <div class="stat-label">总成功案例</div>
      </div>
      <div class="stat-card">
        <div class="stat-number">{{ childCases }}</div>
        <div class="stat-label">儿童寻回</div>
      </div>
      <div class="stat-card">
        <div class="stat-number">{{ elderlyCases }}</div>
        <div class="stat-label">老人寻回</div>
      </div>
      <div class="stat-card">
        <div class="stat-number">{{ otherCases }}</div>
        <div class="stat-label">其他案例</div>
      </div>
    </div>

    <!-- 搜索和筛选区域 -->
    <div class="filter-section">
      <div class="search-box">
        <el-input
          v-model="searchKeyword"
          placeholder="搜索案例标题或描述"
          clearable
          prefix-icon="el-icon-search"
          size="large"
        />
      </div>
      <div class="filter-options">
        <el-select
          v-model="selectedCategory"
          placeholder="按分类筛选"
          clearable
          size="large"
          style="width: 200px"
        >
          <el-option label="全部案例" value="" />
          <el-option label="儿童寻回" value="child" />
          <el-option label="老人寻回" value="elderly" />
          <el-option label="其他案例" value="other" />
        </el-select>
      </div>
    </div>

    <!-- 案例列表 -->
    <div
      class="cases-grid"
      v-loading="loading"
      element-loading-text="正在加载案例..."
      element-loading-spinner="el-icon-loading"
      element-loading-background="rgba(255, 255, 255, 0.8)"
    >
      <div v-if="filteredCases.length === 0 && !loading" class="no-cases">
        <div class="no-cases-icon">
          <el-icon class="empty-icon"><DocumentRemove /></el-icon>
        </div>
        <h3>没有找到匹配的案例</h3>
        <p>请尝试调整搜索条件或分类筛选</p>
        <el-button type="primary" size="medium" @click="resetFilters"> 重置筛选条件 </el-button>
      </div>

      <div
        class="case-card"
        v-for="caseItem in filteredCases"
        :key="caseItem.id"
        @click="viewCaseDetail(caseItem.id)"
      >
        <div class="case-image">
          <img
            v-lazy="caseItem.imageUrl || '/api/images/missing/dd.jpg'"
            :alt="caseItem.title"
            @error="handleImageError"
            @load="handleImageLoad"
            class="lazy-image"
          />
        </div>
        <div class="case-info">
          <h3>{{ caseItem.title }}</h3>
          <p class="case-date">{{ formatDate(caseItem.date) }}</p>
          <p class="case-description">{{ caseItem.description }}</p>
          <div class="case-meta">
            <span class="case-category">{{ getCategoryText(caseItem.category) }}</span>
            <span class="case-duration">失踪时长: {{ caseItem.duration }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- 分页 -->
    <div class="pagination-container" v-if="!loading && totalPages > 1">
      <el-pagination
        v-model:current-page="currentPage"
        v-model:page-size="itemsPerPage"
        :page-sizes="[6, 12, 18, 24]"
        layout="total, sizes, prev, pager, next, jumper"
        :total="totalFilteredCases"
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
        background
      />
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import {
  ElInput,
  ElSelect,
  ElOption,
  ElButton,
  ElLoading,
  ElPagination,
  ElMessage,
} from 'element-plus'
import { DocumentRemove, Loading } from '@element-plus/icons-vue'
import { getMissingList, getAllSuccessStories, getSuccessStoryStatistics } from '@/api/missing' // 导入API

// 路由实例
const router = useRouter()

// 状态管理
const cases = ref([])
const loading = ref(true)
const currentPage = ref(1)
const itemsPerPage = ref(6)
const totalFilteredCases = ref(0) // 总案例数，从API获取

// 统计数据
const statistics = ref({
  total: 0,
  child: 0,
  elderly: 0,
  other: 0,
})

// 搜索和筛选状态
const searchKeyword = ref('')
const selectedCategory = ref('')

// 从后端获取真实数据（支持分页和筛选）
const fetchCases = async () => {
  try {
    loading.value = true

    // 调用后端API获取成功案例数据，传递搜索和筛选条件
    const res = await getAllSuccessStories({
      page: currentPage.value,
      size: itemsPerPage.value,
      keyword: searchKeyword.value,
      category: selectedCategory.value,
    })

    if (res.code === 200) {
      // 如果是第一页，直接替换数据；否则追加数据
      if (currentPage.value === 1) {
        cases.value = res.data.records.map((item, index) => ({
          id: item.id,
          title: item.title || '成功寻回',
          imageUrl: item.imageUrl || '/api/images/missing/dd.jpg',
          date: item.publishTime,
          description: item.content || '暂无详细描述',
          category:
            item.category === '儿童' ? 'child' : item.category === '老人' ? 'elderly' : 'other',
          duration: item.durationDays || '未知',
        }))
      } else {
        cases.value = [
          ...cases.value,
          ...res.data.records.map((item, index) => ({
            id: item.id,
            title: item.title || '成功寻回',
            imageUrl: item.imageUrl || '/api/images/missing/dd.jpg',
            date: item.publishTime,
            description: item.content || '暂无详细描述',
            category:
              item.category === '儿童' ? 'child' : item.category === '老人' ? 'elderly' : 'other',
            duration: item.durationDays || '未知',
          })),
        ]
      }

      // 更新总案例数
      totalFilteredCases.value = res.data.total
    }
  } catch (error) {
    console.error('获取案例数据失败:', error)
    // 出错时显示空数据
    cases.value = []
    totalFilteredCases.value = 0
  } finally {
    loading.value = false
  }
}

// 过滤案例 - 现在直接返回所有数据，因为分页和筛选已经在API层面处理
const filteredCases = computed(() => {
  return cases.value
})

// 监听搜索和筛选条件变化，重新获取数据
watch([searchKeyword, selectedCategory], () => {
  currentPage.value = 1
  fetchCases() // 重新调用API获取符合条件的数据
})

// 统计信息计算 - 使用从API获取的全部数据统计
const totalCases = computed(() => {
  return statistics.value.total
})

const childCases = computed(() => {
  return statistics.value.child
})

const elderlyCases = computed(() => {
  return statistics.value.elderly
})

const otherCases = computed(() => {
  return statistics.value.other
})

// 获取统计数据
const fetchStatistics = async () => {
  try {
    const res = await getSuccessStoryStatistics()
    if (res.code === 200) {
      statistics.value = res.data
    }
  } catch (error) {
    console.error('获取统计数据失败:', error)
  }
}

// 总页数计算
const totalPages = computed(() => {
  return Math.ceil(totalFilteredCases.value / itemsPerPage.value)
})

// 方法
const changePage = (page) => {
  if (page >= 1 && page <= totalPages.value) {
    currentPage.value = page
    // 滚动到页面顶部
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
}

const viewCaseDetail = (id) => {
  // 导航到案例详情页
  router.push(`/success-cases/detail/${id}`)
}

// 重置筛选条件
const resetFilters = () => {
  searchKeyword.value = ''
  selectedCategory.value = ''
  currentPage.value = 1
  fetchCases() // 重置后重新获取数据
}

// 分页事件处理
const handleSizeChange = (size) => {
  itemsPerPage.value = size
  currentPage.value = 1 // 切换每页条数时重置到第一页
  fetchCases() // 重新获取数据
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

const handleCurrentChange = (page) => {
  currentPage.value = page
  fetchCases() // 重新获取数据
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

// 图片错误处理
const handleImageError = (event) => {
  const img = event.target
  const defaultUrl = '/api/images/missing/dd.jpg'
  if (img.src !== defaultUrl) {
    img.src = defaultUrl
  }
  img.classList.add('loaded')
  // 添加 loaded 类到父元素，以便控制伪元素的显示
  img.parentElement.classList.add('image-loaded')
}

// 图片加载完成处理
const handleImageLoad = (event) => {
  const img = event.target
  img.classList.add('loaded')
  // 添加 loaded 类到父元素，以便控制伪元素的显示
  img.parentElement.classList.add('image-loaded')
}

// 格式化日期显示 - 根据日期远近显示不同精度
const formatDate = (dateString) => {
  const targetDate = new Date(dateString)
  const now = new Date()
  const diffTime = Math.abs(now - targetDate)
  const diffYears = diffTime / (1000 * 60 * 60 * 24 * 365)

  // 最近1年以内：显示完整年月日
  if (diffYears < 1) {
    return targetDate.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }
  // 1-10年：显示年月
  else if (diffYears < 10) {
    return targetDate.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'long',
    })
  }
  // 10年以上：只显示年份
  else {
    return targetDate.getFullYear() + '年'
  }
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

// 页面加载时获取数据
onMounted(() => {
  fetchCases()
  fetchStatistics()
})
</script>

<style scoped>
.success-cases-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
}

.page-header {
  text-align: center;
  margin-bottom: 40px;
  padding-bottom: 20px;
  border-bottom: 1px solid #eee;
}

.page-header h1 {
  font-size: 2.5rem;
  color: #333;
  margin-bottom: 10px;
}

.page-header p {
  font-size: 1.1rem;
  color: #666;
  margin: 0;
}

/* 统计信息区域样式 */
.stats-section {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 20px;
  margin-bottom: 30px;
}

.stat-card {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 25px;
  border-radius: 12px;
  text-align: center;
  box-shadow: 0 4px 16px rgba(102, 126, 234, 0.3);
  transition:
    transform 0.3s ease,
    box-shadow 0.3s ease;
  position: relative;
  overflow: hidden;
}

.stat-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0) 100%);
  opacity: 0;
  transition: opacity 0.3s ease;
}

.stat-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 8px 24px rgba(102, 126, 234, 0.4);
}

.stat-card:hover::before {
  opacity: 1;
}

.stat-number {
  font-size: 2.5rem;
  font-weight: 700;
  margin-bottom: 8px;
  position: relative;
  z-index: 1;
}

.stat-label {
  font-size: 1rem;
  opacity: 0.9;
  position: relative;
  z-index: 1;
}

/* 为不同的统计卡片设置不同的渐变背景 */
.stat-card:nth-child(1) {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.stat-card:nth-child(2) {
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
}

.stat-card:nth-child(3) {
  background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
}

.stat-card:nth-child(4) {
  background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%);
}

/* 搜索和筛选区域样式 */
.filter-section {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 30px;
  padding: 20px;
  background-color: #fafafa;
  border-radius: 10px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}

.search-box {
  flex: 1;
  max-width: 500px;
}

.filter-options {
  display: flex;
  gap: 15px;
  align-items: center;
}

/* 响应式调整 */
@media (max-width: 768px) {
  .filter-section {
    flex-direction: column;
    align-items: stretch;
    gap: 15px;
  }

  .search-box {
    max-width: 100%;
  }

  .filter-options {
    justify-content: center;
  }
}

.cases-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 30px;
  margin-bottom: 40px;
}

.case-card {
  background-color: white;
  border-radius: 16px;
  overflow: hidden;
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.08);
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  cursor: pointer;
  position: relative;
  border: 1px solid #f8f9fa;
  background: linear-gradient(135deg, #ffffff 0%, #f8f9ff 100%);
}

.case-card:hover {
  transform: translateY(-8px) scale(1.02);
  box-shadow: 0 15px 40px rgba(0, 0, 0, 0.12);
  border-color: #e0f2fe;
  background: linear-gradient(135deg, #ffffff 0%, #e0f2fe 100%);
}

.case-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 4px;
  background: linear-gradient(90deg, #667eea 0%, #764ba2 100%);
  transform: scaleX(1);
  transition: transform 0.3s ease;
}

.case-card:hover::before {
  transform: scaleX(1);
}

.case-card::after {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.05) 0%, rgba(118, 75, 162, 0.05) 100%);
  opacity: 0;
  transition: opacity 0.3s ease;
  border-radius: 16px;
}

.case-card:hover::after {
  opacity: 1;
}

.case-image {
  height: 220px;
  overflow: hidden;
  position: relative;
}

.case-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.6s cubic-bezier(0.4, 0, 0.2, 1);
}

.case-card:hover .case-image img {
  transform: scale(1.1);
}

/* 添加图片加载占位符 */
.case-image::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: #f5f5f5;
  background-image:
    linear-gradient(45deg, #e0e0e0 25%, transparent 25%, transparent 75%, #e0e0e0 75%, #e0e0e0),
    linear-gradient(45deg, #e0e0e0 25%, transparent 25%, transparent 75%, #e0e0e0 75%, #e0e0e0);
  background-size: 40px 40px;
  background-position:
    0 0,
    20px 20px;
  animation: loading 1s linear infinite;
}

.case-image img.lazy-image {
  opacity: 0;
  transition: opacity 0.3s ease;
}

.case-image img.lazy-image.loaded {
  opacity: 1;
}

.case-image::before {
  opacity: 1;
  transition: opacity 0.3s ease;
}

.case-image.image-loaded::before {
  opacity: 0;
  pointer-events: none;
}

@keyframes loading {
  0% {
    background-position:
      0 0,
      20px 20px;
  }
  100% {
    background-position:
      40px 0,
      60px 20px;
  }
}

.case-info {
  padding: 24px;
  background-color: white;
  border-radius: 0 0 16px 16px;
  position: relative;
  z-index: 1;
}

.case-info h3 {
  margin-top: 0;
  margin-bottom: 12px;
  color: #2d3748;
  font-size: 1.35rem;
  font-weight: 700;
  line-height: 1.3;
  transition: color 0.3s ease;
}

.case-card:hover .case-info h3 {
  color: #667eea;
}

.case-date {
  color: #718096;
  font-size: 0.875rem;
  margin-bottom: 14px;
  display: inline-block;
  padding: 4px 12px;
  background-color: #edf2f7;
  border-radius: 16px;
  font-weight: 500;
}

.case-description {
  color: #4a5568;
  font-size: 0.95rem;
  line-height: 1.6;
  margin-bottom: 20px;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  transition: color 0.3s ease;
}

.case-card:hover .case-description {
  color: #2d3748;
}

.case-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.875rem;
  color: #718096;
  padding-top: 16px;
  border-top: 1px solid #f7fafc;
  margin-bottom: 0;
}

.case-meta::before {
  content: '';
  position: absolute;
  bottom: 0;
  left: 24px;
  right: 24px;
  height: 1px;
  background: linear-gradient(90deg, transparent, #e2e8f0, transparent);
  transform: scaleX(0);
  transition: transform 0.3s ease;
}

.case-card:hover .case-meta::before {
  transform: scaleX(1);
}

.case-category {
  display: inline-block;
  padding: 6px 16px;
  border-radius: 20px;
  font-size: 0.85rem;
  font-weight: 600;
  color: #667eea;
  background: linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 100%);
  box-shadow: 0 2px 8px rgba(102, 126, 234, 0.2);
  border: 1px solid rgba(102, 126, 234, 0.2);
  transition: all 0.3s ease;
}

.case-card:hover .case-category {
  color: #ffffff;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  box-shadow: 0 4px 16px rgba(102, 126, 234, 0.4);
  border-color: #667eea;
}

.pagination-container {
  display: flex;
  justify-content: center;
  align-items: center;
  margin-top: 40px;
  padding: 20px;
  background-color: white;
  border-radius: 12px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.05);
}

/* 调整Element Plus分页组件的样式 */
.pagination-container :deep(.el-pagination) {
  font-size: 14px;
}

.pagination-container :deep(.el-pager li) {
  border-radius: 4px;
  margin: 0 4px;
}

.pagination-container :deep(.el-pager li.active) {
  background-color: #42b983;
  color: white;
}

.pagination-container :deep(.el-pagination__sizes .el-input .el-input__inner) {
  border-radius: 4px;
}

.no-cases {
  grid-column: 1 / -1;
  text-align: center;
  padding: 80px 20px;
  color: #666;
  background-color: white;
  border-radius: 12px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08);
  border: 2px dashed #e0e0e0;
}

.no-cases-icon {
  margin-bottom: 20px;
}

.empty-icon {
  font-size: 64px;
  color: #909399;
  opacity: 0.5;
}

.no-cases h3 {
  font-size: 1.5rem;
  color: #303133;
  margin-bottom: 10px;
  font-weight: 600;
}

.no-cases p {
  font-size: 1rem;
  color: #909399;
  margin-bottom: 30px;
  line-height: 1.5;
}

.no-cases .el-button {
  min-width: 120px;
}

/* 响应式设计 */
@media (max-width: 1200px) {
  .success-cases-container {
    padding: 15px;
  }

  .cases-grid {
    gap: 20px;
  }
}

@media (max-width: 992px) {
  .cases-grid {
    grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
    gap: 18px;
  }

  .case-image {
    height: 200px;
  }
}

@media (max-width: 768px) {
  .success-cases-container {
    padding: 10px;
  }

  .page-header h1 {
    font-size: 2rem;
  }

  .page-header p {
    font-size: 1rem;
  }

  .filter-section {
    padding: 15px;
  }

  .cases-grid {
    grid-template-columns: 1fr;
    gap: 15px;
  }

  .case-card {
    border-radius: 8px;
  }

  .case-image {
    height: 180px;
  }

  .case-info {
    padding: 16px;
  }

  .case-info h3 {
    font-size: 1.1rem;
  }

  .case-description {
    font-size: 0.95rem;
  }

  .pagination-container {
    padding: 15px;
    margin-top: 30px;
  }

  .no-cases {
    padding: 60px 15px;
  }

  .empty-icon {
    font-size: 48px;
  }

  .no-cases h3 {
    font-size: 1.3rem;
  }
}

@media (max-width: 480px) {
  .page-header h1 {
    font-size: 1.8rem;
  }

  .page-header p {
    font-size: 0.9rem;
  }

  .filter-section {
    padding: 12px;
  }

  .case-image {
    height: 160px;
  }

  .case-info {
    padding: 14px;
  }

  .case-info h3 {
    font-size: 1rem;
    margin-bottom: 8px;
  }

  .case-description {
    font-size: 0.9rem;
    margin-bottom: 12px;
  }

  .case-meta {
    font-size: 0.85rem;
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }

  .pagination-container {
    padding: 12px;
    margin-top: 25px;
  }

  .no-cases {
    padding: 50px 12px;
  }

  .empty-icon {
    font-size: 40px;
  }

  .no-cases h3 {
    font-size: 1.2rem;
  }

  .no-cases p {
    font-size: 0.9rem;
  }
}
</style>
