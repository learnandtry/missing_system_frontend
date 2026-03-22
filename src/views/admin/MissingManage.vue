<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { getAllMissingList, auditMissing } from '@/api/admin'
import { markAsFound, deleteMissingPerson } from '@/api/missing'
import service from '@/api/index'
import {
  ElMessage,
  ElMessageBox,
  ElDialog,
  ElForm,
  ElFormItem,
  ElInput,
  ElSelect,
  ElOption,
  ElButton,
} from 'element-plus'

// 路由实例
const router = useRouter()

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
  status: '', // 默认显示所有状态，但后续会过滤掉待审核
})

// 审核弹窗状态
const auditDialog = reactive({
  visible: false,
  currentId: null,
  status: 1, // 默认审核通过
  auditOpinion: '',
  title: '',
})

// 详情弹窗状态
const detailDialog = reactive({
  visible: false,
  currentId: null,
  title: '失踪人员详情',
  detailData: null,
})

// 修改图片弹窗状态
const editImageDialog = reactive({
  visible: false,
  currentId: null,
  title: '修改失踪人员图片',
  imageUrls: [],
  uploading: false,
})

// 获取详情数据的API
import { getMissingDetail } from '@/api/missing'

// 审核表单验证规则
const auditRules = {
  status: [{ required: true, message: '请选择审核结果', trigger: 'change' }],
}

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
      // 过滤掉状态为0（待审核）的人员
      const filteredRecords = res.data.records.filter((item) => item.status !== 0)
      missingList.value = filteredRecords
      // 注意：这里total仍然是所有记录的总数，不是过滤后的数量
      // 如果需要准确的分页，需要后端支持多状态过滤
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
  searchForm.status = '' // 重置为全部状态，后续会通过前端过滤掉待审核人员
  pageInfo.currentPage = 1
  fetchMissingList()
}

// 查看详情
const goToDetail = async (id) => {
  detailDialog.currentId = id
  await fetchMissingDetail(id)
  detailDialog.visible = true
}

// 获取失踪人员详情数据
const fetchMissingDetail = async (id) => {
  try {
    const res = await getMissingDetail(id)
    if (res.code === 200) {
      detailDialog.detailData = res.data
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
  detailDialog.visible = false
  detailDialog.detailData = null
}

// 打开修改图片弹窗
const openEditImageDialog = (id) => {
  editImageDialog.currentId = id
  editImageDialog.imageUrls = [...(detailDialog.detailData?.imageUrls || [])]
  editImageDialog.visible = true
}

// 关闭修改图片弹窗
const closeEditImageDialog = () => {
  editImageDialog.visible = false
  editImageDialog.imageUrls = []
}

// 处理图片上传成功
const handleImageUploadSuccess = (response) => {
  if (response.code === 200 && response.msg) {
    editImageDialog.imageUrls.push(response.msg)
    ElMessage.success('图片上传成功')
  } else {
    ElMessage.error('图片上传失败')
    console.error('图片上传响应异常:', response)
  }
}

// 处理图片删除
const handleImageRemove = (uploadFile) => {
  if (!uploadFile || !uploadFile.url) return
  const index = editImageDialog.imageUrls.indexOf(uploadFile.url)
  if (index > -1) {
    editImageDialog.imageUrls.splice(index, 1)
  }
}

// 处理图片超出限制
const handleImageExceed = () => {
  ElMessage.warning('最多只能上传3张图片')
}

// 提交图片修改
const submitImageEdit = async () => {
  try {
    editImageDialog.uploading = true
    // 调用后端API来更新图片
    const res = await service.put(
      `/missing/update-images/${editImageDialog.currentId}`,
      editImageDialog.imageUrls,
    )
    if (res.code === 200) {
      ElMessage.success('图片修改成功')
      closeEditImageDialog()
      // 重新加载列表，确保列表中的图片也能更新
      await fetchMissingList()
    } else {
      ElMessage.error(res.msg || '图片修改失败')
    }
  } catch (error) {
    console.error('图片修改失败', error)
    ElMessage.error('图片修改失败，请重试')
  } finally {
    editImageDialog.uploading = false
  }
}

// 更新状态（标记为已找到）
const handleMarkAsFound = (id) => {
  ElMessageBox.confirm('确定要将该失踪人员标记为"已找到"吗？', '确认操作', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(async () => {
      try {
        const res = await markAsFound(id) // 标记为已找到
        if (res.code === 200) {
          ElMessage.success('标记成功')
          fetchMissingList() // 重新加载列表
        }
        // eslint-disable-next-line no-unused-vars
      } catch (error) {
        ElMessage.error('操作失败')
      }
    })
    .catch(() => {
      // 取消操作
    })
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

// 打开审核弹窗
const openAuditDialog = (id, status = 1) => {
  auditDialog.currentId = id
  auditDialog.status = status
  auditDialog.auditOpinion = ''
  auditDialog.title = '审核失踪人员信息'
  auditDialog.visible = true
}

// 提交审核
const submitAudit = async () => {
  try {
    const data = {
      id: auditDialog.currentId,
      status: auditDialog.status,
      auditOpinion: auditDialog.auditOpinion,
    }
    const res = await auditMissing(data)
    if (res.code === 200) {
      ElMessage.success(`审核${auditDialog.status === 1 ? '通过' : '驳回'}成功`)
      auditDialog.visible = false
      fetchMissingList() // 重新加载列表
    }
  } catch (error) {
    console.error('审核失败', error)
    ElMessage.error('审核操作失败')
  }
}

// 关闭审核弹窗
const closeAuditDialog = () => {
  auditDialog.visible = false
}

// 删除失踪人员信息
const handleDelete = (id) => {
  ElMessageBox.confirm('确定要删除该失踪人员信息吗？此操作不可恢复！', '确认删除', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'danger',
  })
    .then(async () => {
      try {
        // 从localStorage获取管理员的userId
        const userId = localStorage.getItem('userId')
        const res = await deleteMissingPerson(userId, id)
        if (res.code === 200) {
          ElMessage.success('删除成功')
          fetchMissingList() // 重新加载列表
        }
      } catch (error) {
        console.error('删除失败', error)
        ElMessage.error('删除操作失败')
      }
    })
    .catch(() => {
      // 取消操作
    })
}
</script>

<template>
  <div class="missing-manage-container">
    <el-card v-loading="loading">
      <template v-slot:header>
        <div>
          <h2>失踪信息管理</h2>
        </div>
      </template>

      <!-- 搜索区域 -->
      <el-form :inline="true" :model="searchForm" class="search-form">
        <el-form-item label="姓名">
          <el-input v-model="searchForm.name" placeholder="请输入失踪人员姓名"></el-input>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="searchForm.status" placeholder="请选择状态">
            <el-option label="全部" value=""></el-option>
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

      <!-- 列表区域 -->
      <el-table
        :data="missingList"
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
        <el-table-column prop="missingTime" label="失踪时间" width="180"></el-table-column>
        <el-table-column prop="missingLocation" label="失踪地点" min-width="150"></el-table-column>
        <el-table-column label="状态" width="120">
          <template #default="scope">
            <el-tag :type="getStatusTagType(scope.row.status)">
              {{ formatStatus(scope.row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="图片" width="100">
          <template #default="scope">
            <div
              class="image-preview"
              v-if="
                scope.row.imageUrls &&
                Array.isArray(scope.row.imageUrls) &&
                scope.row.imageUrls.length > 0
              "
            >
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
        <el-table-column label="操作" width="450">
          <template #default="scope">
            <el-button link @click="goToDetail(scope.row.id)">查看详情</el-button>

            <el-button link type="warning" @click="openEditImageDialog(scope.row.id)">
              修改图片
            </el-button>

            <el-button
              link
              type="primary"
              @click="openAuditDialog(scope.row.id, 1)"
              v-if="[0].includes(scope.row.status)"
            >
              审核通过
            </el-button>

            <el-button
              link
              type="danger"
              @click="openAuditDialog(scope.row.id, 2)"
              v-if="[0].includes(scope.row.status)"
            >
              审核驳回
            </el-button>

            <el-button
              link
              @click="handleMarkAsFound(scope.row.id)"
              v-if="[1].includes(scope.row.status)"
            >
              标记为已找到
            </el-button>

            <el-button link type="danger" @click="handleDelete(scope.row.id)"> 删除 </el-button>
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

      <!-- 审核弹窗 -->
      <el-dialog
        v-model="auditDialog.visible"
        :title="auditDialog.title"
        width="500px"
        @close="closeAuditDialog"
      >
        <el-form label-position="top" size="large">
          <el-form-item label="审核结果">
            <el-select
              v-model="auditDialog.status"
              placeholder="请选择审核结果"
              style="width: 100%"
            >
              <el-option label="审核通过" value="1"></el-option>
              <el-option label="审核驳回" value="2"></el-option>
            </el-select>
          </el-form-item>
          <el-form-item label="审核意见">
            <el-input
              v-model="auditDialog.auditOpinion"
              type="textarea"
              :rows="4"
              placeholder="请输入审核意见（可选）"
            ></el-input>
          </el-form-item>
        </el-form>
        <template #footer>
          <span class="dialog-footer">
            <el-button @click="closeAuditDialog">取消</el-button>
            <el-button type="primary" @click="submitAudit">提交审核</el-button>
          </span>
        </template>
      </el-dialog>

      <!-- 详情弹窗 -->
      <el-dialog
        v-model="detailDialog.visible"
        :title="detailDialog.title"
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
                    :src="url"
                    :preview-src-list="detailDialog.detailData.imageUrls"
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

      <!-- 修改图片弹窗 -->
      <el-dialog
        v-model="editImageDialog.visible"
        :title="editImageDialog.title"
        width="600px"
        @close="closeEditImageDialog"
      >
        <div class="edit-image-content">
          <el-form label-position="top" size="large">
            <el-form-item label="上传图片">
              <el-upload
                class="upload-demo"
                action="/api/upload"
                :on-success="handleImageUploadSuccess"
                :on-remove="handleImageRemove"
                :file-list="editImageDialog.imageUrls.map((url) => ({ url }))"
                list-type="picture-card"
                :limit="3"
                :on-exceed="handleImageExceed"
              >
                <el-icon><Plus /></el-icon>
              </el-upload>
              <div class="el-upload__tip">最多上传3张照片，支持JPG、PNG格式（可选）</div>
            </el-form-item>
          </el-form>
        </div>
        <template #footer>
          <span class="dialog-footer">
            <el-button @click="closeEditImageDialog">取消</el-button>
            <el-button type="primary" @click="submitImageEdit" :loading="editImageDialog.uploading"
              >提交修改</el-button
            >
          </span>
        </template>
      </el-dialog>
    </el-card>
  </div>
</template>

<style scoped>
.missing-manage-container {
  width: 100%;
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
</style>
