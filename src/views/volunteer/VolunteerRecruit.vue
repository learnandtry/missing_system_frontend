<template>
  <div class="volunteer-recruit-container">
    <h2 class="page-title">志愿者招募</h2>
    <p class="page-desc">加入我们，一起帮助失踪者家庭团聚，填写信息即可成为志愿者</p>

    <!-- 志愿者招募表单（仅对非志愿者或未登录用户可见） -->
    <el-form
      v-if="!userStore.userId || userStore.role !== 'volunteer'"
      ref="recruitForm"
      :model="formData"
      :rules="formRules"
      label-width="120px"
      class="recruit-form"
    >
      <el-form-item label="用户名" prop="username">
        <el-input v-model="formData.username" placeholder="请输入用户名" />
      </el-form-item>

      <el-form-item label="密码" prop="password">
        <el-input
          v-model="formData.password"
          type="password"
          placeholder="请输入密码"
          show-password
        />
      </el-form-item>

      <el-form-item label="姓名" prop="name">
        <el-input v-model="formData.name" placeholder="请输入您的姓名" />
      </el-form-item>

      <el-form-item label="手机号码" prop="phone">
        <el-input v-model="formData.phone" placeholder="请输入手机号码（用于联系）" />
      </el-form-item>

      <el-form-item label="所在城市" prop="city">
        <el-input v-model="formData.city" placeholder="请输入您所在的城市" />
      </el-form-item>

      <el-form-item label="擅长领域" prop="skills">
        <el-select v-model="formData.skills" multiple placeholder="请选择您擅长的领域（可多选）">
          <el-option label="信息整理" value="info_organize" />
          <el-option label="线下寻人" value="offline_search" />
          <el-option label="网络扩散" value="online_spread" />
          <el-option label="心理疏导" value="psychological_counseling" />
        </el-select>
      </el-form-item>

      <el-form-item label="可参与时间" prop="availableTime">
        <el-radio-group v-model="formData.availableTime">
          <el-radio label="工作日" />
          <el-radio label="周末" />
          <el-radio label="全天均可" />
          <el-radio label="弹性时间" />
        </el-radio-group>
      </el-form-item>

      <el-form-item label="备注信息">
        <el-input
          v-model="formData.remark"
          type="textarea"
          rows="4"
          placeholder="请输入您的其他想法或建议（选填）"
        />
      </el-form-item>

      <el-form-item>
        <el-button type="primary" @click="handleSubmit">提交申请</el-button>
        <el-button @click="handleReset">重置</el-button>
      </el-form-item>
    </el-form>

    <!-- 所有线索列表（仅对志愿者可见） -->
    <div v-if="userStore.userId && userStore.role === 'volunteer'" class="clues-section">
      <h3 class="section-title">所有线索列表</h3>
      <p class="section-desc">作为志愿者，您可以查看平台上的所有线索信息，协助寻找失踪人员</p>

      <el-table v-loading="loading" :data="cluesList" style="width: 100%" border>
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
        <el-table-column label="线索状态" width="120">
          <template #default="scope">
            <el-tag :type="getStatusTagType(scope.row.status)">
              {{ formatStatus(scope.row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createTime" label="提交时间" width="180"></el-table-column>
        <el-table-column label="操作" width="150">
          <template #default="scope">
            <el-button type="text" @click="goToMissingDetail(scope.row.missingId)">
              查看详情
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <!-- 空状态 -->
      <el-empty v-if="!loading && cluesList.length === 0" description="暂无线索数据"></el-empty>

      <!-- 分页组件 -->
      <div v-if="!loading && cluesList.length > 0" class="pagination-container">
        <el-pagination
          v-model:current-page="pagination.currentPage"
          v-model:page-size="pagination.pageSize"
          :page-sizes="[10, 20, 50, 100]"
          layout="total, sizes, prev, pager, next, jumper"
          :total="pagination.total"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </div>

    <!-- 非志愿者提示 -->
    <div v-else-if="userStore.userId" class="clues-section">
      <h3 class="section-title">所有线索列表</h3>
      <el-alert
        title="提示"
        type="info"
        description="只有志愿者才能查看所有线索列表，请先注册成为志愿者。"
        show-icon
      ></el-alert>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores/userStore'
import { useRouter } from 'vue-router'
import axios from 'axios'
import { getAllClues } from '@/api/clue'

// 表单数据
const formData = reactive({
  username: '',
  password: '',
  name: '',
  phone: '',
  city: '',
  skills: [],
  availableTime: '',
  remark: '',
})

// 表单验证规则
const formRules = reactive({
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码长度不能少于6个字符', trigger: 'blur' },
  ],
  name: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  phone: [
    { required: true, message: '请输入手机号码', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号码', trigger: 'blur' },
  ],
  city: [{ required: true, message: '请输入所在城市', trigger: 'blur' }],
  skills: [{ required: true, message: '请选择擅长领域', trigger: 'change' }],
  availableTime: [{ required: true, message: '请选择可参与时间', trigger: 'change' }],
})

// 表单引用
const recruitForm = ref(null)

// 用户状态（判断是否登录）
const userStore = useUserStore()
const router = useRouter()

// 线索列表数据
const cluesList = ref([])
const loading = ref(false)

// 分页数据
const pagination = reactive({
  currentPage: 1,
  pageSize: 10,
  total: 0,
})

// 提交表单
const handleSubmit = async () => {
  // 验证表单
  await recruitForm.value.validate()
  try {
    // 调用后端接口提交数据
    const res = await axios.post('/api/volunteer/recruit', {
      ...formData,
    })
    if (res.data.code === 200) {
      ElMessage.success('注册成功！请登录')
      recruitForm.value.resetFields() // 重置表单
      // 显示登录弹窗
      userStore.showLogin()
    } else {
      ElMessage.error(res.data.msg || '注册失败，请重试')
    }
  } catch (err) {
    console.error('志愿者注册失败：', err)
    ElMessage.error('网络异常，请稍后重试')
  }
}

// 重置表单
const handleReset = () => {
  recruitForm.value.resetFields()
}

// 获取所有线索列表
const fetchCluesList = async () => {
  loading.value = true
  try {
    const res = await getAllClues({
      pageNum: pagination.currentPage,
      pageSize: pagination.pageSize,
    })
    if (res.code === 200) {
      cluesList.value = res.data.records || []
      pagination.total = res.data.total || 0
    } else {
      ElMessage.error(res.message || '获取线索列表失败')
    }
  } catch (err) {
    console.error('获取线索列表失败：', err)
    ElMessage.error('网络异常，请稍后重试')
  } finally {
    loading.value = false
  }
}

// 格式化线索状态
const formatStatus = (status) => {
  const statusMap = {
    0: '待核实',
    1: '有效',
    2: '无效',
  }
  return statusMap[status] || '未知'
}

// 获取状态标签类型
const getStatusTagType = (status) => {
  const typeMap = {
    0: 'warning',
    1: 'success',
    2: 'danger',
  }
  return typeMap[status] || 'info'
}

// 查看失踪人员详情
const goToMissingDetail = (missingId) => {
  router.push(`/missing/detail/${missingId}`)
}

// 分页大小变化
const handleSizeChange = (size) => {
  pagination.pageSize = size
  fetchCluesList()
}

// 当前页变化
const handleCurrentChange = (current) => {
  pagination.currentPage = current
  fetchCluesList()
}

// 组件挂载时获取线索列表
onMounted(() => {
  if (userStore.userId && userStore.role === 'volunteer') {
    fetchCluesList()
  }
})

// 监听用户状态变化，当登录状态或角色变化时重新检查并加载数据
watch(
  [() => userStore.userId, () => userStore.role],
  ([newUserId, newRole]) => {
    if (newUserId && newRole === 'volunteer') {
      fetchCluesList()
    }
  },
  { deep: true },
)
</script>

<style scoped>
.volunteer-recruit-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
}

.page-title {
  font-size: 24px;
  color: var(--text-color);
  margin-bottom: 10px;
  font-weight: 600;
}

.page-desc {
  color: var(--text-secondary);
  margin-bottom: 30px;
  padding-left: 2px;
}

.recruit-form {
  background-color: var(--bg-light);
  padding: 30px;
  border-radius: var(--radius-md);
  box-shadow: var(--card-shadow);
  margin-bottom: 40px;
}

/* 线索列表部分样式 */
.clues-section {
  background-color: var(--bg-light);
  padding: 30px;
  border-radius: var(--radius-md);
  box-shadow: var(--card-shadow);
}

.section-title {
  font-size: 20px;
  color: var(--text-color);
  margin-bottom: 10px;
  font-weight: 600;
}

.section-desc {
  color: var(--text-secondary);
  margin-bottom: 20px;
  padding-left: 2px;
}

.clue-content {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 100%;
}

.pagination-container {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}
</style>
