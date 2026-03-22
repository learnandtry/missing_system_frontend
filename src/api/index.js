import axios from 'axios'
import { ElLoading, ElMessage } from 'element-plus'
import router from '../router'

// 创建axios实例
const service = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 10000,
})

// 请求拦截器
service.interceptors.request.use(
  (config) => {
    // 显示加载动画并保存实例
    config.loading = ElLoading.service({
      lock: true,
      text: '加载中...',
      background: 'rgba(0,0,0,0.1)',
    })

    return config
  },
  (error) => {
    // 关闭加载动画
    ElLoading.service().close()
    ElMessage.error('请求出错，请稍后再试')
    return Promise.reject(error)
  },
)

// 响应拦截器
service.interceptors.response.use(
  (response) => {
    // 关闭对应请求创建的加载动画
    response.config.loading.close()
    const res = response.data

    // 转换后端返回格式：将records转换为list，以兼容前端期望
    if (res.code === 200 && res.data && res.data.records) {
      res.data.list = res.data.records
    }

    // 成功状态码为200
    if (res.code === 200) {
      return res
    }

    // 错误处理
    let errorMsg = res.msg || '操作失败'
    ElMessage.error(errorMsg)

    return Promise.reject(new Error(errorMsg))
  },
  (error) => {
    // 关闭加载动画
    if (error.config && error.config.loading) {
      error.config.loading.close()
    } else {
      ElLoading.service().close()
    }

    let errorMsg = '请求失败，请稍后重试'

    // 区分不同类型的错误
    if (error.response) {
      // HTTP错误状态码处理
      const status = error.response.status
      switch (status) {
        case 400:
          errorMsg = '请求参数错误，请检查输入'
          break
        case 401:
          errorMsg = '未授权的操作'
          break
        case 403:
          errorMsg = '没有权限执行此操作'
          break
        case 404:
          errorMsg = '请求的资源不存在'
          break
        case 500:
          errorMsg = '服务器内部错误，请稍后重试'
          break
        case 502:
          errorMsg = '网关错误，请稍后重试'
          break
        case 503:
          errorMsg = '服务器正在维护，请稍后重试'
          break
        case 504:
          errorMsg = '请求超时，请稍后重试'
          break
        default:
          errorMsg = `请求失败，状态码：${status}`
      }
    } else if (error.request) {
      // 请求已发送但没有收到响应
      if (error.code === 'ECONNABORTED') {
        errorMsg = '请求超时，请检查网络连接'
      } else {
        errorMsg = '网络错误，请检查网络连接'
      }
    } else {
      // 请求配置错误
      errorMsg = `请求错误：${error.message}`
    }

    ElMessage.error(errorMsg)
    return Promise.reject(error)
  },
)

export default service
