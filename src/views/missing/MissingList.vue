<script setup>
import { ref, onMounted, nextTick, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage, ElLoading, ElButton, ElPagination } from 'element-plus'
import { User, Location, Calendar, Document, ArrowRight } from '@element-plus/icons-vue'
import { getMissingList, searchMissingPersons } from '@/api/missing'

// 分页和筛选相关状态
const page = ref(1)
const size = ref(10)
const total = ref(0)
const loading = ref(false)
const filterForm = ref({ region: '' })
const missingList = ref([])
const router = useRouter()
const route = useRoute()
const keyword = ref('')

// 地区选项
const regions = ref([
  { label: '中国', shortLabel: '中国', value: 'china' },
  { label: '北京市', shortLabel: '北京', value: 'beijing' },
  { label: '天津市', shortLabel: '天津', value: 'tianjin' },
  { label: '河北省', shortLabel: '河北', value: 'hebei' },
  { label: '山西省', shortLabel: '山西', value: 'shanxi' },
  { label: '内蒙古自治区', shortLabel: '内蒙古', value: 'neimenggu' },
  { label: '辽宁省', shortLabel: '辽宁', value: 'liaoning' },
  { label: '吉林省', shortLabel: '吉林', value: 'jilin' },
  { label: '黑龙江省', shortLabel: '黑龙江', value: 'heilongjiang' },
  { label: '上海市', shortLabel: '上海', value: 'shanghai' },
  { label: '江苏省', shortLabel: '江苏', value: 'jiangsu' },
  { label: '浙江省', shortLabel: '浙江', value: 'zhejiang' },
  { label: '安徽省', shortLabel: '安徽', value: 'anhui' },
  { label: '福建省', shortLabel: '福建', value: 'fujian' },
  { label: '江西省', shortLabel: '江西', value: 'jiangxi' },
  { label: '山东省', shortLabel: '山东', value: 'shandong' },
  { label: '河南省', shortLabel: '河南', value: 'henan' },
  { label: '湖北省', shortLabel: '湖北', value: 'hubei' },
  { label: '湖南省', shortLabel: '湖南', value: 'hunan' },
  { label: '广东省', shortLabel: '广东', value: 'guangdong' },
  { label: '广西壮族自治区', shortLabel: '广西', value: 'guangxi' },
  { label: '海南省', shortLabel: '海南', value: 'hainan' },
  { label: '重庆市', shortLabel: '重庆', value: 'chongqing' },
  { label: '四川省', shortLabel: '四川', value: 'sichuan' },
  { label: '贵州省', shortLabel: '贵州', value: 'guizhou' },
  { label: '云南省', shortLabel: '云南', value: 'yunnan' },
  { label: '西藏自治区', shortLabel: '西藏', value: 'xizang' },
  { label: '陕西省', shortLabel: '陕西', value: 'shaanxi' },
  { label: '甘肃省', shortLabel: '甘肃', value: 'gansu' },
  { label: '青海省', shortLabel: '青海', value: 'qinghai' },
  { label: '宁夏回族自治区', shortLabel: '宁夏', value: 'ningxia' },
  { label: '新疆维吾尔自治区', shortLabel: '新疆', value: 'xinjiang' },
  { label: '香港特别行政区', shortLabel: '香港', value: 'hongkong' },
  { label: '澳门特别行政区', shortLabel: '澳门', value: 'macau' },
  { label: '台湾省', shortLabel: '台湾', value: 'taiwan' },
])

// 提取公共方法：触发筛选
const triggerFilter = (type, value) => {
  filterForm.value[type] = value
  page.value = 1
  loadData()
}

// 查看详情
const viewDetail = (id) => {
  router.push(`/missing/detail/${id}`)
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

// 加载寻亲数据
const loadData = async () => {
  loading.value = true
  const loadingInstance = ElLoading.service({
    target: '.missing-list-container',
    text: '正在加载数据...',
    background: 'rgba(255, 255, 255, 0.8)',
  })

  try {
    // 构建查询参数
    const params = {
      page: page.value,
      size: size.value,
    }

    // 如果选择了地区，添加地区筛选条件
    if (filterForm.value.region) {
      const provinceName = regionToProvince[filterForm.value.region]
      if (provinceName) {
        params.missingLocation = provinceName
      }
    }

    // 如果有搜索关键词，添加关键词筛选条件
    if (keyword.value) {
      params.keyword = keyword.value
    }

    // 调用真实API
    const res = await searchMissingPersons(params)

    if (res.code !== 200) {
      ElMessage.error(res.msg || '加载数据失败')
      return
    }

    // 处理返回数据
    missingList.value = res.data.records || []
    total.value = res.data.total || 0
  } catch (error) {
    console.error('加载寻亲信息失败:', error)
    ElMessage.error('网络错误，无法加载数据')
  } finally {
    loading.value = false
    loadingInstance.close()
  }
}

onMounted(() => {
  // 从路由参数中获取搜索关键词
  if (route.query.keyword) {
    keyword.value = route.query.keyword
  }
  loadData()
})

// 监听路由参数变化
watch(
  () => route.query.keyword,
  (newKeyword) => {
    keyword.value = newKeyword || ''
    page.value = 1
    loadData()
  },
)

// 选择地区
const selectRegion = (region) => {
  triggerFilter('region', region === filterForm.value.region ? '' : region)
}

// 高德地图核心配置（修复悬浮交互）
const showAmap = ref(false)
let amapInstance = null
const amapKey = '2c34aecc56356c74c3a91f3459ba5363' // 替换为你的高德Key
const amapSecurityCode = '你的高德安全密钥' // 2021年后Key必需
let colors = {} // 省份颜色缓存
let tooltip = null // 悬浮提示实例
let districtLayer = null // 行政区图层实例（新增：用于事件解绑）

// 1. 全局配置高德安全密钥
if (!window._AMapSecurityConfig && amapSecurityCode) {
  window._AMapSecurityConfig = {
    securityJsCode: amapSecurityCode,
  }
}

// 省份编码到地区名称的映射
const provinceCodeToName = {
  110000: '北京',
  120000: '天津',
  130000: '河北',
  140000: '山西',
  150000: '内蒙古',
  210000: '辽宁',
  220000: '吉林',
  230000: '黑龙江',
  310000: '上海',
  320000: '江苏',
  330000: '浙江',
  340000: '安徽',
  350000: '福建',
  360000: '江西',
  370000: '山东',
  410000: '河南',
  420000: '湖北',
  430000: '湖南',
  440000: '广东',
  450000: '广西',
  460000: '海南',
  500000: '重庆',
  510000: '四川',
  520000: '贵州',
  530000: '云南',
  540000: '西藏',
  610000: '陕西',
  620000: '甘肃',
  630000: '青海',
  640000: '宁夏',
  650000: '新疆',
  710000: '台湾',
  810000: '香港',
  820000: '澳门',
}

// 地区值到省份名称的映射，用于筛选数据
const regionToProvince = {
  beijing: '北京',
  tianjin: '天津',
  hebei: '河北',
  shanxi: '山西',
  neimenggu: '内蒙古',
  liaoning: '辽宁',
  jilin: '吉林',
  heilongjiang: '黑龙江',
  shanghai: '上海',
  jiangsu: '江苏',
  zhejiang: '浙江',
  anhui: '安徽',
  fujian: '福建',
  jiangxi: '江西',
  shandong: '山东',
  henan: '河南',
  hubei: '湖北',
  hunan: '湖南',
  guangdong: '广东',
  guangxi: '广西',
  hainan: '海南',
  chongqing: '重庆',
  sichuan: '四川',
  guizhou: '贵州',
  yunnan: '云南',
  xizang: '西藏',
  shaanxi: '陕西',
  gansu: '甘肃',
  qinghai: '青海',
  ningxia: '宁夏',
  xinjiang: '新疆',
  hongkong: '香港',
  macau: '澳门',
  taiwan: '台湾',
}

// 2. 省份失踪人数数据
const MissingPersonCount = {
  520000: 85, // 贵州
  540000: 32, // 西藏
  530000: 126, // 云南
  500000: 158, // 重庆
  360000: 142, // 江西
  340000: 165, // 安徽
  510000: 218, // 四川
  350000: 138, // 福建
  430000: 176, // 湖南
  420000: 152, // 湖北
  410000: 235, // 河南
  330000: 148, // 浙江
  640000: 28, // 宁夏
  650000: 76, // 新疆
  440000: 286, // 广东
  370000: 228, // 山东
  450000: 98, // 广西
  630000: 18, // 青海
  320000: 185, // 江苏
  140000: 65, // 山西
  460000: 42, // 海南
  310000: 92, // 上海
  110000: 78, // 北京
  130000: 115, // 河北
  230000: 58, // 黑龙江
  220000: 45, // 吉林
  210000: 89, // 辽宁
  150000: 52, // 内蒙古
  120000: 36, // 天津
  620000: 48, // 甘肃
  610000: 105, // 陕西
  710000: 45, // 台湾
  810000: 18, // 香港
  820000: 8, // 澳门
}

// 3. 根据失踪人数生成省份颜色
const getColorByMissingCount = (adcode) => {
  if (!colors[adcode]) {
    const count = MissingPersonCount[adcode]
    const maxCount = 300
    if (!count) {
      colors[adcode] = 'rgb(227,227,227)'
    } else {
      const r = Math.min(255, 200 + Math.floor((count / maxCount) * 55))
      const g = Math.max(20, 200 - Math.floor((count / maxCount) * 180))
      const b = Math.max(20, 200 - Math.floor((count / maxCount) * 180))
      colors[adcode] = `rgb(${r},${g},${b})`
    }
  }
  return colors[adcode]
}

// 4. 修复：鼠标悬浮事件处理（正确获取省份数据）
const handleProvinceMouseOver = (e) => {
  // 从事件中获取省份属性（高德官方推荐方式）
  const provinceData = e.target.getData()
  const adcode = provinceData.adcode_pro
  const provinceName = provinceData.name_pro
  const count = MissingPersonCount[adcode] || 0

  // 初始化提示框
  if (!tooltip) {
    tooltip = new window.AMap.ToolTip({
      offset: new window.AMap.Pixel(10, 20), // 偏移避免遮挡鼠标
      autoMove: true,
      closeWhenClickMap: false,
    })
  }

  // 更新提示框内容和位置
  tooltip.setContent(`
    <div class="amap-tooltip">
      <div class="tooltip-province">${provinceName}</div>
      <div class="tooltip-count">失踪人数：<span class="count-number">${count}</span>人</div>
    </div>
  `)
  tooltip.setPosition(e.lnglat) // 基于鼠标位置定位
  tooltip.open(amapInstance)
}

// 5. 修复：鼠标移开事件处理
const handleProvinceMouseOut = () => {
  if (tooltip) {
    tooltip.close()
  }
}

// 6. 省份点击事件处理
const handleProvinceClick = (e) => {
  // 从事件中获取省份属性
  const provinceData = e.target.getData()
  const adcode = provinceData.adcode_pro
  const provinceName = provinceData.name_pro

  // 找到对应的地区值
  const regionItem = regions.value.find((item) => item.label.includes(provinceName))
  if (regionItem) {
    // 筛选该省份的案例
    selectRegion(regionItem.value)
    ElMessage.success(`已筛选${provinceName}的失踪人员案例`)
  }
}

// 6. 加载高德SDK及依赖
const loadAmapResources = () => {
  return new Promise((resolve, reject) => {
    const requiredPlugins = ['DistrictLayer', 'Scale', 'ToolBar']
    if (window.AMap && requiredPlugins.every((plugin) => window.AMap[plugin])) {
      loadChinaPpData()
        .then(() => resolve(window.AMap))
        .catch(reject)
      return
    }

    if (window.initAmapSDKCallback) delete window.initAmapSDKCallback
    const sdkScript = document.createElement('script')
    sdkScript.src = `https://webapi.amap.com/maps?v=1.4.15&key=${amapKey}&plugin=AMap.${requiredPlugins.join(',AMap.')}&callback=initAmapSDKCallback`
    sdkScript.type = 'text/javascript'
    sdkScript.crossOrigin = 'anonymous'
    sdkScript.onerror = () => {
      document.head.removeChild(sdkScript)
      reject(new Error('高德地图SDK加载失败'))
    }
    document.head.appendChild(sdkScript)

    window.initAmapSDKCallback = () => {
      const missingPlugins = requiredPlugins.filter((plugin) => !window.AMap[plugin])
      if (missingPlugins.length === 0) {
        loadChinaPpData()
          .then(() => resolve(window.AMap))
          .catch(reject)
      } else {
        reject(new Error(`缺少插件：${missingPlugins.join(', ')}`))
      }
    }
  })
}

// 7. 加载省份标签数据
const loadChinaPpData = () => {
  return new Promise((resolve, reject) => {
    if (window.LabelsData) {
      resolve()
      return
    }

    const ppScript = document.createElement('script')
    ppScript.src = 'https://a.amap.com/jsapi_demos/static/demo-center/data/china-pp.js'
    ppScript.type = 'text/javascript'
    ppScript.crossOrigin = 'anonymous'
    ppScript.onload = resolve
    ppScript.onerror = () => {
      document.head.removeChild(ppScript)
      reject(new Error('省份标签数据加载失败'))
    }
    document.head.appendChild(ppScript)
  })
}

// 8. 修复：初始化地图（正确绑定图层事件）
const initAmap = async () => {
  destroyMapInstance()
  colors = {}

  try {
    const AMap = await loadAmapResources()
    const mapContainer = document.getElementById('amap-container')
    if (!mapContainer) throw new Error('地图容器不存在')

    // 1. 创建行政区图层（移除styles中的事件配置）
    districtLayer = new AMap.DistrictLayer.Country({
      zIndex: 10,
      SOC: 'CHN',
      depth: 1,
      styles: {
        'nation-stroke': '#333',
        'coastline-stroke': '#666',
        'province-stroke': '#fff',
        fill: (props) => getColorByMissingCount(props.adcode_pro), // 仅保留颜色配置
      },
    })

    // 2. 创建地图实例
    amapInstance = new AMap.Map(mapContainer, {
      zooms: [4, 8],
      center: [106.122082, 33.719192],
      zoom: 4,
      isHotspot: false,
      defaultCursor: 'pointer',
      layers: [districtLayer],
      viewMode: '2D',
      resizeEnable: true,
    })

    // 3. 修复：在地图实例上监听DistrictLayer的鼠标事件（官方正确方式）
    amapInstance.on('districtlayer.mouseover', handleProvinceMouseOver)
    amapInstance.on('districtlayer.mouseout', handleProvinceMouseOut)
    amapInstance.on('districtlayer.click', handleProvinceClick)

    // 4. 添加地图控件
    amapInstance.addControl(new AMap.Scale({ position: 'LB' }))
    amapInstance.addControl(new AMap.ToolBar({ liteStyle: true, position: 'RB' }))

    // 5. 添加省份名称标签
    amapInstance.on('complete', () => {
      const labelsLayer = new AMap.LabelsLayer({ collision: false, animation: true })
      window.LabelsData.forEach((label) => {
        labelsLayer.add(new AMap.LabelMarker(label))
      })
      amapInstance.add(labelsLayer)
      const mcodeEl = document.querySelector('.amap-mcode')
      if (mcodeEl) mcodeEl.innerHTML = '-GS(2021)648号'
    })
  } catch (error) {
    console.error('地图初始化失败:', error)
    ElMessage.error(`地图加载失败：${error.message}`)
    destroyMapInstance()
  }
}

// 9. 修复：销毁地图时解绑事件（避免内存泄漏）
const destroyMapInstance = () => {
  if (amapInstance) {
    try {
      // 解绑事件（关键：避免重复绑定）
      amapInstance.off('districtlayer.mouseover', handleProvinceMouseOver)
      amapInstance.off('districtlayer.mouseout', handleProvinceMouseOut)
      amapInstance.off('districtlayer.click', handleProvinceClick)
      amapInstance.destroy()
      // 销毁提示框和图层
      if (tooltip) tooltip.destroy()
      if (districtLayer) districtLayer = null
    } catch (error) {
      console.error('销毁地图失败:', error)
    } finally {
      amapInstance = null
      tooltip = null
    }
  }
}

// 10. 显示地图
const handleShowAmap = async () => {
  showAmap.value = true
  await nextTick()
  initAmap()
}

// 11. 关闭地图
const handleCloseAmap = () => {
  showAmap.value = false
  destroyMapInstance()
}

// 处理分页变化
const handlePageChange = (currentPage) => {
  page.value = currentPage
  loadData()
}

// 处理每页条数变化
const handleSizeChange = (pageSize) => {
  size.value = pageSize
  page.value = 1
  loadData()
}
</script>

<template>
  <div class="missing-list-container">
    <!-- 地图控制区 -->
    <div class="map-control-area">
      <el-button
        type="primary"
        @click="handleShowAmap"
        style="margin-bottom: 15px; background-color: #e53935; border: none"
        :loading="loading"
        icon="el-icon-user-follow"
      >
        点击显示全国省份失踪人数地图
      </el-button>

      <!-- 地图容器 -->
      <div class="amap-container" v-if="showAmap">
        <div class="map-header">
          <span class="map-title">全国省份失踪人数分布地图</span>
          <div class="color-legend">
            <span class="legend-item"> <span class="color-block light"></span> 失踪人数少 </span>
            <span class="legend-item"> <span class="color-block dark"></span> 失踪人数多 </span>
          </div>
          <el-button link @click="handleCloseAmap" class="close-btn" title="关闭地图">
            ×
          </el-button>
        </div>
        <div id="amap-container" class="map-content"></div>
      </div>
    </div>

    <!-- 地区筛选栏 -->
    <div class="filter-bar region-filter">
      <div class="filter-title">全国寻人：</div>
      <div
        v-for="item in regions"
        :key="item.value"
        class="filter-tag"
        :class="{
          active:
            filterForm.region === item.value || (!filterForm.region && item.value === 'china'),
        }"
        @click="selectRegion(item.value)"
      >
        {{ item.label }}
      </div>
    </div>

    <!-- 寻亲数据展示区 -->
    <div class="missing-data-area">
      <div v-if="loading" class="loading-container">
        <el-skeleton :rows="5" animated />
      </div>
      <div v-else-if="missingList.length === 0" class="empty-container">
        <i class="el-icon-search"></i> 暂无符合条件的寻亲数据
      </div>
      <div v-else class="missing-list">
        <div
          v-for="person in missingList"
          :key="person.id"
          class="missing-item"
          @click="viewDetail(person.id)"
        >
          <!-- 图片区域 - 优化为更大尺寸和更好的视觉效果 -->
          <div class="item-image-wrapper">
            <div class="item-image">
              <img
                v-if="person.imageUrls && person.imageUrls.length > 0"
                :src="person.imageUrls[0]"
                :alt="person.name"
                class="person-avatar"
                loading="lazy"
              />
              <img
                v-else
                :src="'/api/images/missing/dd.jpg'"
                :alt="person.name"
                class="person-avatar"
              />
            </div>
          </div>

          <!-- 信息区域 - 优化排版和视觉层次 -->
          <div class="item-info">
            <div class="name-section">
              <h4 class="person-name">{{ person.name }}</h4>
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
                @click.stop="viewDetail(person.id)"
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
      <div class="pagination-container" v-if="total > 0">
        <el-pagination
          @current-change="handlePageChange"
          @size-change="handleSizeChange"
          v-model:current-page="page"
          v-model:page-size="size"
          layout="total, sizes, prev, pager, next, jumper"
          :page-sizes="[10, 20, 30, 40]"
          :total="total"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
/* 全局容器样式 */
.missing-list-container {
  padding: 20px;
  --primary-color: #e53935;
  --border-color: #e5e7eb;
  --text-gray: #64748b;
}

/* 地图控制区 */
.map-control-area {
  margin-bottom: 25px;
  text-align: center;
}

.amap-container {
  width: 100%;
  height: 600px;
  background-color: #fff;
  border-radius: 12px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
  overflow: hidden;
  position: relative;
  z-index: 10;
  margin-top: 15px;
}

.map-header {
  display: flex;
  align-items: center;
  padding: 12px 20px;
  border-bottom: 1px solid var(--border-color);
  background-color: #fafafa;
  z-index: 20;
  flex-wrap: wrap;
}

.map-title {
  font-size: 14px;
  font-weight: 500;
  color: #333;
}

.color-legend {
  margin-left: 20px;
  display: flex;
  gap: 15px;
  font-size: 12px;
  color: var(--text-gray);
  margin-top: 4px;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 5px;
}

.color-block {
  width: 16px;
  height: 16px;
  border-radius: 2px;
}

.color-block.light {
  background-color: rgb(255, 200, 200);
}

.color-block.dark {
  background-color: rgb(220, 20, 20);
}

.close-btn {
  color: var(--text-gray);
  margin-left: auto;
  padding: 0;
  font-size: 18px;
  transition: color 0.2s;
}

.close-btn:hover {
  color: #333;
  background: transparent;
}

/* 地图渲染核心区域 */
.map-content {
  width: 100%;
  height: calc(100% - 46px);
  position: relative;
  z-index: 10;
}

/* 悬浮提示框样式（确保可见性） */
.amap-tooltip {
  padding: 10px 12px;
  background: #fff;
  border: 1px solid #e53935;
  border-radius: 6px;
  box-shadow: 0 3px 8px rgba(229, 57, 53, 0.15);
  min-width: 120px;
  z-index: 1000; /* 提高层级避免被遮挡 */
}

.tooltip-province {
  font-size: 14px;
  font-weight: 500;
  color: #333;
  margin-bottom: 6px;
}

.tooltip-count {
  font-size: 13px;
  color: var(--text-gray);
}

.count-number {
  font-size: 16px;
  font-weight: 600;
  color: var(--primary-color);
}

/* 筛选栏样式 */
.filter-bar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 12px;
  padding: 12px 15px;
  background-color: #fff;
  border-radius: 6px;
  margin-bottom: 15px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
}

.filter-title {
  font-weight: 500;
  color: var(--primary-color);
  white-space: nowrap;
  font-size: 14px;
}

.filter-tag {
  padding: 8px 16px;
  border-radius: 20px;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.3s ease;
  color: var(--text-gray);
  border: 1px solid #e5e7eb;
  background-color: #ffffff;
  font-weight: 500;
}

.filter-tag:hover {
  color: var(--primary-color);
  border-color: var(--primary-color);
  background-color: #fef7f7;
  transform: translateY(-1px);
  box-shadow: 0 2px 6px rgba(229, 57, 53, 0.1);
}

.filter-tag.active {
  background-color: var(--primary-color);
  color: white;
  border-color: var(--primary-color);
  box-shadow: 0 3px 8px rgba(229, 57, 53, 0.2);
  transform: translateY(-1px);
}

/* 数据展示区 */
.missing-data-area {
  margin-top: 15px;
  padding: 40px 20px;
  background-color: #fff;
  border-radius: 6px;
  border: 1px solid var(--border-color);
  text-align: center;
}

.empty-tip {
  color: var(--text-gray);
  font-size: 14px;
}

.empty-tip .el-icon-info,
.empty-tip .el-icon-search {
  margin-right: 8px;
  font-size: 16px;
}

/* 数据展示区样式 */
.missing-data-area {
  margin-top: 15px;
  background-color: #fff;
  border-radius: 6px;
  border: 1px solid var(--border-color);
  padding: 20px;
}

/* 加载状态 */
.loading-container {
  padding: 20px 0;
}

/* 空状态 */
.empty-container {
  text-align: center;
  padding: 80px 20px;
  color: var(--text-gray);
  background-color: #fafafa;
  border-radius: 12px;
  margin: 20px 0;
}

.empty-container .el-icon-search {
  font-size: 48px;
  margin-bottom: 16px;
  color: #e53935;
  opacity: 0.3;
}

/* 失踪人员列表 */
.missing-list {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 24px;
}

/* 失踪人员项 */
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
  min-height: auto;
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
  background-color: #fff;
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
  object-position: top;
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

/* 人员信息 */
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

/* 人员姓名 */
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

/* 人员详情 */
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

/* 特征信息 */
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

.detail-item {
  display: flex;
  align-items: center;
  gap: 6px;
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
  padding: 10px 0;
}

/* 移动端适配 */
@media (max-width: 1200px) {
  .missing-list {
    grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
    gap: 20px;
  }
}

@media (max-width: 768px) {
  .filter-title {
    width: 100%;
    margin-bottom: 8px;
    padding-bottom: 8px;
    border-bottom: 1px dashed var(--border-color);
  }

  .amap-container {
    height: 400px;
  }

  .color-legend {
    margin-left: 0;
    margin-top: 8px;
    width: 100%;
  }

  .missing-list-container {
    padding: 12px;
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

  .pagination-container {
    justify-content: center;
  }
}
</style>
