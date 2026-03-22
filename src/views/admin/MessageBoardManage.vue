<template>
  <div class="message-board-manage">
    <!-- 页面标题 -->
    <div class="page-header">
      <h1>留言板管理</h1>
      <p>查看和管理所有用户留言</p>
    </div>

    <!-- 操作栏 -->
    <div class="action-bar">
      <div class="search-box">
        <el-input
          v-model="searchKeyword"
          placeholder="搜索留言内容或用户名"
          prefix-icon="Search"
          clearable
          @input="handleSearch"
        />
      </div>
      <div class="batch-actions">
        <el-button
          type="danger"
          :disabled="selectedMessageIds.length === 0"
          @click="handleBatchDelete"
          :icon="Delete"
        >
          批量删除
        </el-button>
      </div>
    </div>

    <!-- 留言列表 -->
    <el-card class="message-table-card">
      <el-table
        v-loading="loading"
        :data="filteredMessages"
        style="width: 100%"
        @selection-change="handleSelectionChange"
        stripe
        border
      >
        <el-table-column type="selection" width="55" />

        <el-table-column prop="id" label="留言ID" width="180" />

        <el-table-column prop="username" label="用户名" width="120">
          <template #default="scope">
            <div class="user-info-cell">
              <img :src="getAvatarUrl(scope.row)" alt="头像" class="avatar" />
              <span>{{ scope.row.username }}</span>
            </div>
          </template>
        </el-table-column>

        <el-table-column prop="content" label="留言内容" min-width="300">
          <template #default="scope">
            <span class="content-text">{{ scope.row.content }}</span>
          </template>
        </el-table-column>

        <el-table-column prop="likeCount" label="点赞数" width="80" />

        <el-table-column prop="createTime" label="创建时间" width="180">
          <template #default="scope">
            {{ formatDate(scope.row.createTime) }}
          </template>
        </el-table-column>

        <el-table-column label="操作" width="150" fixed="right">
          <template #default="scope">
            <el-button
              type="danger"
              size="small"
              @click="handleDelete(scope.row.id)"
              :icon="Delete"
            >
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <div class="pagination-container">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :page-sizes="[10, 20, 50, 100]"
          layout="total, sizes, prev, pager, next, jumper"
          :total="filteredMessages.length"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { Delete } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'

// 状态管理
const messages = ref([]) // 所有留言数据
const loading = ref(false) // 加载状态
const searchKeyword = ref('') // 搜索关键词
const currentPage = ref(1) // 当前页码
const pageSize = ref(10) // 每页条数
const selectedMessageIds = ref([]) // 选中的留言ID

// 从本地存储获取留言数据
const getLocalMessages = () => {
  const stored = localStorage.getItem('messageBoardMessages')
  return stored ? JSON.parse(stored) : []
}

// 保存留言数据到本地存储
const saveLocalMessages = (msgList) => {
  localStorage.setItem('messageBoardMessages', JSON.stringify(msgList))
}

// 格式化日期
const formatDate = (timeString) => {
  if (!timeString) return ''
  const date = new Date(timeString)
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

// 生成头像URL（与前台留言板保持一致）
const getAvatarUrl = (msg) => {
  // 使用用户名+用户ID生成唯一种子，确保每个用户的头像固定
  const seed = msg.username + msg.userId
  // 计算种子哈希值，用于生成固定的图片ID
  let hash = 0
  for (let i = 0; i < seed.length; i++) {
    hash = seed.charCodeAt(i) + ((hash << 5) - hash)
  }
  // 将哈希值转换为正数，并取前3位作为图片ID
  const imgId = Math.abs(hash) % 1000
  // 使用Picsum Photos服务，生成高质量的图片
  return `https://picsum.photos/id/${imgId}/48/48`
}

// 获取所有留言
const fetchMessages = () => {
  loading.value = true
  try {
    const allMessages = getLocalMessages()
    // 按时间倒序排序
    allMessages.sort((a, b) => new Date(b.createTime) - new Date(a.createTime))
    messages.value = allMessages
  } catch (error) {
    console.error('获取留言失败:', error)
    ElMessage.error('获取留言失败')
  } finally {
    loading.value = false
  }
}

// 过滤留言
const filteredMessages = computed(() => {
  if (!searchKeyword.value) {
    return messages.value
  }
  const keyword = searchKeyword.value.toLowerCase()
  return messages.value.filter(
    (msg) =>
      msg.content.toLowerCase().includes(keyword) || msg.username.toLowerCase().includes(keyword),
  )
})

// 分页后的留言
const paginatedMessages = computed(() => {
  const startIndex = (currentPage.value - 1) * pageSize.value
  const endIndex = startIndex + pageSize.value
  return filteredMessages.value.slice(startIndex, endIndex)
})

// 搜索处理
const handleSearch = () => {
  currentPage.value = 1 // 搜索后重置到第一页
}

// 选择变更
const handleSelectionChange = (selection) => {
  selectedMessageIds.value = selection.map((item) => item.id)
}

// 处理删除
const handleDelete = (msgId) => {
  ElMessageBox.confirm('确定要删除这条留言吗？', '删除确认', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(() => {
      // 从本地存储获取所有留言
      const allMessages = getLocalMessages()
      // 过滤掉要删除的留言
      const updatedMessages = allMessages.filter((msg) => msg.id !== msgId)
      // 保存到本地存储
      saveLocalMessages(updatedMessages)
      // 更新当前列表
      messages.value = updatedMessages
      ElMessage.success('留言已删除')
    })
    .catch(() => {
      // 取消删除
    })
}

// 批量删除
const handleBatchDelete = () => {
  if (selectedMessageIds.value.length === 0) return

  ElMessageBox.confirm(
    `确定要删除选中的 ${selectedMessageIds.value.length} 条留言吗？`,
    '批量删除确认',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    },
  )
    .then(() => {
      // 从本地存储获取所有留言
      const allMessages = getLocalMessages()
      // 过滤掉要删除的留言
      const updatedMessages = allMessages.filter(
        (msg) => !selectedMessageIds.value.includes(msg.id),
      )
      // 保存到本地存储
      saveLocalMessages(updatedMessages)
      // 更新当前列表
      messages.value = updatedMessages
      // 清空选中
      selectedMessageIds.value = []
      ElMessage.success(`已删除 ${selectedMessageIds.value.length} 条留言`)
    })
    .catch(() => {
      // 取消删除
    })
}

// 分页大小变化
const handleSizeChange = () => {
  currentPage.value = 1 // 页码重置为1
}

// 当前页变化
const handleCurrentChange = () => {
  // 滚动到顶部
  window.scrollTo(0, 0)
}

// 页面加载时获取数据
onMounted(() => {
  fetchMessages()
})
</script>

<style scoped>
.message-board-manage {
  padding: 20px;
  background-color: #f5f7fa;
  min-height: 100vh;
}

.page-header {
  margin-bottom: 30px;
  padding: 20px;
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

.action-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  padding: 15px;
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
}

.search-box {
  width: 300px;
}

.batch-actions {
  display: flex;
  gap: 10px;
}

.message-table-card {
  margin-bottom: 20px;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

.user-info-cell {
  display: flex;
  align-items: center;
  gap: 8px;
}

.avatar {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  object-fit: cover;
  border: 2px solid #f0f0f0;
  transition: all 0.3s ease;
}

.content-text {
  word-break: break-word;
  line-height: 1.5;
}

.pagination-container {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
}
</style>
