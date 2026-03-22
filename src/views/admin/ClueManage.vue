<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { getAllClues, handleClue, batchDeleteClues } from '@/api/admin'
import { ElMessage, ElMessageBox } from 'element-plus'

// 路由实例
const router = useRouter()
const route = useRoute()

// 加载状态
const loading = ref(true)
// 线索列表数据
const clueList = ref([])
// 分页信息
const pageInfo = reactive({
  currentPage: 1,
  pageSize: 10,
  total: 0,
})
// 搜索条件
const searchForm = reactive({
  missingName: '',
  status: route.query.status || '', // 默认显示所有状态
})
// 处理线索弹窗
const handleDialog = ref({
  visible: false,
  currentId: null,
  opinion: '',
  status: 1, // 1:已核实 2:无效线索
})

// 详情弹窗相关
const detailDialog = ref({
  visible: false,
  currentId: null,
  detailData: null,
})

// 选中的线索ID
const selectedClueIds = ref([])

// 单个删除线索
const deleteClue = async (id) => {
  try {
    await ElMessageBox.confirm('确定要删除这条线索吗？删除后不可恢复', '确认删除', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'error',
    })
    await batchDeleteClues([id])
    ElMessage.success('线索删除成功')
    fetchClueList()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除线索失败', error)
      ElMessage.error('删除失败')
    }
  }
}

// 批量删除线索
const batchDeleteClue = async () => {
  if (selectedClueIds.value.length === 0) {
    ElMessage.warning('请选择要删除的线索')
    return
  }
  try {
    await ElMessageBox.confirm(
      `确定要删除选中的${selectedClueIds.value.length}条线索吗？删除后不可恢复`,
      '确认批量删除',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'error',
      },
    )
    await batchDeleteClues(selectedClueIds.value)
    ElMessage.success('线索批量删除成功')
    selectedClueIds.value = []
    fetchClueList()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('批量删除线索失败', error)
      ElMessage.error('批量删除失败')
    }
  }
}

// 获取详情数据的API
import { getMissingDetail } from '@/api/missing'

// 获取线索列表
const fetchClueList = async () => {
  try {
    const params = {
      missingName: searchForm.missingName,
      status: searchForm.status ? parseInt(searchForm.status) : null,
      pageNum: pageInfo.currentPage,
      pageSize: pageInfo.pageSize,
    }
    const res = await getAllClues(params)
    if (res.code === 200) {
      console.log('Clue List Response:', res.data.records)
      clueList.value = res.data.records
      pageInfo.total = res.data.total
    }
  } catch (error) {
    console.error('获取线索列表失败', error)
    ElMessage.error('获取数据失败')
  } finally {
    loading.value = false
  }
}

// 页面加载时初始化
onMounted(() => {
  fetchClueList()
})

// 搜索
const handleSearch = () => {
  pageInfo.currentPage = 1
  fetchClueList()
}

// 重置搜索
const resetSearch = () => {
  searchForm.missingName = ''
  searchForm.status = ''
  pageInfo.currentPage = 1
  fetchClueList()
}

// 查看失踪人员详情
const goToMissingDetail = async (missingId) => {
  detailDialog.value.currentId = missingId
  await fetchMissingDetail(missingId)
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

// 打开处理弹窗
const openHandleDialog = (id, status = 1) => {
  handleDialog.value.currentId = id
  handleDialog.value.status = status
  handleDialog.value.opinion = ''
  handleDialog.value.visible = true
}

// 提交处理结果
const submitHandle = async () => {
  try {
    const data = {
      id: handleDialog.value.currentId,
      status: handleDialog.value.status,
      handleOpinion: handleDialog.value.opinion,
    }
    const res = await handleClue(data)
    if (res.code === 200) {
      ElMessage.success(`线索已${handleDialog.value.status === 1 ? '核实' : '标记为无效'}`)
      handleDialog.value.visible = false
      fetchClueList() // 重新加载列表
    }
  } catch (error) {
    console.error('处理线索失败', error)
    ElMessage.error('操作失败')
  }
}

// 分页大小变化
const handleSizeChange = (size) => {
  pageInfo.pageSize = size
  fetchClueList()
}

// 分页页码变化
const handleCurrentChange = (page) => {
  pageInfo.currentPage = page
  fetchClueList()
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
  <div class="clue-manage-container">
    <el-card v-loading="loading">
      <template v-slot:header>
        <div>
          <h2>线索管理</h2>
        </div>
      </template>

      <!-- 搜索区域 -->
      <el-form :inline="true" :model="searchForm" class="search-form">
        <el-form-item label="失踪人员">
          <el-input v-model="searchForm.missingName" placeholder="请输入失踪人员姓名"></el-input>
        </el-form-item>
        <el-form-item label="线索状态">
          <el-select v-model="searchForm.status" placeholder="请选择状态" @change="handleSearch">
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

      <!-- 批量操作区域 -->
      <div class="batch-operation" v-if="clueList.length > 0">
        <el-button type="danger" @click="batchDeleteClue" :disabled="selectedClueIds.length === 0">
          批量删除
        </el-button>
      </div>

      <!-- 列表区域 -->
      <el-table
        :data="clueList"
        border
        style="width: 100%; margin-top: 20px"
        empty-text="暂无相关线索"
        @selection-change="selectedClueIds = $event"
      >
        <el-table-column type="selection" width="55"></el-table-column>
        <el-table-column type="index" label="序号" width="80"></el-table-column>
        <el-table-column prop="missingName" label="失踪人员" width="150"></el-table-column>
        <el-table-column prop="content" label="线索内容" min-width="300">
          <template #default="scope">
            <el-tooltip :content="scope.row.content" placement="top">
              <div class="clue-content">{{ scope.row.content }}</div>
            </el-tooltip>
          </template>
        </el-table-column>
        <el-table-column prop="contactInfo" label="联系方式" width="150"></el-table-column>
        <el-table-column prop="username" label="提交者" width="120"></el-table-column>
        <el-table-column label="线索状态" width="120">
          <template #default="scope">
            <el-tag :type="getStatusTagType(scope.row.status)">
              {{ formatStatus(scope.row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createTime" label="提交时间" width="180"></el-table-column>
        <el-table-column label="操作" width="350" fixed="right">
          <template #default="scope">
            <el-button type="text" @click="goToMissingDetail(scope.row.missingId)">
              查看关联信息
            </el-button>

            <template v-if="scope.row.status === 0">
              <el-button type="text" @click="openHandleDialog(scope.row.id, 1)">
                核实有效
              </el-button>
              <el-button type="text" danger @click="openHandleDialog(scope.row.id, 2)">
                标记无效
              </el-button>
            </template>

            <el-button type="text" danger @click="deleteClue(scope.row.id)"> 删除 </el-button>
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

    <!-- 处理线索弹窗 -->
    <el-dialog
      :title="handleDialog.status === 1 ? '核实线索' : '标记为无效线索'"
      v-model="handleDialog.visible"
      width="500px"
    >
      <el-form>
        <el-form-item label="处理意见" required>
          <el-input
            type="textarea"
            v-model="handleDialog.opinion"
            :rows="4"
            placeholder="请填写处理意见（将通知线索提供者）"
          ></el-input>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="handleDialog.visible = false">取消</el-button>
        <el-button type="primary" @click="submitHandle">
          {{ handleDialog.status === 1 ? '确认有效' : '确认无效' }}
        </el-button>
      </template>
    </el-dialog>

    <!-- 详情弹窗 -->
    <el-dialog
      v-model="detailDialog.visible"
      title="失踪人员详情"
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
            <el-form-item
              label="照片"
              v-if="
                detailDialog.detailData.imageUrls && detailDialog.detailData.imageUrls.length > 0
              "
            >
              <div class="image-list">
                <el-image
                  v-for="(url, index) in detailDialog.detailData.imageUrls"
                  :key="index"
                  :src="url.startsWith('http') ? url : `http://localhost:8080${url}`"
                  :preview-src-list="
                    detailDialog.detailData.imageUrls.map((u) =>
                      u.startsWith('http') ? u : `http://localhost:8080${u}`,
                    )
                  "
                  fit="cover"
                  class="detail-image"
                ></el-image>
              </div>
            </el-form-item>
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
  </div>
</template>

<style scoped>
.clue-manage-container {
  width: 100%;
}

.search-form {
  margin-bottom: 10px;
}

.batch-operation {
  margin-bottom: 15px;
  display: flex;
  justify-content: flex-start;
  align-items: center;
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
