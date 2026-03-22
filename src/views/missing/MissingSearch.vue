<template>
  <div class="missing-search-container">
    <!-- 查询条件区域 -->
    <div class="search-panel">
      <h2 class="search-title">寻人信息查询</h2>
      <el-form :model="searchForm" ref="searchFormRef" label-width="100px" class="search-form">
        <el-row :gutter="20">
          <el-col :span="6">
            <el-form-item label="姓名">
              <el-input v-model="searchForm.name" placeholder="请输入姓名" clearable />
            </el-form-item>
          </el-col>
          <el-col :span="6">
            <el-form-item label="性别">
              <el-select v-model="searchForm.gender" placeholder="请选择性别" clearable>
                <el-option label="男" value="男" />
                <el-option label="女" value="女" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="6">
            <el-form-item label="年龄范围">
              <div class="age-range">
                <el-input-number
                  v-model="searchForm.minAge"
                  :min="0"
                  :max="120"
                  placeholder="最小年龄"
                />
                <span class="age-separator">-</span>
                <el-input-number
                  v-model="searchForm.maxAge"
                  :min="0"
                  :max="120"
                  placeholder="最大年龄"
                />
              </div>
            </el-form-item>
          </el-col>
          <el-col :span="6">
            <el-form-item label="失踪地点">
              <el-input
                v-model="searchForm.missingLocation"
                placeholder="请输入失踪地点"
                clearable
              />
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="特征描述">
              <el-input v-model="searchForm.features" placeholder="请输入特征描述" clearable />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="失踪时间">
              <el-date-picker
                v-model="searchForm.dateRange"
                type="daterange"
                range-separator="至"
                start-placeholder="开始日期"
                end-placeholder="结束日期"
                value-format="YYYY-MM-DD"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
        </el-row>

        <el-row>
          <el-col :span="24">
            <div class="search-actions">
              <el-button type="primary" @click="handleSearch" :loading="loading">
                <el-icon><Search /></el-icon>
                查询
              </el-button>
              <el-button @click="handleReset">
                <el-icon><Refresh /></el-icon>
                重置
              </el-button>
            </div>
          </el-col>
        </el-row>
      </el-form>
    </div>

    <!-- 查询结果区域 -->
    <div class="search-results">
      <div class="results-header">
        <h3>查询结果 ({{ total }} 条记录)</h3>
      </div>

      <div v-if="loading" class="loading-container">
        <el-skeleton :rows="5" animated />
      </div>

      <div v-else-if="missingList.length === 0" class="empty-container">
        <el-empty description="暂无符合条件的寻人信息" />
      </div>

      <div v-else class="missing-list">
        <div v-for="person in missingList" :key="person.id" class="missing-item">
          <!-- 图片区域 - 优化为更大尺寸和更好的视觉效果 -->
          <div class="item-image-wrapper">
            <div class="item-image">
              <img
                v-if="person.imageUrls && person.imageUrls.length > 0"
                :src="person.imageUrls[0]"
                :alt="person.name"
                @click="viewDetail(person.id)"
                class="person-avatar"
                loading="lazy"
              />
              <img
                v-else
                src="https://picsum.photos/120"
                :alt="person.name"
                class="person-avatar"
              />
            </div>
          </div>

          <!-- 信息区域 - 优化排版和视觉层次 -->
          <div class="item-info">
            <div class="name-section">
              <h4 class="person-name" @click="viewDetail(person.id)">{{ person.name }}</h4>
              <span class="gender-tag" :class="getGenderClass(person.gender)">
                {{ getGenderText(person.gender) }}
              </span>
            </div>

            <div class="person-details">
              <div class="detail-row">
                <el-icon class="detail-icon"><User /></el-icon>
                <span class="detail-text">{{ person.age || '未知' }}岁</span>
              </div>
              <div class="detail-row">
                <el-icon class="detail-icon"><Location /></el-icon>
                <span class="detail-text">{{ person.missingLocation || '未知地点' }}</span>
              </div>
              <div class="detail-row">
                <el-icon class="detail-icon"><Calendar /></el-icon>
                <span class="detail-text">{{ person.missingTime || '未知时间' }}</span>
              </div>

              <!-- 特征描述 - 优化展示方式 -->
              <div v-if="person.features" class="features-section">
                <div class="features-label">
                  <el-icon class="detail-icon"><Document /></el-icon>
                  <span>特征</span>
                </div>
                <p class="person-features">{{ person.features }}</p>
              </div>
            </div>

            <!-- 操作按钮 - 优化样式 -->
            <div class="item-actions">
              <el-button
                type="primary"
                size="small"
                @click="viewDetail(person.id)"
                class="detail-btn"
              >
                <el-icon><ArrowRight /></el-icon>
                查看详情
              </el-button>
            </div>
          </div>
        </div>
      </div>

      <!-- 分页组件 -->
      <div v-if="total > 0" class="pagination-container">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :total="total"
          layout="total, sizes, prev, pager, next, jumper"
          :page-sizes="[10, 20, 30, 40]"
          @current-change="handleCurrentChange"
          @size-change="handleSizeChange"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import {
  Search,
  Refresh,
  User,
  Location,
  Calendar,
  Document,
  ArrowRight,
} from '@element-plus/icons-vue'
import { searchMissingPersons } from '@/api/missing'

const router = useRouter()

// 查询表单
const searchForm = ref({
  name: '',
  gender: '',
  minAge: null,
  maxAge: null,
  missingLocation: '',
  features: '',
  dateRange: [],
})

// 分页参数
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)
const loading = ref(false)

// 寻人列表数据
const missingList = ref([])

// 搜索函数
const handleSearch = async () => {
  loading.value = true
  currentPage.value = 1
  await loadData()
}

// 重置表单
const handleReset = () => {
  searchForm.value = {
    name: '',
    gender: '',
    minAge: null,
    maxAge: null,
    missingLocation: '',
    features: '',
    dateRange: [],
  }
  currentPage.value = 1
  loadData()
}

// 加载数据
const loadData = async () => {
  try {
    loading.value = true

    const params = {
      page: currentPage.value,
      size: pageSize.value,
      ...searchForm.value,
    }

    // 处理日期范围
    if (searchForm.value.dateRange && searchForm.value.dateRange.length === 2) {
      params.startDate = searchForm.value.dateRange[0]
      params.endDate = searchForm.value.dateRange[1]
    }

    // 移除空值参数
    Object.keys(params).forEach((key) => {
      if (params[key] === '' || params[key] === null || params[key] === undefined) {
        delete params[key]
      }
    })

    const response = await searchMissingPersons(params)
    if (response.data && response.data.records) {
      // 对数据进行映射，确保与首页使用相同的结构
      missingList.value = response.data.records.map((item) => ({
        ...item,
        // 确保性别字段名称一致
        gender: item.gender || item.missingGender,
        // 确保年龄字段名称一致
        age: item.age || item.missingAge,
        // 确保图片字段名称一致
        imageUrls: item.imageUrls || item.img || [],
      }))
      total.value = response.data.total
    } else {
      missingList.value = []
      total.value = 0
    }
  } catch (error) {
    console.error('查询失败:', error)
    missingList.value = []
    total.value = 0
  } finally {
    loading.value = false
  }
}

// 分页处理
const handleSizeChange = (newSize) => {
  pageSize.value = newSize
  currentPage.value = 1
  loadData()
}

const handleCurrentChange = (newPage) => {
  currentPage.value = newPage
  loadData()
}

// 获取性别文本
const getGenderText = (gender) => {
  if (gender === 0 || gender === '0' || gender === 'male' || gender === '男') {
    return '男'
  } else if (gender === 1 || gender === '1' || gender === 'female' || gender === '女') {
    return '女'
  } else {
    return '未知'
  }
}

// 获取性别样式类
const getGenderClass = (gender) => {
  if (gender === 0 || gender === '0' || gender === 'male' || gender === '男') {
    return 'male'
  } else if (gender === 1 || gender === '1' || gender === 'female' || gender === '女') {
    return 'female'
  } else {
    return ''
  }
}

// 查看详情
const viewDetail = (id) => {
  router.push(`/missing/detail/${id}`)
}

// 初始化加载数据
onMounted(() => {
  loadData()
})
</script>

<style scoped>
.missing-search-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
}

.search-panel {
  background: #fff;
  padding: 24px;
  border-radius: 8px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
  margin-bottom: 20px;
}

.search-title {
  margin: 0 0 20px 0;
  color: #303133;
  font-size: 20px;
  font-weight: 600;
}

.search-form {
  margin-top: 20px;
}

.age-range {
  display: flex;
  align-items: center;
  gap: 8px;
}

.age-separator {
  color: #909399;
  font-weight: bold;
}

.search-actions {
  display: flex;
  gap: 12px;
  justify-content: center;
  margin-top: 20px;
}

.search-results {
  background: #fff;
  padding: 24px;
  border-radius: 8px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
}

.results-header {
  margin-bottom: 20px;
}

.results-header h3 {
  margin: 0;
  color: #303133;
  font-size: 18px;
}

.loading-container {
  padding: 40px 0;
}

.empty-container {
  text-align: center;
  padding: 60px 0;
}

.empty-image {
  width: 120px;
  height: 120px;
  margin-bottom: 16px;
  opacity: 0.6;
}

.empty-text {
  color: #909399;
  font-size: 14px;
}

.missing-list {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 24px;
}

.missing-item {
  display: flex;
  flex-direction: column;
  padding: 24px;
  border: 1px solid #e4e7ed;
  border-radius: 16px;
  transition: all 0.3s ease;
  background-color: #ffffff;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.06);
  box-sizing: border-box;
  cursor: pointer;
  position: relative;
  overflow: hidden;
}

.missing-item::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 4px;
  background: linear-gradient(90deg, #409eff, #67c23a);
  transform: scaleX(0);
  transition: transform 0.3s ease;
}

.missing-item:hover {
  border-color: #409eff;
  box-shadow: 0 8px 24px rgba(64, 158, 255, 0.15);
  transform: translateY(-4px);
}

.missing-item:hover::before {
  transform: scaleX(1);
}

/* 图片区域优化 */
.item-image-wrapper {
  position: relative;
  margin-bottom: 16px;
  display: flex;
  justify-content: center;
}

.item-image {
  width: 120px;
  height: 120px;
  border-radius: 50%;
  overflow: hidden;
  border: 4px solid #f0f0f0;
  transition: all 0.3s ease;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.missing-item:hover .item-image {
  border-color: #409eff;
  transform: scale(1.05);
}

.person-avatar {
  width: 100%;
  height: 100%;
  object-fit: cover;
  cursor: pointer;
  transition: transform 0.3s ease;
}

.missing-item:hover .person-avatar {
  transform: scale(1.1);
}

/* 紧急标签样式 */
.urgent-tag {
  position: absolute;
  top: -8px;
  right: -8px;
  background: linear-gradient(135deg, #ff4d4f, #ff7875);
  color: white;
  font-size: 12px;
  font-weight: 600;
  padding: 4px 12px;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(255, 77, 79, 0.3);
  transform: rotate(15deg);
}

/* 信息区域优化 */
.item-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 100%;
}

/* 姓名区域 */
.name-section {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 4px;
}

.person-name {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  color: #303133;
  cursor: pointer;
  line-height: 1.2;
  flex: 1;
}

.person-name:hover {
  color: #409eff;
}

/* 性别标签优化 */
.gender-tag {
  padding: 3px 10px;
  border-radius: 14px;
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
}

.gender-tag.male {
  background-color: #e6f7ff;
  color: #1890ff;
  border: 1px solid #91d5ff;
}

.gender-tag.female {
  background-color: #fff0f6;
  color: #f5222d;
  border: 1px solid #ffadd2;
}

/* 详情信息优化 */
.person-details {
  display: flex;
  flex-direction: column;
  gap: 8px;
  color: #606266;
  font-size: 14px;
}

.detail-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 0;
}

.detail-icon {
  color: #409eff;
  font-size: 16px;
  width: 16px;
  text-align: center;
}

.detail-text {
  flex: 1;
  line-height: 1.4;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 特征区域优化 */
.features-section {
  margin-top: 4px;
  padding-top: 12px;
  border-top: 1px dashed #e4e7ed;
}

.features-label {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 500;
  color: #303133;
  margin-bottom: 6px;
}

.person-features {
  margin: 0;
  color: #606266;
  font-size: 13px;
  line-height: 1.6;
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  word-break: break-word;
}

/* 操作按钮优化 */
.item-actions {
  margin-top: 16px;
  display: flex;
  justify-content: center;
}

.detail-btn {
  width: 100%;
  height: 36px;
  border-radius: 8px;
  font-weight: 500;
  transition: all 0.3s ease;
  background: linear-gradient(135deg, #409eff, #67c23a);
  border: none;
}

.detail-btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(64, 158, 255, 0.3);
  background: linear-gradient(135deg, #66b1ff, #85ce61);
}

/* 分页样式 */
.pagination-container {
  margin-top: 30px;
  display: flex;
  justify-content: center;
}

/* 响应式设计优化 */
@media (max-width: 1200px) {
  .missing-list {
    grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
    gap: 20px;
  }
}

@media (max-width: 768px) {
  .missing-search-container {
    padding: 12px;
  }

  .search-panel {
    padding: 16px;
  }

  .missing-list {
    grid-template-columns: 1fr;
    gap: 16px;
  }

  .missing-item {
    padding: 20px;
  }

  .item-image {
    width: 100px;
    height: 100px;
  }

  .person-name {
    font-size: 16px;
  }
}
</style>
