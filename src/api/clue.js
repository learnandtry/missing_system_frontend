import service from './index'

// 已有的接口...
export const getMyPublishList = (userId, params) => {
  return service.get('/clue/my-publish', { params: { ...params, userId } })
}

export const takeDownPublish = (userId, clueId) => {
  return service.post('/clue/take-down', { clueId, userId })
}

// 新增：获取我的线索列表接口（对应MyClue.vue的导入）
export const getMyClueList = (userId, params) => {
  // 接口路径需与后端ClueController中获取我的线索的接口匹配
  // 例如后端接口是 GET /clue/my-clue，则这里用这个路径
  return service.get('/clue/my-clue', { params: { ...params, userId } })
}

// 新增：提交线索接口
export const submitClue = (userId, data) => {
  return service.post('/clue/save', { ...data, userId })
}

// 新增：获取线索详情接口
export const getClueDetail = (id) => {
  return service.get(`/clue/detail?clueId=${id}`)
}

// 新增：更新线索接口
export const updateClue = (userId, id, data) => {
  return service.put(`/clue/${id}?userId=${userId}`, data)
}

// 新增：删除线索接口
export const deleteClue = (userId, id) => {
  // 使用批量删除接口删除单个线索
  return service.delete('/clue/batch-delete', {
    data: [id],
    params: { userId },
  })
}

// 新增：更新线索状态接口
export const updateClueStatus = (userId, id, status) => {
  return service.put(`/clue/${id}/status?userId=${userId}`, { status })
}

// 提供线索接口
export const provideClue = (data) => {
  return service.post('/clue/save', data)
}

// 获取所有线索列表接口
export const getAllClues = (params) => {
  return service.get('/clue/list', { params })
}
