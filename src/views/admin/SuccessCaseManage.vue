<template>
  <div class="success-case-manage-container">
    <el-card v-loading="loading">
      <template v-slot:header>
        <div>
          <h2>成功案例管理</h2>
          <p>管理已找到的失踪人员记录，这些记录将作为成功案例展示在前台</p>
        </div>
      </template>

      <!-- 搜索区域 -->
      <el-form :inline="true" :model="searchForm" class="search-form">
        <el-form-item label="姓名">
          <el-input v-model="searchForm.name" placeholder="请输入失踪人员姓名"></el-input>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="searchForm.status" placeholder="请选择状态" @change="handleSearch">
            <el-option label="全部" value=""></el-option>
            <el-option label="已找到" value="3"></el-option>
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">搜索</el-button>
          <el-button @click="resetSearch">重置</el-button>
        </el-form-item>
      </el-form>

      <!-- 列表区域 -->
      <el-table
        :data="caseList"
        border
        style="width: 100%; margin-top: 20px"
        empty-text="暂无相关记录"
      >
        <el-table-column label="序号" width="80">
          <template #default="scope">
            {{ (pageInfo.currentPage - 1) * pageInfo.pageSize + scope.$index + 1 }}
          </template>
        </el-table-column>
        <el-table-column prop="name" label="姓名" width="100"></el-table-column>
        <el-table-column prop="age" label="年龄" width="80"></el-table-column>
        <el-table-column prop="gender" label="性别" width="80">
          <template #default="scope">
            {{ scope.row.gender === 'male' ? '男' : '女' }}
          </template>
        </el-table-column>
        <el-table-column prop="missingTime" label="失踪时间" width="180"></el-table-column>
        <el-table-column prop="missingLocation" label="失踪地点" min-width="150"></el-table-column>
        <el-table-column prop="features" label="特征描述" min-width="200">
          <template #default="scope">
            <el-tooltip :content="scope.row.features" placement="top">
              <div class="features-content">{{ scope.row.features }}</div>
            </el-tooltip>
          </template>
        </el-table-column>

        <el-table-column prop="status" label="状态" width="120">
          <template #default="scope">
            <el-tag :type="getStatusTagType(scope.row.status)">
              {{ formatStatus(scope.row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createTime" label="提交时间" width="180"></el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="scope">
            <el-button link @click="goToDetail(scope.row.id)">查看详情</el-button>
            <el-button link type="danger" @click="handleDelete(scope.row.id)">删除</el-button>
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

      <!-- 详情弹窗 -->
      <el-dialog
        v-model="detailDialog.visible"
        title="成功案例详情"
        width="800px"
        @close="closeDetailDialog"
      >
        <div v-if="detailDialog.detailData" class="detail-content">
          <el-row :gutter="20">
            <el-col :span="12">
              <el-form label-position="top" size="large">
                <el-form-item label="基本信息">
                  <el-row :gutter="10">
                    <el-col :span="12">
                      <div class="detail-item">
                        <span class="detail-label">姓名：</span>
                        <span class="detail-value">{{ detailDialog.detailData.name }}</span>
                      </div>
                    </el-col>
                    <el-col :span="12">
                      <div class="detail-item">
                        <span class="detail-label">年龄：</span>
                        <span class="detail-value">{{ detailDialog.detailData.age }}岁</span>
                      </div>
                    </el-col>
                    <el-col :span="12">
                      <div class="detail-item">
                        <span class="detail-label">性别：</span>
                        <span class="detail-value">{{
                          detailDialog.detailData.gender === 'male' ? '男' : '女'
                        }}</span>
                      </div>
                    </el-col>
                    <el-col :span="12">
                      <div class="detail-item">
                        <span class="detail-label">状态：</span>
                        <el-tag :type="getStatusTagType(detailDialog.detailData.status)">
                          {{ formatStatus(detailDialog.detailData.status) }}
                        </el-tag>
                      </div>
                    </el-col>
                  </el-row>
                </el-form-item>
                <el-form-item label="失踪信息">
                  <div class="detail-item">
                    <span class="detail-label">失踪时间：</span>
                    <span class="detail-value">{{ detailDialog.detailData.missingTime }}</span>
                  </div>
                  <div class="detail-item">
                    <span class="detail-label">失踪地点：</span>
                    <span class="detail-value">{{ detailDialog.detailData.missingLocation }}</span>
                  </div>
                  <div class="detail-item">
                    <span class="detail-label">体貌特征：</span>
                    <span class="detail-value">{{ detailDialog.detailData.features }}</span>
                  </div>
                </el-form-item>
                <el-form-item label="联系人信息">
                  <div class="detail-item">
                    <span class="detail-label">联系人：</span>
                    <span class="detail-value">{{ detailDialog.detailData.contactName }}</span>
                  </div>
                  <div class="detail-item">
                    <span class="detail-label">联系电话：</span>
                    <span class="detail-value">{{ detailDialog.detailData.contactPhone }}</span>
                  </div>
                </el-form-item>
              </el-form>
            </el-col>
            <el-col :span="12">
              <el-form label-position="top" size="large">
                <el-form-item label="其他信息">
                  <div class="detail-item">
                    <span class="detail-label">提交时间：</span>
                    <span class="detail-value">{{ detailDialog.detailData.createTime }}</span>
                  </div>
                  <div class="detail-item">
                    <span class="detail-label">更新时间：</span>
                    <span class="detail-value">{{ detailDialog.detailData.updateTime }}</span>
                  </div>
                  <div class="detail-item" v-if="detailDialog.detailData.auditOpinion">
                    <span class="detail-label">审核意见：</span>
                    <span class="detail-value">{{ detailDialog.detailData.auditOpinion }}</span>
                  </div>
                  <div class="detail-item" v-if="detailDialog.detailData.remark">
                    <span class="detail-label">备注：</span>
                    <span class="detail-value">{{ detailDialog.detailData.remark }}</span>
                  </div>
                </el-form-item>
              </el-form>
            </el-col>
          </el-row>
        </div>
        <div v-else class="loading-detail">
          <el-skeleton :rows="10" animated />
        </div>
        <template #footer>
          <span class="dialog-footer">
            <el-button @click="closeDetailDialog">关闭</el-button>
          </span>
        </template>
      </el-dialog>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
// 导入API
import { getAllMissingList, deleteMissingPerson } from '@/api/admin'
import { ElMessage, ElMessageBox } from 'element-plus'

// 路由实例
const router = useRouter()

// 加载状态
const loading = ref(true)
// 成功案例列表数据
const caseList = ref([])
// 分页信息
const pageInfo = reactive({
  currentPage: 1,
  pageSize: 10,
  total: 0,
})
// 搜索条件
const searchForm = reactive({
  name: '',
  status: '3', // 默认只显示已找到的记录（成功案例）
})

// 详情弹窗相关
const detailDialog = ref({
  visible: false,
  currentId: null,
  detailData: null,
})

// 获取详情数据的API
import { getMissingDetail } from '@/api/missing'

// 获取成功案例列表
const fetchCaseList = async () => {
  try {
    const params = {
      name: searchForm.name,
      status: searchForm.status,
      pageNum: pageInfo.currentPage,
      pageSize: pageInfo.pageSize,
    }
    const res = await getAllMissingList(params)
    if (res.code === 200) {
      caseList.value = res.data.records
      pageInfo.total = res.data.total
    }
  } catch (error) {
    console.error('获取成功案例列表失败', error)
    ElMessage.error('获取数据失败')
  } finally {
    loading.value = false
  }
}

// 页面加载时初始化
onMounted(() => {
  fetchCaseList()
})

// 搜索
const handleSearch = () => {
  pageInfo.currentPage = 1
  fetchCaseList()
}

// 重置搜索
const resetSearch = () => {
  searchForm.name = ''
  searchForm.status = '3' // 重置后仍只显示已找到的记录
  pageInfo.currentPage = 1
  fetchCaseList()
}

// 查看详情
const goToDetail = async (id) => {
  detailDialog.value.currentId = id
  await fetchMissingDetail(id)
  detailDialog.value.visible = true
}

// 获取失踪人员详情数据
const fetchMissingDetail = async (id) => {
  try {
    const res = await getMissingDetail(id)
    if (res.code === 200) {
      detailDialog.value.detailData = res.data
    } else {
      ElMessage.error('获取详情失败')
    }
  } catch (error) {
    console.error('获取详情失败', error)
    ElMessage.error('获取详情失败')
  }
}

// 关闭详情弹窗
const closeDetailDialog = () => {
  detailDialog.value.visible = false
  detailDialog.value.detailData = null
}

// 分页大小变化
const handleSizeChange = (size) => {
  pageInfo.pageSize = size
  fetchCaseList()
}

// 分页页码变化
const handleCurrentChange = (page) => {
  pageInfo.currentPage = page
  fetchCaseList()
}

// 格式化状态文本
const formatStatus = (status) => {
  // 将状态转换为数字类型，兼容字符串和数字类型的状态值
  const statusNum = parseInt(status)
  switch (statusNum) {
    case 0:
      return '待审核'
    case 1:
      return '已发布'
    case 2:
      return '已驳回'
    case 3:
      return '已找到'
    default:
      return '未知'
  }
}

// 格式化状态标签类型
const getStatusTagType = (status) => {
  // 将状态转换为数字类型，兼容字符串和数字类型的状态值
  const statusNum = parseInt(status)
  switch (statusNum) {
    case 0:
      return 'info'
    case 1:
      return 'success'
    case 2:
      return 'danger'
    case 3:
      return 'warning'
    default:
      return ''
  }
}

// 删除成功案例
const handleDelete = (id) => {
  ElMessageBox.confirm('确定要删除这个成功案例吗？', '删除确认', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(async () => {
      try {
        const res = await deleteMissingPerson(id)
        if (res.code === 200) {
          ElMessage.success('删除成功')
          // 重新获取列表数据
          fetchCaseList()
        } else {
          ElMessage.error(res.msg || '删除失败')
        }
      } catch (error) {
        console.error('删除成功案例失败', error)
        ElMessage.error('删除失败')
      }
    })
    .catch(() => {
      // 取消删除操作
      ElMessage.info('已取消删除')
    })
}
</script>

<style scoped>
.success-case-manage-container {
  width: 100%;
  padding: 20px;
}

.search-form {
  margin-bottom: 20px;
  background-color: #f8f9fa;
  padding: 15px;
  border-radius: 8px;
}

.pagination-container {
  margin-top: 20px;
  text-align: right;
}

.el-tag {
  margin: 0 2px;
}

/* 特征描述样式 */
.features-content {
  max-height: 36px;
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  color: #333;
  font-size: 13px;
  line-height: 18px;
}

/* 优化操作按钮间距 */
:deep(.el-button) {
  margin-right: 8px;
}

/* 优化表格行高 */
:deep(.el-table__row) {
  height: 50px;
}

/* 优化表格单元格内边距 */
:deep(.el-table__cell) {
  padding: 8px 10px;
}

/* 详情弹窗样式 */
.detail-content {
  padding: 10px 0;
}

.detail-item {
  margin-bottom: 10px;
  line-height: 1.8;
}

.detail-label {
  font-weight: bold;
  color: #333;
  margin-right: 10px;
  display: inline-block;
  width: 80px;
}

.detail-value {
  color: #666;
}

.image-list {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 10px;
}

.detail-image {
  width: 120px;
  height: 120px;
  border-radius: 4px;
  cursor: pointer;
  transition: transform 0.3s ease;
}

.detail-image:hover {
  transform: scale(1.05);
}

.loading-detail {
  padding: 20px 0;
}

.dialog-footer {
  text-align: right;
}
</style>
