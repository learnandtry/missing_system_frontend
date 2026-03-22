<!-- src/App.vue -->
<template>
  <div id="app">
    <!-- 全局加载状态 -->
    <div v-if="globalLoading" class="global-loading">
      <div class="loading-spinner"></div>
      <span>加载中...</span>
    </div>

    <!-- 全局错误提示 -->
    <div v-if="globalError" class="global-error">
      <el-alert
        :title="globalError"
        type="error"
        :closable="true"
        @close="clearGlobalError"
        show-icon
      />
    </div>

    <!-- 主内容区域 -->
    <router-view />
  </div>
</template>

<script setup>
import { ref, onMounted, onErrorCaptured } from 'vue'
import { ElMessage } from 'element-plus'

// 全局状态
const globalLoading = ref(false)
const globalError = ref('')

// 清除全局错误
const clearGlobalError = () => {
  globalError.value = ''
}

// 全局错误捕获
onErrorCaptured((error, instance, info) => {
  console.error('全局错误捕获:', error, info)
  globalError.value = '应用发生错误，请刷新页面重试'
  ElMessage.error('应用发生错误')
  return false // 阻止错误继续向上传播
})

// 应用初始化
onMounted(() => {
  // 设置全局加载状态
  globalLoading.value = true
  setTimeout(() => {
    globalLoading.value = false
  }, 500)

  // 监听网络状态
  window.addEventListener('online', () => {
    ElMessage.success('网络连接已恢复')
  })

  window.addEventListener('offline', () => {
    ElMessage.warning('网络连接已断开')
  })
})
</script>

<style>
/* 全局样式重置 */
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

html,
body {
  height: 100%;
  font-family:
    -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  font-size: 14px;
  line-height: 1.5;
  color: #333;
  background-color: #f5f7fa;
}

#app {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

/* 全局加载状态样式 */
.global-loading {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(255, 255, 255, 0.9);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  z-index: 9999;
}

.loading-spinner {
  width: 40px;
  height: 40px;
  border: 4px solid #f3f3f3;
  border-top: 4px solid #409eff;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin-bottom: 10px;
}

@keyframes spin {
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
}

/* 全局错误提示样式 */
.global-error {
  position: fixed;
  top: 20px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 9998;
  width: 90%;
  max-width: 600px;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .global-error {
    width: 95%;
    top: 10px;
  }
}

/* 自定义滚动条样式 */
::-webkit-scrollbar {
  width: 6px;
}

::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 3px;
}

::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 3px;
}

::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
}

/* 链接样式 */
a {
  color: #409eff;
  text-decoration: none;
}

a:hover {
  color: #66b1ff;
}

/* 按钮样式增强 */
.el-button {
  transition: all 0.3s ease;
}

.el-button:hover {
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(64, 158, 255, 0.2);
}

/* 卡片样式增强 */
.el-card {
  transition: all 0.3s ease;
}

.el-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

/* 表单样式优化 */
.el-form-item__label {
  font-weight: 500;
}

.el-input__inner:focus,
.el-textarea__inner:focus {
  border-color: #409eff;
  box-shadow: 0 0 0 2px rgba(64, 158, 255, 0.2);
}

/* 表格样式优化 */
.el-table {
  border-radius: 8px;
  overflow: hidden;
}

.el-table th {
  background-color: #f5f7fa;
  font-weight: 600;
}

/* 分页样式优化 */
.el-pagination {
  justify-content: center;
  margin-top: 20px;
}

/* 消息提示样式优化 */
.el-message {
  z-index: 9999;
}

/* 空状态样式 */
.el-empty {
  padding: 40px 0;
}

.el-empty__description {
  margin-top: 10px;
  color: #909399;
}
</style>
