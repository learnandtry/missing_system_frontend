<template>
  <div class="admin-dashboard">
    <!-- 面包屑导航 -->
    <el-breadcrumb separator="/" class="breadcrumb">
      <el-breadcrumb-item :to="{ path: '/admin/dashboard' }">首页</el-breadcrumb-item>
      <el-breadcrumb-item>管理员控制台</el-breadcrumb-item>
    </el-breadcrumb>

    <!-- 失踪人员详情弹窗 -->
    <el-dialog
      v-model="detailDialogVisible"
      :title="selectedMissing?.name || '失踪人员详情'"
      width="600px"
      :close-on-click-modal="false"
    >
      <div v-if="selectedMissing" class="missing-detail">
        <div class="detail-item">
          <span class="label">姓名：</span>
          <span class="value">{{ selectedMissing.name }}</span>
        </div>
        <div class="detail-item">
          <span class="label">年龄：</span>
          <span class="value">{{ selectedMissing.age }}岁</span>
        </div>
        <div class="detail-item">
          <span class="label">性别：</span>
          <span class="value">{{ getGenderText(selectedMissing.gender) }}</span>
        </div>
        <div class="detail-item">
          <span class="label">失踪地点：</span>
          <span class="value">{{ selectedMissing.missingLocation || '未知' }}</span>
        </div>
        <div class="detail-item">
          <span class="label">失踪时间：</span>
          <span class="value">{{ selectedMissing.missingTime || '未知' }}</span>
        </div>
        <div class="detail-item">
          <span class="label">特征描述：</span>
          <span class="value">{{ selectedMissing.features || '暂无' }}</span>
        </div>
        <div class="detail-item">
          <span class="label">联系电话：</span>
          <span class="value">{{ selectedMissing.contactPhone || '未知' }}</span>
        </div>
        <div class="detail-item">
          <span class="label">创建时间：</span>
          <span class="value">{{ formatDate(selectedMissing.createTime, true) }}</span>
        </div>
      </div>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="detailDialogVisible = false">关闭</el-button>
        </span>
      </template>
    </el-dialog>

    <!-- 页面标题 -->
    <div class="page-header">
      <div class="header-content">
        <div>
          <h1>管理员控制台</h1>
          <p>欢迎回来，管理员！这里是系统概览</p>
        </div>
        <el-button
          type="primary"
          :loading="refreshing"
          @click="refreshData"
          :icon="refreshing ? 'Loading' : 'RefreshRight'"
        >
          {{ refreshing ? '刷新中...' : '刷新数据' }}
        </el-button>
      </div>
    </div>

    <!-- 统计卡片区域 -->
    <div class="stats-cards">
      <el-card class="stat-card">
        <div class="stat-content">
          <div class="stat-info">
            <div class="stat-value">{{ totalPersons }}</div>
            <div class="stat-label">总失踪人员</div>
          </div>
          <div class="stat-icon">
            <el-icon><User /></el-icon>
          </div>
        </div>
      </el-card>

      <el-card class="stat-card">
        <div class="stat-content">
          <div class="stat-info">
            <div class="stat-value">{{ pendingPersons }}</div>
            <div class="stat-label">待审核人员</div>
          </div>
          <div class="stat-icon">
            <el-icon><Clock /></el-icon>
          </div>
        </div>
      </el-card>

      <el-card class="stat-card">
        <div class="stat-content">
          <div class="stat-info">
            <div class="stat-value">{{ totalClues }}</div>
            <div class="stat-label">总线索数量</div>
          </div>
          <div class="stat-icon">
            <el-icon><Message /></el-icon>
          </div>
        </div>
      </el-card>

      <el-card class="stat-card">
        <div class="stat-content">
          <div class="stat-info">
            <div class="stat-value">{{ totalUsers }}</div>
            <div class="stat-label">总用户数</div>
          </div>
          <div class="stat-icon">
            <el-icon><Avatar /></el-icon>
          </div>
        </div>
      </el-card>
    </div>

    <!-- 图表和数据区域 -->
    <div class="charts-section">
      <!-- 左侧图表 -->
      <div class="chart-left">
        <el-card class="chart-card">
          <template #header>
            <div class="card-header">
              <span>失踪人员分布</span>
            </div>
          </template>
          <div class="chart-container">
            <!-- 加载骨架屏 -->
            <div v-show="loading" class="loading-indicator">
              <el-skeleton :rows="8" animated />
            </div>
            <!-- ECharts图表容器 - 始终渲染，通过v-show控制显示 -->
            <div v-show="!loading" ref="chartRef" class="chart-content"></div>
          </div>
        </el-card>
      </div>

      <!-- 右侧数据 -->
      <div class="chart-right">
        <el-card class="chart-card">
          <template #header>
            <div class="card-header">
              <span>最新失踪人员</span>
              <el-button link @click="goToMissingManage">查看全部</el-button>
            </div>
          </template>
          <div class="recent-list">
            <div v-if="loading" class="loading-indicator">
              <el-skeleton :rows="5" animated />
            </div>
            <div v-else-if="recentMissing.length === 0" class="empty-list">
              <el-empty description="暂无数据" />
            </div>
            <div v-else>
              <div class="recent-item" v-for="item in recentMissing" :key="item.id">
                <div class="item-info">
                  <div class="item-name">{{ item.name }}</div>
                  <div class="item-meta">
                    <span>{{ item.age }}岁 · {{ getGenderText(item.gender) }}</span>
                    <span>{{ formatDate(item.createTime) }}</span>
                  </div>
                  <div class="item-location" v-if="item.missingLocation">
                    <el-icon><Location /></el-icon>
                    <span>{{ item.missingLocation }}</span>
                  </div>
                  <div class="item-features" v-if="item.features">
                    <el-icon><Document /></el-icon>
                    <span class="features-text">{{ item.features }}</span>
                  </div>
                </div>
                <el-button type="primary" size="small" @click="openDetailDialog(item)"
                  >查看</el-button
                >
              </div>
            </div>
          </div>
        </el-card>

        <el-card class="chart-card">
          <template #header>
            <div class="card-header">
              <span>待处理线索</span>
              <el-button link @click="goToClueManage">查看全部</el-button>
            </div>
          </template>
          <div class="recent-list">
            <div v-if="loading" class="loading-indicator">
              <el-skeleton :rows="5" animated />
            </div>
            <div v-else-if="recentClues.length === 0" class="empty-list">
              <el-empty description="暂无数据" />
            </div>
            <div v-else>
              <div class="recent-item" v-for="item in recentClues" :key="item.id">
                <div class="item-info">
                  <div class="item-name">线索 #{{ item.id }}</div>
                  <div class="item-meta">
                    <span>失踪人员: {{ item.missingName || '未知' }}</span>
                    <span>{{ formatDate(item.createTime) }}</span>
                  </div>
                  <div class="item-clue-type" v-if="item.clueType">
                    <el-tag size="small" type="info">{{ getClueTypeText(item.clueType) }}</el-tag>
                    <el-tag size="small" v-if="item.status" type="warning">{{
                      getClueStatusText(item.status)
                    }}</el-tag>
                  </div>
                  <div class="item-clue-content" v-if="item.content">
                    <el-icon><Message /></el-icon>
                    <span class="clue-content-text">{{ item.content }}</span>
                  </div>
                  <div class="item-clue-source" v-if="item.source || item.contactInfo">
                    <el-icon><Location /></el-icon>
                    <span>{{ item.source || '未知来源' }}</span>
                    <span v-if="item.contactInfo" class="contact-info"
                      >({{ item.contactInfo }})</span
                    >
                  </div>
                  <div class="item-clue-submitter" v-if="item.username">
                    <el-icon><User /></el-icon>
                    <span>{{ item.isAnonymous === 1 ? '匿名用户' : item.username }}</span>
                  </div>
                </div>
                <el-button type="primary" size="small" @click="goToClueDetail(item.id)"
                  >处理</el-button
                >
              </div>
            </div>
          </div>
        </el-card>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, nextTick, watch } from 'vue'
import { useRouter } from 'vue-router'
import { User, Clock, Message, Avatar, DataLine, Location, Document } from '@element-plus/icons-vue'
import { getDashboardStats } from '@/api/admin'
import * as echarts from 'echarts'

const router = useRouter()

// 状态管理
const loading = ref(true)
const refreshing = ref(false)
const totalPersons = ref(0)
const pendingPersons = ref(0)
const totalClues = ref(0)
const totalUsers = ref(0)
const recentMissing = ref([])
const recentClues = ref([])
const data = ref({})
const chartRef = ref(null)
let chartInstance = null

// 详情弹窗状态
const detailDialogVisible = ref(false)
const selectedMissing = ref(null)

// 获取仪表盘数据
const fetchDashboardStats = async (isRefresh = false) => {
  try {
    if (isRefresh) {
      refreshing.value = true
    } else {
      loading.value = true
    }
    // 调用真实API获取数据
    const response = await getDashboardStats()
    const result = response.data
    data.value = result
    totalPersons.value = result.totalPersons || 0
    pendingPersons.value = result.pendingPersons || 0
    totalClues.value = result.totalClues || 0
    totalUsers.value = result.totalUsers || 0
    recentMissing.value = result.recentMissing || []
    recentClues.value = result.recentClues || []

    // 更新图表数据
    updateChartData()
  } catch (error) {
    console.error('获取仪表盘数据失败:', error)
    // 获取失败时使用默认值
    data.value = {}
    totalPersons.value = 0
    pendingPersons.value = 0
    totalClues.value = 0
    totalUsers.value = 0
    recentMissing.value = []
    recentClues.value = []
  } finally {
    if (isRefresh) {
      refreshing.value = false
    } else {
      loading.value = false
    }
  }
}

// 刷新数据
const refreshData = async () => {
  await fetchDashboardStats(true)
}

// 格式化日期 - 根据日期远近显示不同精度，支持强制显示年份
const formatDate = (dateString, showYear = false) => {
  if (!dateString) return ''

  const targetDate = new Date(dateString)
  const now = new Date()
  const diffTime = Math.abs(now - targetDate)
  const diffDays = diffTime / (1000 * 60 * 60 * 24)
  const diffYears = diffTime / (1000 * 60 * 60 * 24 * 365)

  // 强制显示年份的情况（用于详情弹窗）
  if (showYear) {
    return targetDate.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  // 最新失踪人员列表：始终显示年份
  return targetDate.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
}

// 将英文性别转换为中文
const getGenderText = (gender) => {
  if (gender === 'male') {
    return '男'
  } else if (gender === 'female') {
    return '女'
  } else {
    return gender
  }
}

// 获取线索类型中文
const getClueTypeText = (type) => {
  const typeMap = {
    1: '目击线索',
    2: '身份线索',
    3: '联系方式线索',
    4: '其他线索',
  }
  return typeMap[type] || '未知类型'
}

// 获取线索状态中文
const getClueStatusText = (status) => {
  const statusMap = {
    0: '待处理',
    1: '已核实',
    2: '无效线索',
  }
  return statusMap[status] || '未知状态'
}

// 初始化图表
const initChart = () => {
  if (!chartRef.value) {
    console.error('图表容器未找到')
    return
  }

  // 销毁现有图表实例
  if (chartInstance) {
    chartInstance.dispose()
  }

  try {
    // 创建新图表实例
    chartInstance = echarts.init(chartRef.value)
    console.log('图表实例创建成功')

    // 准备默认图表数据，使用省份自治区
    const defaultLocations = [
      '广东省',
      '江苏省',
      '山东省',
      '河南省',
      '四川省',
      '湖北省',
      '湖南省',
      '浙江省',
      '安徽省',
      '河北省',
      '福建省',
      '陕西省',
      '江西省',
      '云南省',
      '辽宁省',
      '黑龙江省',
      '广西壮族自治区',
      '山西省',
      '贵州省',
      '重庆市',
      '吉林省',
      '甘肃省',
      '内蒙古自治区',
      '上海市',
      '北京市',
      '天津市',
      '海南省',
      '宁夏回族自治区',
      '青海省',
      '新疆维吾尔自治区',
      '香港特别行政区',
      '澳门特别行政区',
      '台湾省',
      '西藏自治区',
    ]
    const defaultCounts = [
      12, 9, 8, 7, 6, 5, 5, 4, 4, 4, 3, 3, 3, 3, 2, 2, 2, 2, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
      1, 1, 1,
    ]

    // 准备图表数据
    // 自定义颜色系列，避免颜色重复
    const customColors = [
      '#5470c6',
      '#91cc75',
      '#fac858',
      '#ee6666',
      '#73c0de',
      '#3ba272',
      '#fc8452',
      '#9a60b4',
      '#ea7ccc',
      '#51bba7',
      '#4facfe',
      '#00f2fe',
      '#43e97b',
      '#38f9d7',
      '#fa709a',
      '#fee140',
      '#fa9905',
      '#3b82f6',
      '#10b981',
      '#f59e0b',
      '#ef4444',
      '#8b5cf6',
      '#ec4899',
      '#14b8a6',
      '#f97316',
      '#06b6d4',
      '#84cc16',
      '#f59e0b',
      '#dc2626',
      '#4f46e5',
      '#8b5cf6',
      '#d946ef',
      '#be185d',
      '#059669',
      '#d97706',
      '#7c3aed',
    ]

    const chartData = {
      title: {
        text: '失踪人员地域分布',
        left: 'center',
        top: 20,
        textStyle: {
          fontSize: 14,
          fontWeight: 'normal',
        },
      },
      color: customColors,
      tooltip: {
        trigger: 'item',
        formatter: '{b}: {c}人 ({d}%)',
      },
      legend: {
        orient: 'vertical',
        left: 'left',
        top: 60,
        bottom: 20,
        type: 'scroll',
        textStyle: {
          fontSize: 12,
        },
        formatter: (name) => {
          // 只显示部分图例，减少拥挤
          const item = chartData.series[0].data.find((d) => d.name === name)
          return name + ' ' + (item?.value || 0)
        },
        // 禁用图例点击隐藏功能
        selectedMode: false,
      },
      series: [
        {
          name: '失踪人数',
          type: 'pie',
          radius: ['45%', '70%'],
          center: ['65%', '50%'],
          avoidLabelOverlap: false,
          itemStyle: {
            borderRadius: 10,
            borderColor: '#fff',
            borderWidth: 2,
          },
          label: {
            show: false,
            position: 'center',
          },
          emphasis: {
            label: {
              show: true,
              fontSize: '16',
              fontWeight: 'bold',
            },
            itemStyle: {
              shadowBlur: 10,
              shadowOffsetX: 0,
              shadowColor: 'rgba(0, 0, 0, 0.5)',
            },
          },
          labelLine: {
            show: false,
          },
          data: defaultLocations.map((location, index) => ({
            name: location,
            value: defaultCounts[index],
          })),
        },
      ],
    }

    // 设置图表选项
    chartInstance.setOption(chartData)
    console.log('图表数据设置成功')

    // 监听窗口大小变化，自适应图表
    const handleResize = () => {
      chartInstance.resize()
    }

    window.addEventListener('resize', handleResize)

    // 组件卸载时移除事件监听
    onUnmounted(() => {
      window.removeEventListener('resize', handleResize)
      if (chartInstance) {
        chartInstance.dispose()
      }
    })
  } catch (error) {
    console.error('图表初始化失败:', error)
  }
}

// 更新图表数据
const updateChartData = () => {
  // 如果图表实例不存在，先初始化
  if (!chartInstance) {
    initChart()
  }

  // 如果初始化后仍然不存在，直接返回
  if (!chartInstance) return

  // 获取失踪人员地域分布数据
  let locationDistribution = data.value?.locationDistribution || {}

  // 如果没有数据，使用默认数据，包含所有省份自治区
  if (Object.keys(locationDistribution).length === 0) {
    locationDistribution = {
      广东省: 12,
      江苏省: 9,
      山东省: 8,
      河南省: 7,
      四川省: 6,
      湖北省: 5,
      湖南省: 5,
      浙江省: 4,
      安徽省: 4,
      河北省: 4,
      福建省: 3,
      陕西省: 3,
      江西省: 3,
      云南省: 3,
      辽宁省: 2,
      黑龙江省: 2,
      广西壮族自治区: 2,
      山西省: 2,
      贵州省: 2,
      重庆市: 2,
      吉林省: 1,
      甘肃省: 1,
      内蒙古自治区: 1,
      上海市: 1,
      北京市: 1,
      天津市: 1,
      海南省: 1,
      宁夏回族自治区: 1,
      青海省: 1,
      新疆维吾尔自治区: 1,
      香港特别行政区: 1,
      澳门特别行政区: 1,
      台湾省: 1,
      西藏自治区: 1,
    }
  }

  // 转换为ECharts需要的数据格式
  const locations = Object.keys(locationDistribution)
  const counts = Object.values(locationDistribution)

  // 更新图表数据
  chartInstance.setOption({
    series: [
      {
        data: locations.map((location, index) => ({
          name: location,
          value: counts[index],
        })),
      },
    ],
  })
}

// 导航方法
const goToMissingManage = () => {
  router.push('/admin/missing-manage')
}

const goToClueManage = () => {
  router.push('/admin/clue-manage')
}

// 打开详情弹窗
const openDetailDialog = (item) => {
  selectedMissing.value = item
  detailDialogVisible.value = true
}

const goToClueDetail = (id) => {
  router.push(`/admin/clue-manage?id=${id}`)
}

// 页面加载时获取数据
onMounted(async () => {
  // 先获取数据
  await fetchDashboardStats()
  // 使用nextTick确保DOM元素已经渲染完成
  await nextTick()
  initChart()
})
</script>

<style scoped>
.admin-dashboard {
  padding: 20px;
  background-color: #f5f7fa;
  min-height: 100vh;
}

.breadcrumb {
  margin-bottom: 20px;
  background-color: white;
  padding: 10px 15px;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
}

.page-header {
  margin-bottom: 30px;
  padding: 20px;
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
}

.header-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.page-header h1 {
  margin: 0 0 10px 0;
  color: #333;
  font-size: 2rem;
}

.page-header p {
  margin: 0;
  color: #666;
  font-size: 1rem;
}

.stats-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 20px;
  margin-bottom: 30px;
}

.stat-card {
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  transition:
    transform 0.3s,
    box-shadow 0.3s;
}

.stat-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);
}

.stat-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px;
}

.stat-info {
  flex: 1;
}

.stat-value {
  font-size: 2rem;
  font-weight: bold;
  color: #333;
  margin-bottom: 5px;
}

.stat-label {
  font-size: 0.9rem;
  color: #666;
}

.stat-icon {
  font-size: 2rem;
  color: #409eff;
}

.charts-section {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
}

.chart-card {
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: bold;
  color: #333;
}

.chart-container {
  height: 400px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.chart-content {
  width: 100%;
  height: 100%;
}

.recent-list {
  max-height: 300px;
  overflow-y: auto;
}

.recent-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px 0;
  border-bottom: 1px solid #f0f0f0;
}

.recent-item:last-child {
  border-bottom: none;
}

.item-info {
  flex: 1;
}

.item-name {
  font-weight: 500;
  color: #333;
  margin-bottom: 5px;
}

.item-meta {
  display: flex;
  gap: 15px;
  font-size: 0.85rem;
  color: #666;
  margin-bottom: 8px;
}

.item-location,
.item-features {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 0.85rem;
  color: #666;
  margin-bottom: 4px;
}

.item-location .el-icon,
.item-features .el-icon {
  font-size: 0.9rem;
  color: #409eff;
}

/* 特征文本最多显示两行 */
.features-text {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  text-overflow: ellipsis;
  line-height: 1.5;
  max-height: 3em;
}

/* 线索类型标签样式 */
.item-clue-type {
  display: flex;
  gap: 8px;
  margin: 8px 0;
  flex-wrap: wrap;
}

/* 线索内容样式 */
.item-clue-content {
  display: flex;
  align-items: flex-start;
  gap: 5px;
  font-size: 0.85rem;
  color: #666;
  margin-bottom: 6px;
}

/* 线索内容文本最多显示两行 */
.clue-content-text {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  text-overflow: ellipsis;
  line-height: 1.5;
  max-height: 3em;
  flex: 1;
}

/* 线索来源样式 */
.item-clue-source {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 0.85rem;
  color: #666;
  margin-bottom: 6px;
}

/* 联系方式样式 */
.contact-info {
  color: #409eff;
  font-size: 0.8rem;
}

/* 线索提交者样式 */
.item-clue-submitter {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 0.85rem;
  color: #666;
  margin-bottom: 6px;
}

.loading-indicator {
  padding: 20px 0;
}

.empty-list {
  padding: 40px 0;
}

/* 详情弹窗样式 */
.missing-detail {
  padding: 10px 0;
}

.detail-item {
  margin-bottom: 15px;
  display: flex;
  align-items: flex-start;
}

.detail-item .label {
  font-weight: bold;
  width: 80px;
  color: #333;
  flex-shrink: 0;
}

.detail-item .value {
  color: #666;
  flex: 1;
  line-height: 1.5;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .stats-cards {
    grid-template-columns: 1fr;
  }

  .charts-section {
    grid-template-columns: 1fr;
  }

  .stat-content {
    flex-direction: column;
    text-align: center;
  }

  .stat-icon {
    margin-top: 15px;
  }

  .recent-item {
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;
  }

  .item-meta {
    flex-direction: column;
    gap: 5px;
  }
}
</style>
