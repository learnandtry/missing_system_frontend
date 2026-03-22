import service from './index'

// 用户登录
export const login = (data) => {
  return service.post('/user/login', data)
}

// 用户注册
export const register = (data) => {
  return service.post('/user/register', data)
}

// 获取用户信息
export const getUserInfo = (userId) => {
  return service.get(`/user/info/${userId}`)
}

// 更新用户信息
export const updateUserInfo = (userId, data) => {
  return service.put(`/user/info/${userId}`, data)
}

// 修改密码
export const updatePassword = (userId, data) => {
  return service.put(`/user/password/${userId}`, data)
}

// 退出登录
export const logout = () => {
  return service.post('/user/logout')
}

// 获取用户列表（管理员）
export const getUserList = (params) => {
  return service.get('/admin/user/list', { params })
}

// 获取平台统计数据
export const getStatistics = () => {
  return service.get('/statistics')
}

// 禁用/启用用户（管理员）
export const updateUserStatus = (id, status) => {
  return service.put(`/admin/user/status/${id}`, { status })
}
