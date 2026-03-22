<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { getAllMissingList, auditMissing } from '@/api/admin'
import { ElMessage, ElMessageBox } from 'element-plus'

// 路由实例
const router = useRouter()
const route = useRoute()

// 加载状态
const loading = ref(true)
// 失踪信息列表数据
const missingList = ref([])
// 分页信息
const pageInfo = reactive({
  currentPage: 1,
  pageSize: 10,
  total: 0,
})
// 搜索条件
const searchForm = reactive({
  name: '',
  status: route.query.status || '0', // 默认显示待审核
})
// 批量选择相关
const selectedIds = ref([])
const multipleSelection = ref([])

// 审核弹窗相关
const auditDialog = ref({
  visible: false,
  currentId: null,
  opinion: '',
  pass: true,
  isBatch: false,
  batchIds: [],
})

// 详情弹窗相关
const detailDialog = ref({
  visible: false,
  currentId: null,
  detailData: null,
})

// 获取详情数据的API
import { getMissingDetail } from '@/api/missing'

// 获取失踪信息列表
const fetchMissingList = async () => {
  try {
    const params = {
      name: searchForm.name,
      status: searchForm.status,
      pageNum: pageInfo.currentPage,
      pageSize: pageInfo.pageSize,
    }
    const res = await getAllMissingList(params)
    if (res.code === 200) {
      missingList.value = res.data.records
      pageInfo.total = res.data.total
    }
  } catch (error) {
    console.error('获取失踪信息列表失败', error)
    ElMessage.error('获取数据失败')
  } finally {
    loading.value = false
  }
}

// 页面加载时初始化
onMounted(() => {
  fetchMissingList()
})

// 搜索
const handleSearch = () => {
  pageInfo.currentPage = 1
  fetchMissingList()
}

// 重置搜索
const resetSearch = () => {
  searchForm.name = ''
  searchForm.status = '0'
  pageInfo.currentPage = 1
  fetchMissingList()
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

// 处理选择变化
const handleSelectionChange = (selection) => {
  multipleSelection.value = selection
  selectedIds.value = selection.map((item) => item.id)
}

// 打开审核弹窗
const openAuditDialog = (id, pass = true, isBatch = false, batchIds = []) => {
  auditDialog.value.currentId = id
  auditDialog.value.pass = pass
  auditDialog.value.opinion = ''
  auditDialog.value.isBatch = isBatch
  auditDialog.value.batchIds = batchIds
  auditDialog.value.visible = true
}

// 批量通过
const batchPass = () => {
  if (selectedIds.value.length === 0) {
    ElMessage.warning('请选择要审核通过的记录')
    return
  }

  ElMessageBox.confirm(`确定要批量通过${selectedIds.value.length}条记录吗？`, '批量审核', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(() => {
      openAuditDialog(null, true, true, selectedIds.value)
    })
    .catch(() => {
      // 取消操作
    })
}

// 批量驳回
const batchReject = () => {
  if (selectedIds.value.length === 0) {
    ElMessage.warning('请选择要审核驳回的记录')
    return
  }

  openAuditDialog(null, false, true, selectedIds.value)
}

// 提交审核结果
const submitAudit = async () => {
  if (!auditDialog.value.pass && !auditDialog.value.opinion) {
    ElMessage.warning('请填写驳回理由')
    return
  }

  try {
    // 批量审核
    if (auditDialog.value.isBatch) {
      for (const id of auditDialog.value.batchIds) {
        const data = {
          id: id,
          status: auditDialog.value.pass ? 1 : 2, // 1:通过 2:驳回
          auditOpinion: auditDialog.value.opinion,
        }
        await auditMissing(data)
      }
      ElMessage.success(
        `批量审核${auditDialog.value.pass ? '通过' : '驳回'}成功，共处理${auditDialog.value.batchIds.length}条记录`,
      )
    }
    // 单个审核
    else {
      const data = {
        id: auditDialog.value.currentId,
        status: auditDialog.value.pass ? 1 : 2, // 1:通过 2:驳回
        auditOpinion: auditDialog.value.opinion,
      }
      const res = await auditMissing(data)
      if (res.code === 200) {
        ElMessage.success(`审核${auditDialog.value.pass ? '通过' : '驳回'}成功`)
      }
    }

    auditDialog.value.visible = false
    fetchMissingList() // 重新加载列表
    selectedIds.value = [] // 清空选择
    multipleSelection.value = [] // 清空选择
  } catch (error) {
    console.error('审核失败', error)
    ElMessage.error('审核操作失败')
  }
}

// 分页大小变化
const handleSizeChange = (size) => {
  pageInfo.pageSize = size
  fetchMissingList()
}

// 分页页码变化
const handleCurrentChange = (page) => {
  pageInfo.currentPage = page
  fetchMissingList()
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
</script>

<template>
  <div class="missing-audit-container">
    <el-card v-loading="loading">
      <template v-slot:header>
        <div>
          <h2>失踪信息审核</h2>
        </div>
      </template>

      <!-- 搜索区域 -->
      <el-form :inline="true" :model="searchForm" class="search-form">
        <el-form-item label="姓名">
          <el-input v-model="searchForm.name" placeholder="请输入失踪人员姓名"></el-input>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="searchForm.status" placeholder="请选择状态" @change="handleSearch">
            <el-option label="待审核" value="0"></el-option>
            <el-option label="已发布" value="1"></el-option>
            <el-option label="已驳回" value="2"></el-option>
            <el-option label="已找到" value="3"></el-option>
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">搜索</el-button>
          <el-button @click="resetSearch">重置</el-button>
        </el-form-item>
      </el-form>

      <!-- 批量操作区域 -->
      <div class="batch-operation" v-if="searchForm.status === '0'">
        <el-button type="success" @click="batchPass" :disabled="selectedIds.length === 0">
          批量通过
        </el-button>
        <el-button type="danger" @click="batchReject" :disabled="selectedIds.length === 0">
          批量驳回
        </el-button>
        <span class="selected-count" v-if="selectedIds.length > 0">
          已选择 {{ selectedIds.length }} 条记录
        </span>
      </div>

      <!-- 列表区域 -->
      <el-table
        :data="missingList"
        border
        style="width: 100%; margin-top: 20px"
        empty-text="暂无相关记录"
        @selection-change="handleSelectionChange"
        ref="tableRef"
      >
        <el-table-column type="selection" width="55"></el-table-column>
        <el-table-column type="index" label="序号" width="80"></el-table-column>
        <el-table-column prop="name" label="姓名" width="100"></el-table-column>
        <el-table-column prop="age" label="年龄" width="80"></el-table-column>
        <el-table-column prop="missingTime" label="失踪时间" width="180"></el-table-column>
        <el-table-column prop="missingLocation" label="失踪地点" min-width="150"></el-table-column>
        <el-table-column prop="features" label="特征描述" min-width="200">
          <template #default="scope">
            <el-tooltip :content="scope.row.features" placement="top">
              <div class="features-content">{{ scope.row.features }}</div>
            </el-tooltip>
          </template>
        </el-table-column>
        <el-table-column prop="imageUrls" label="图片" width="100">
          <template #default="scope">
            <div class="image-preview" v-if="scope.row.imageUrls && scope.row.imageUrls.length > 0">
              <el-image
                v-for="(url, index) in scope.row.imageUrls.slice(0, 1)"
                :key="index"
                :src="url.startsWith('http') ? url : `http://localhost:8080${url}`"
                :preview-src-list="
                  scope.row.imageUrls.map((u) =>
                    u.startsWith('http') ? u : `http://localhost:8080${u}`,
                  )
                "
                :preview-teleported="true"
                fit="cover"
                style="width: 60px; height: 60px; border-radius: 4px; cursor: pointer"
              ></el-image>
              <span class="image-count" v-if="scope.row.imageUrls.length > 1">
                +{{ scope.row.imageUrls.length - 1 }}
              </span>
            </div>
            <span class="no-image" v-else>无图片</span>
          </template>
        </el-table-column>
        <el-table-column prop="contactName" label="联系人" width="120"></el-table-column>
        <el-table-column prop="contactPhone" label="联系电话" width="150"></el-table-column>
        <el-table-column label="状态" width="120">
          <template #default="scope">
            <el-tag :type="getStatusTagType(scope.row.status)">
              {{ formatStatus(scope.row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createTime" label="提交时间" width="180"></el-table-column>
        <el-table-column prop="username" label="提交用户" width="120"></el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="scope">
            <el-button link type="primary" @click="goToDetail(scope.row.id)">查看详情</el-button>

            <template v-if="scope.row.status === 0">
              <el-button type="success" size="small" @click="openAuditDialog(scope.row.id, true)">
                通过
              </el-button>
              <el-button type="danger" size="small" @click="openAuditDialog(scope.row.id, false)">
                驳回
              </el-button>
            </template>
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

    <!-- 审核弹窗 -->
    <el-dialog
      :title="
        auditDialog.isBatch
          ? auditDialog.pass
            ? '批量审核通过'
            : '批量审核驳回'
          : auditDialog.pass
            ? '审核通过'
            : '审核驳回'
      "
      v-model="auditDialog.visible"
      width="500px"
    >
      <el-form label-position="top" size="large">
        <!-- 批量审核提示 -->
        <el-alert
          v-if="auditDialog.isBatch"
          :title="`您正在${auditDialog.pass ? '批量通过' : '批量驳回'}${auditDialog.batchIds.length}条记录`"
          type="info"
          show-icon
          style="margin-bottom: 20px"
        ></el-alert>

        <!-- 单个审核提示 -->
        <el-form-item v-if="!auditDialog.isBatch && auditDialog.pass">
          <p>确定要通过这条失踪信息的审核吗？通过后将在平台公开发布。</p>
        </el-form-item>

        <!-- 审核意见输入 -->
        <el-form-item label="审核意见" :required="!auditDialog.pass" style="margin-top: 20px">
          <el-input
            type="textarea"
            v-model="auditDialog.opinion"
            :rows="4"
            :placeholder="
              auditDialog.pass ? '请输入审核意见（可选）' : '请填写驳回理由（将通知发布者）'
            "
          ></el-input>
          <div class="form-hint" v-if="auditDialog.pass">
            审核意见将作为审核记录保存，可选填写。
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="auditDialog.visible = false">取消</el-button>
        <el-button :type="auditDialog.pass ? 'success' : 'danger'" @click="submitAudit">
          {{
            auditDialog.isBatch
              ? auditDialog.pass
                ? `批量通过(${auditDialog.batchIds.length})`
                : `批量驳回(${auditDialog.batchIds.length})`
              : auditDialog.pass
                ? '确认通过'
                : '确认驳回'
          }}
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
                  :preview-teleported="true"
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
.missing-audit-container {
  width: 100%;
  padding: 10px;
}

.search-form {
  margin-bottom: 10px;
  background-color: #f8f9fa;
  padding: 10px;
  border-radius: 6px;
}

.batch-operation {
  margin-bottom: 10px;
  padding: 10px;
  background-color: #f0f9ff;
  border: 1px solid #e0f2fe;
  border-radius: 6px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.selected-count {
  color: #666;
  font-size: 12px;
}

.pagination-container {
  margin-top: 10px;
  text-align: right;
}

.el-tag {
  margin: 0 2px;
}

.form-hint {
  color: #666;
  font-size: 12px;
  margin-top: 5px;
  font-style: italic;
}

/* 优化操作按钮间距 - 更紧凑 */
:deep(.el-button) {
  margin-right: 2px;
  padding: 2px 6px;
  font-size: 11px;
}

/* 优化表格行高 - 更紧凑 */
:deep(.el-table__row) {
  height: 40px;
}

/* 优化表格单元格内边距 - 更紧凑 */
:deep(.el-table__cell) {
  padding: 4px 6px;
  font-size: 12px;
}

/* 优化表格标题样式 - 更紧凑 */
:deep(.el-table__header-wrapper .el-table__header-cell) {
  padding: 6px 6px;
  font-size: 12px;
  font-weight: 600;
  height: 40px;
}

/* 优化表格整体字体大小 */
:deep(.el-table) {
  font-size: 12px;
}

/* 优化弹窗样式 */
:deep(.el-dialog__body) {
  padding: 15px;
}

:deep(.el-form-item) {
  margin-bottom: 15px;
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

/* 图片预览样式 */
.image-preview {
  position: relative;
  display: inline-block;
}

.image-count {
  position: absolute;
  bottom: 0;
  right: 0;
  background-color: rgba(0, 0, 0, 0.6);
  color: white;
  font-size: 11px;
  padding: 1px 4px;
  border-radius: 0 0 3px 0;
}

.no-image {
  color: #999;
  font-size: 13px;
}

/* 优化搜索表单元素间距 - 更紧凑 */
:deep(.el-form-item) {
  margin-right: 5px;
  margin-bottom: 8px;
}

:deep(.el-input__wrapper) {
  height: 28px;
}

:deep(.el-input__inner) {
  height: 28px;
  line-height: 28px;
  font-size: 12px;
}

:deep(.el-select__wrapper) {
  height: 28px;
}

:deep(.el-select__input) {
  height: 28px;
  line-height: 28px;
  font-size: 12px;
}

/* 优化分页样式 - 更紧凑 */
:deep(.el-pagination) {
  margin-top: 8px;
  font-size: 12px;
}

:deep(.el-pagination__sizes .el-input__wrapper) {
  height: 24px;
}

:deep(.el-pagination__sizes .el-input__inner) {
  height: 24px;
  line-height: 24px;
  font-size: 11px;
}

:deep(.el-pagination__btn) {
  height: 24px;
  line-height: 24px;
  font-size: 11px;
  padding: 0 6px;
}

:deep(.el-pagination__number) {
  height: 24px;
  line-height: 24px;
  font-size: 11px;
  min-width: 24px;
  padding: 0;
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
