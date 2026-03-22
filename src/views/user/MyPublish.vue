<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/userStore'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getMyPublish, deleteMissingPerson } from '@/api/missing'

// 路由实例
const router = useRouter()
// 用户状态管理
const userStore = useUserStore()

// 加载状态
const loading = ref(true)
// 我的发布列表数据（变量名修改）
const myPublishList = ref([])
// 分页信息
const pageInfo = reactive({
  currentPage: 1,
  pageSize: 10,
  total: 0,
})
// 搜索条件（状态字段适配发布状态）
const searchForm = reactive({
  missingName: '',
  status: '', // 0-已发布，1-已下架
})

// 获取我的发布列表
const fetchMyPublishes = async () => {
  try {
    const params = {
      page: pageInfo.currentPage,
      size: pageInfo.pageSize,
    }
    const res = await getMyPublish(userStore.userId, params)
    if (res.code === 200) {
      myPublishList.value = res.data.records
      pageInfo.total = res.data.total
    }
  } catch (error) {
    console.error('获取我的发布列表失败', error)
    ElMessage.error('获取发布数据失败')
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
  fetchMyPublishes() // 调用发布数据接口
})

// 搜索
const handleSearch = () => {
  pageInfo.currentPage = 1
  fetchMyPublishes()
}

// 重置搜索
const resetSearch = () => {
  searchForm.missingName = ''
  searchForm.status = ''
  pageInfo.currentPage = 1
  fetchMyPublishes()
}

// 查看发布详情
const goToMissingDetail = (missingId) => {
  router.push(`/missing/detail/${missingId}`)
}

// 删除发布
const handleDelete = async (row) => {
  try {
    await ElMessageBox.confirm('确定要删除这条发布吗？', '警告', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    })
    const res = await deleteMissingPerson(userStore.userId, row.id)
    if (res.code === 200) {
      ElMessage.success('删除成功')
      fetchMyPublishes()
    } else {
      ElMessage.error(res.msg || '删除失败')
    }
  } catch (error) {
    if (error === 'cancel') return
    ElMessage.error('删除失败：' + error.message)
  }
}

// 分页大小变化
const handleSizeChange = (size) => {
  pageInfo.pageSize = size
  fetchMyPublishes()
}

// 分页页码变化
const handleCurrentChange = (page) => {
  pageInfo.currentPage = page
  fetchMyPublishes()
}

// 格式化发布状态文本（适配发布业务）
const formatStatus = (status) => {
  switch (status) {
    case 0:
      return '已发布'
    case 1:
      return '已下架'
    default:
      return '未知'
  }
}

// 格式化发布状态标签类型
const getStatusTagType = (status) => {
  switch (status) {
    case 0:
      return 'success' // 已发布-绿色
    case 1:
      return 'info' // 已下架-蓝色
    default:
      return ''
  }
}
</script>
<template>
  <div class="my-publish-container">
    <el-card v-loading="loading">
      <template v-slot:header>
        <div>
          <h2>我的发布</h2>
        </div>
      </template>

      <!-- 搜索区域 -->
      <el-form :inline="true" :model="searchForm" class="search-form">
        <el-form-item label="失踪人员">
          <el-input v-model="searchForm.missingName" placeholder="请输入失踪人员姓名"></el-input>
        </el-form-item>
        <el-form-item label="发布状态">
          <el-select v-model="searchForm.status" placeholder="请选择状态">
            <el-option label="全部" value=""></el-option>
            <el-option label="已发布" value="0"></el-option>
            <el-option label="已下架" value="1"></el-option>
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">搜索</el-button>
          <el-button @click="resetSearch">重置</el-button>
        </el-form-item>
      </el-form>

      <!-- 列表区域 -->
      <el-table
        :data="myPublishList"
        border
        style="width: 100%; margin-top: 20px"
        empty-text="暂无发布记录"
      >
        <el-table-column prop="missingName" label="失踪人员姓名" width="150"></el-table-column>
        <el-table-column prop="missingAge" label="年龄" width="80"></el-table-column>
        <el-table-column prop="missingGender" label="性别" width="80">
          <template #default="scope">
            {{ scope.row.missingGender === 0 ? '男' : '女' }}
          </template>
        </el-table-column>
        <el-table-column prop="publishTime" label="发布时间" width="180"></el-table-column>
        <el-table-column label="发布状态" width="120">
          <template #default="scope">
            <el-tag :type="getStatusTagType(scope.row.status)">
              {{ formatStatus(scope.row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200">
          <template #default="scope">
            <el-button
              type="text"
              @click="goToMissingDetail(scope.row.id)"
              style="margin-right: 10px"
            >
              查看详情
            </el-button>
            <el-button type="text" @click="handleDelete(scope.row)"> 删除 </el-button>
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
.my-publish-container {
  width: 100%;
  padding: 20px;
}

.search-form {
  margin-bottom: 10px;
}

.pagination-container {
  margin-top: 20px;
  text-align: right;
}

.el-tag {
  margin: 0 2px;
}
</style>
