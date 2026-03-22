<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { getAllUsers, updateUserStatus, deleteUser } from '@/api/admin'
import { ElMessage, ElMessageBox } from 'element-plus'

// 路由实例
const router = useRouter()

// 加载状态
const loading = ref(true)
// 用户列表数据
const userList = ref([])
// 分页信息
const pageInfo = reactive({
  currentPage: 1,
  pageSize: 10,
  total: 0,
})
// 搜索条件
const searchForm = reactive({
  username: '',
  status: '',
})

// 获取用户列表
const fetchUserList = async () => {
  try {
    const params = {
      username: searchForm.username,
      status: searchForm.status,
      pageNum: pageInfo.currentPage,
      pageSize: pageInfo.pageSize,
    }
    const res = await getAllUsers(params)
    if (res.code === 200) {
      userList.value = res.data.records
      pageInfo.total = res.data.total
    }
  } catch (error) {
    console.error('获取用户列表失败', error)
    ElMessage.error('获取数据失败')
  } finally {
    loading.value = false
  }
}

// 页面加载时初始化
onMounted(() => {
  fetchUserList()
})

// 搜索
const handleSearch = () => {
  pageInfo.currentPage = 1
  fetchUserList()
}

// 重置搜索
const resetSearch = () => {
  searchForm.username = ''
  searchForm.status = ''
  pageInfo.currentPage = 1
  fetchUserList()
}

// 切换用户状态（启用/禁用）
const toggleUserStatus = (id, currentStatus) => {
  const newStatus = currentStatus === 1 ? 0 : 1
  const statusText = newStatus === 1 ? '启用' : '禁用'

  ElMessageBox.confirm(`确定要${statusText}该用户吗？`, '确认操作', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(async () => {
      try {
        const res = await updateUserStatus(id, newStatus)
        if (res.code === 200) {
          ElMessage.success(`${statusText}成功`)
          fetchUserList() // 重新加载列表
        }
      } catch (error) {
        ElMessage.error(`${statusText}失败`)
      }
    })
    .catch(() => {
      // 取消操作
    })
}

// 删除用户
const handleDeleteUser = (id, username) => {
  ElMessageBox.confirm(`确定要删除用户"${username}"吗？此操作不可恢复！`, '确认删除', {
    confirmButtonText: '确定删除',
    cancelButtonText: '取消',
    type: 'error',
  })
    .then(async () => {
      try {
        console.log('删除用户请求，id:', id)
        const res = await deleteUser(id)
        console.log('删除用户响应:', res)
        if (res.code === 200) {
          ElMessage.success('删除成功')
          fetchUserList() // 重新加载列表
        } else {
          ElMessage.error(res.message || '删除失败')
        }
      } catch (error) {
        console.error('删除用户错误:', error)
        ElMessage.error('删除失败: ' + (error.message || '未知错误'))
      }
    })
    .catch((error) => {
      if (error !== 'cancel') {
        console.error('删除用户确认框错误:', error)
      }
      // 取消操作
    })
}

// 分页大小变化
const handleSizeChange = (size) => {
  pageInfo.pageSize = size
  fetchUserList()
}

// 分页页码变化
const handleCurrentChange = (page) => {
  pageInfo.currentPage = page
  fetchUserList()
}

// 格式化状态文本
const formatStatus = (status) => {
  return status === 1 ? '正常' : '禁用'
}

// 格式化状态标签类型
const getStatusTagType = (status) => {
  return status === 1 ? 'success' : 'danger'
}
</script>

<template>
  <div class="admin-page">
    <!-- 面包屑导航 -->
    <el-breadcrumb separator="/" class="breadcrumb">
      <el-breadcrumb-item :to="{ path: '/admin/dashboard' }">首页</el-breadcrumb-item>
      <el-breadcrumb-item>用户管理</el-breadcrumb-item>
    </el-breadcrumb>

    <!-- 页面标题 -->
    <div class="page-header">
      <h1>用户管理</h1>
      <p>管理系统所有用户账号</p>
    </div>

    <el-card v-loading="loading" class="content-card">
      <div slot="header" class="card-header">
        <h2>用户列表</h2>
      </div>

      <!-- 搜索区域 -->
      <el-form :inline="true" :model="searchForm" class="search-form">
        <el-form-item label="用户名">
          <el-input v-model="searchForm.username" placeholder="请输入用户名"></el-input>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="searchForm.status" placeholder="请选择状态">
            <el-option label="全部" value=""></el-option>
            <el-option label="正常" value="1"></el-option>
            <el-option label="禁用" value="0"></el-option>
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">搜索</el-button>
          <el-button @click="resetSearch">重置</el-button>
        </el-form-item>
      </el-form>

      <!-- 列表区域 -->
      <el-table
        :data="userList"
        border
        style="width: 100%; margin-top: 20px"
        empty-text="暂无用户记录"
      >
        <el-table-column type="index" label="序号" width="80"></el-table-column>
        <el-table-column prop="username" label="用户名" width="150"></el-table-column>
        <el-table-column prop="realName" label="真实姓名" width="120"></el-table-column>
        <el-table-column prop="phone" label="手机号" width="150"></el-table-column>
        <el-table-column prop="email" label="邮箱" width="200"></el-table-column>
        <el-table-column prop="role" label="角色" width="100">
          <template #default="scope">
            <el-tag :type="scope.row.role === 'admin' ? 'primary' : 'info'">
              {{ scope.row.role === 'admin' ? '管理员' : '普通用户' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="scope">
            <el-tag :type="getStatusTagType(scope.row.status)">
              {{ formatStatus(scope.row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createTime" label="注册时间" width="180"></el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="scope">
            <!-- 不能禁用或删除管理员 -->
            <el-button
              link
              :danger="scope.row.status === 1"
              @click="toggleUserStatus(scope.row.id, scope.row.status)"
              v-if="scope.row.username !== 'admin'"
            >
              {{ scope.row.status === 1 ? '禁用' : '启用' }}
            </el-button>
            <el-button
              link
              type="danger"
              @click="handleDeleteUser(scope.row.id, scope.row.username)"
              v-if="scope.row.username !== 'admin'"
            >
              删除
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
.admin-page {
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
  text-align: center;
  margin-bottom: 30px;
  padding: 20px 0;
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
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

.content-card {
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
  margin-bottom: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-header h2 {
  margin: 0;
  color: #333;
  font-size: 1.2rem;
}

.search-form {
  margin-bottom: 20px;
  padding: 15px;
  background-color: #fafafa;
  border-radius: 8px;
  border: 1px solid #f0f0f0;
}

.pagination-container {
  margin-top: 20px;
  text-align: right;
}

.el-tag {
  margin: 0 2px;
}
</style>
