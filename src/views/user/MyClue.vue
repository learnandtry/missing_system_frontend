<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/userStore'
import { getMyClueList } from '@/api/clue'
import { ElMessage } from 'element-plus'

// 路由实例
const router = useRouter()
// 用户状态管理
const userStore = useUserStore()

// 加载状态
const loading = ref(true)
// 我的线索列表数据
const myClueList = ref([])
// 分页信息
const pageInfo = reactive({
  currentPage: 1,
  pageSize: 10,
  total: 0,
})
// 搜索条件
const searchForm = reactive({
  missingName: '',
  status: '',
})

// 获取我的线索列表
const fetchMyClues = async () => {
  try {
    const params = {
      missingName: searchForm.missingName,
      status: searchForm.status,
      pageNum: pageInfo.currentPage,
      pageSize: pageInfo.pageSize,
    }
    const res = await getMyClueList(userStore.userId, params)
    if (res.code === 200) {
      myClueList.value = res.data.records
      pageInfo.total = res.data.total
    }
  } catch (error) {
    console.error('获取我的线索列表失败', error)
    ElMessage.error('获取数据失败')
  } finally {
    loading.value = false
  }
}

// 页面加载时初始化
onMounted(() => {
  // 检查登录状态
  if (!userStore.userId) {
    ElMessage.warning('请先登录')
    userStore.showLogin()
    router.push('/home')
    return
  }
  fetchMyClues()
})

// 搜索
const handleSearch = () => {
  pageInfo.currentPage = 1
  fetchMyClues()
}

// 重置搜索
const resetSearch = () => {
  searchForm.missingName = ''
  searchForm.status = ''
  pageInfo.currentPage = 1
  fetchMyClues()
}

// 查看失踪人员详情
const goToMissingDetail = (missingId) => {
  router.push(`/missing/detail/${missingId}`)
}

// 分页大小变化
const handleSizeChange = (size) => {
  pageInfo.pageSize = size
  fetchMyClues()
}

// 分页页码变化
const handleCurrentChange = (page) => {
  pageInfo.currentPage = page
  fetchMyClues()
}

// 格式化状态文本
const formatStatus = (status) => {
  switch (status) {
    case 0:
      return '待处理'
    case 1:
      return '已核实'
    case 2:
      return '无效线索'
    default:
      return '未知'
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
      return 'warning'
    default:
      return ''
  }
}
</script>

<template>
  <div class="my-clue-container">
    <el-card v-loading="loading">
      <template v-slot:header>
        <div>
          <h2>我的线索</h2>
        </div>
      </template>

      <!-- 搜索区域 -->
      <el-form :inline="true" :model="searchForm" class="search-form">
        <el-form-item label="失踪人员">
          <el-input v-model="searchForm.missingName" placeholder="请输入失踪人员姓名"></el-input>
        </el-form-item>
        <el-form-item label="线索状态">
          <el-select v-model="searchForm.status" placeholder="请选择状态">
            <el-option label="全部" value=""></el-option>
            <el-option label="待处理" value="0"></el-option>
            <el-option label="已核实" value="1"></el-option>
            <el-option label="无效线索" value="2"></el-option>
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">搜索</el-button>
          <el-button @click="resetSearch">重置</el-button>
        </el-form-item>
      </el-form>

      <!-- 列表区域 -->
      <el-table
        :data="myClueList"
        border
        style="width: 100%; margin-top: 20px"
        empty-text="暂无线索记录"
      >
        <el-table-column prop="missingName" label="失踪人员" width="150"></el-table-column>
        <el-table-column prop="content" label="线索内容" min-width="300">
          <template #default="scope">
            <el-tooltip :content="scope.row.content" placement="top">
              <div class="clue-content">{{ scope.row.content }}</div>
            </el-tooltip>
          </template>
        </el-table-column>
        <el-table-column prop="contactInfo" label="联系方式" width="150"></el-table-column>
        <el-table-column label="线索状态" width="120">
          <template #default="scope">
            <el-tag :type="getStatusTagType(scope.row.status)">
              {{ formatStatus(scope.row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createTime" label="提交时间" width="180"></el-table-column>
        <el-table-column label="操作" width="120">
          <template #default="scope">
            <el-button type="text" @click="goToMissingDetail(scope.row.missingId)">
              查看详情
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <div class="pagination-container" v-if="pageInfo.total > 0">
        <el-pagination
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
          :current-page="pageInfo.currentPage"
          :page-sizes="[10, 20, 50]"
          :page-size="pageInfo.pageSize"
          layout="total, sizes, prev, pager, next, jumper"
          :total="pageInfo.total"
        ></el-pagination>
      </div>
    </el-card>
  </div>
</template>

<style scoped>
.my-clue-container {
  width: 100%;
}

.search-form {
  margin-bottom: 10px;
}

.pagination-container {
  margin-top: 20px;
  text-align: right;
}

.clue-content {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.el-tag {
  margin: 0 2px;
}
</style>
