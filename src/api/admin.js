import service from './index'

// 获取控制台统计数据
export const getDashboardStats = () => {
  return service.get('/admin/dashboard/stats')
}

// 管理员获取所有失踪信息（带审核状态）
export const getAllMissingList = (params) => {
  return service.get('/admin/missing/all', { params })
}

// 审核失踪信息
export const auditMissing = (data) => {
  return service.put('/admin/missing/audit', data)
}

// 管理员删除失踪信息
export const deleteMissingPerson = (id) => {
  // 使用修改后的现有接口，添加admin=true参数
  return service.delete(`/missing/delete/${id}?userId=1&admin=true`)
}

// 管理员获取所有线索
export const getAllClues = (params) => {
  return service.get('/admin/clue/all', { params })
}

// 处理线索
export const handleClue = (data) => {
  return service.put('/admin/clue/handle', data)
}

// 管理员批量删除线索
export const batchDeleteClues = (ids) => {
  return service.delete('/admin/clue/batch-delete', { data: { ids } })
}

// 获取所有用户
export const getAllUsers = (params) => {
  return service.get('/admin/user/all', { params })
}

// 修改用户状态
export const updateUserStatus = (id, status) => {
  return service.put(`/admin/user/status/${id}`, { status })
}

// 删除用户
export const deleteUser = (id) => {
  return service.delete(`/admin/user/delete/${id}`)
}
