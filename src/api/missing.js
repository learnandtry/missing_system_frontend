import service from './index'

// 获取失踪人员列表
export const getMissingList = (params) => {
  return service.get('/missing/list', { params })
}

// 获取失踪人员详情
export const getMissingDetail = (id) => {
  return service.get(`/missing/detail/${id}`)
}

// 发布失踪人员信息
export const publishMissingPerson = (userId, data) => {
  // 只有当userId存在时才添加查询参数
  const url = userId ? `/missing/save?userId=${userId}` : '/missing/save'
  return service.post(url, data)
}

// 更新失踪人员信息
export const updateMissingPerson = (userId, id, data) => {
  return service.put(`/missing/update/${id}?userId=${userId}`, data)
}

// 删除失踪人员信息
export const deleteMissingPerson = (userId, id) => {
  return service.delete(`/missing/delete/${id}?userId=${userId}`)
}

// 管理员审核失踪人员信息
export const auditMissingPerson = (data) => {
  return service.put('/admin/missing/audit', data)
}

// 标记失踪人员为已找到
export const markAsFound = (id) => {
  return service.put(`/admin/missing/found/${id}`)
}

export const getMyPublish = (userId, params) => {
  return service.get('/missing/my-publish', { params: { ...params, userId } })
}

// 多条件查询失踪人员信息
export const searchMissingPersons = (params) => {
  return service.get('/missing/search', { params })
}

// 获取成功案例列表（首页用）
export const getSuccessStories = () => {
  return service.get('/home/data')
}

// 获取所有成功案例（分页）
export const getAllSuccessStories = (params) => {
  return service.get('/success/page', { params })
}

// 获取成功案例详情
export const getSuccessStoryDetail = (id) => {
  return service.get(`/success/detail/${id}`)
}

// 获取成功案例统计信息
export const getSuccessStoryStatistics = () => {
  return service.get('/success/statistics')
}
