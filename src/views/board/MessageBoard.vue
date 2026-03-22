<template>
  <div class="message-board">
    <!-- 页面标题 -->
    <div class="board-header">
      <h2>爱心留言板</h2>
      <p>在这里分享线索、交流信息，让我们一起助力团圆</p>
    </div>

    <!-- 发布留言区域 -->
    <div class="post-message">
      <div class="nickname-input">
        <input
          v-model="userNickname"
          type="text"
          placeholder="请输入您的昵称（选填，默认：爱心网友）"
          :maxlength="20"
        />
      </div>
      <textarea
        v-model="messageContent"
        placeholder="请输入您的留言（可以是寻亲线索、鼓励话语或建议）..."
        :maxlength="500"
        @input="handleTextareaInput"
      ></textarea>
      <div class="post-footer">
        <span class="word-count">{{ messageContent.length }}/500</span>
        <button
          class="submit-btn"
          @click="submitMessage"
          :disabled="!messageContent.trim() || submitting"
        >
          <span v-if="!submitting">发布留言</span>
          <span v-if="submitting">发布中...</span>
        </button>
      </div>
    </div>

    <!-- 留言列表 -->
    <div class="messages-list">
      <h3>
        最新留言 <span class="count">({{ totalCount }})</span>
      </h3>

      <!-- 加载状态 -->
      <div class="loading" v-if="loading && messages.length === 0">
        <div class="spinner"></div>
        <p>加载留言中...</p>
      </div>

      <!-- 空状态 -->
      <div class="empty-state" v-if="!loading && messages.length === 0">
        <el-empty description="还没有留言，快来发布第一条吧～" />
      </div>

      <!-- 留言项 -->
      <div class="message-item" v-for="msg in messages" :key="msg.id">
        <div class="user-info">
          <img :src="getAvatarUrl(msg)" alt="用户头像" class="avatar" />
          <div class="user-detail">
            <span class="username">{{ msg.username }}</span>
            <span class="time">{{ formatTime(msg.createTime) }}</span>
          </div>
        </div>
        <div class="message-content">{{ msg.content }}</div>
        <div class="message-actions">
          <!-- 点赞按钮 -->
          <button
            class="like-btn"
            :class="{ liked: likedMessages.has(msg.id) }"
            @click="toggleLike(msg.id)"
          >
            <span class="like-icon">❤</span>
            <span class="like-count">{{ msg.likeCount }}</span>
          </button>

          <!-- 仅自己的留言显示删除按钮 -->
          <button class="delete-btn" v-if="isOwnMessage(msg)" @click="confirmDelete(msg.id)">
            删除
          </button>
        </div>
      </div>

      <!-- 加载更多 -->
      <div class="load-more" v-if="!loading && hasMore">
        <button @click="loadMoreMessages" :disabled="loadingMore">
          <span v-if="!loadingMore">加载更多</span>
          <span v-if="loadingMore">加载中...</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/userStore'
import { ElMessage, ElEmpty } from 'element-plus'

// 路由实例
const router = useRouter()
const userStore = useUserStore()

// 状态管理
const messageContent = ref('') // 新留言内容
const userNickname = ref('') // 用户昵称
const messages = ref([]) // 留言列表
const totalCount = ref(0) // 总留言数
const loading = ref(false) // 初始加载状态
const loadingMore = ref(false) // 加载更多状态
const submitting = ref(false) // 提交留言状态
const currentPage = ref(1) // 当前页码
const pageSize = ref(10) // 每页条数
const hasMore = ref(true) // 是否有更多留言
const likedMessages = ref(new Set()) // 已点赞的留言ID集合

// 从本地存储获取留言数据
const getLocalMessages = () => {
  const stored = localStorage.getItem('messageBoardMessages')
  return stored ? JSON.parse(stored) : []
}

// 保存留言数据到本地存储
const saveLocalMessages = (msgList) => {
  localStorage.setItem('messageBoardMessages', JSON.stringify(msgList))
}

// 从本地存储获取点赞数据
const getLocalLikes = () => {
  const stored = localStorage.getItem('messageBoardLikes')
  return stored ? new Set(JSON.parse(stored)) : new Set()
}

// 保存点赞数据到本地存储
const saveLocalLikes = (likeSet) => {
  localStorage.setItem('messageBoardLikes', JSON.stringify([...likeSet]))
}

// 格式化时间显示（例如：刚刚、1分钟前、2小时前、3天前或2023-10-01 14:30）
const formatTime = (timeString) => {
  const now = new Date()
  const msgTime = new Date(timeString)
  const diffMs = now - msgTime

  // 计算不同时间单位的差值
  const diffSeconds = Math.floor(diffMs / 1000)
  const diffMinutes = Math.floor(diffMs / (1000 * 60))
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  // 根据时间差返回不同的显示格式
  if (diffSeconds < 60) {
    return '刚刚'
  } else if (diffMinutes < 60) {
    return `${diffMinutes}分钟前`
  } else if (diffHours < 24) {
    return `${diffHours}小时前`
  } else if (diffDays < 7) {
    return `${diffDays}天前`
  } else {
    return msgTime.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    })
  }
}

// 判断是否是自己的留言
const isOwnMessage = (msg) => {
  return msg.userId === userStore.userId
}

// 生成头像URL（使用Picsum Photos服务，提供美观的人像或风景图片）
const getAvatarUrl = (msg) => {
  // 使用用户名+用户ID生成唯一种子，确保每个用户的头像固定
  const seed = msg.username + msg.userId
  // 计算种子哈希值，用于生成固定的图片ID
  let hash = 0
  for (let i = 0; i < seed.length; i++) {
    hash = seed.charCodeAt(i) + ((hash << 5) - hash)
  }
  // 将哈希值转换为正数，并取前3位作为图片ID
  const imgId = Math.abs(hash) % 1000
  // 使用Picsum Photos服务，生成高质量的风景或人像图片
  return `https://picsum.photos/id/${imgId}/48/48`
}

// 更新所有留言的头像URL
const updateAllAvatars = () => {
  const allMessages = getLocalMessages()
  let updated = false

  // 遍历所有留言，更新头像URL
  allMessages.forEach((msg) => {
    // 检查是否需要更新头像（如果是旧的头像，包括Robohash或其他服务）
    if (
      !msg.avatar ||
      msg.avatar.includes('robohash.org') ||
      msg.avatar.includes('picsum.photos') ||
      msg.avatar.includes('dicebear.com') ||
      msg.avatar.includes('gravatar.com')
    ) {
      msg.avatar = getAvatarUrl(msg)
      updated = true
    }
  })

  // 如果有更新，保存到本地存储
  if (updated) {
    saveLocalMessages(allMessages)
  }
}

// 处理文本框输入（限制高度）
const handleTextareaInput = (e) => {
  // 自动调整文本框高度，最大150px
  e.target.style.height = 'auto'
  e.target.style.height = Math.min(e.target.scrollHeight, 150) + 'px'
}

// 获取留言列表
const fetchMessages = async (isLoadMore = false) => {
  if (isLoadMore) {
    loadingMore.value = true
  } else {
    loading.value = true
    currentPage.value = 1 // 重新加载时重置页码
  }

  try {
    // 从本地存储获取留言数据
    const allMessages = getLocalMessages()

    // 按时间倒序排序
    allMessages.sort((a, b) => new Date(b.createTime) - new Date(a.createTime))

    // 分页处理
    const startIndex = isLoadMore ? messages.value.length : 0
    const endIndex = startIndex + pageSize.value
    const pageMessages = allMessages.slice(startIndex, endIndex)

    // 处理加载更多
    if (isLoadMore) {
      messages.value = [...messages.value, ...pageMessages]
    } else {
      messages.value = pageMessages
    }

    totalCount.value = allMessages.length
    // 判断是否还有更多
    hasMore.value = messages.value.length < totalCount.value

    // 加载点赞状态
    likedMessages.value = getLocalLikes()
  } catch (error) {
    console.error('获取留言失败：', error)
    ElMessage.error('加载留言失败，请稍后再试')
  } finally {
    loading.value = false
    loadingMore.value = false
  }
}

// 提交留言
const submitMessage = async () => {
  const content = messageContent.value.trim()
  if (!content) return

  submitting.value = true
  try {
    // 从本地存储获取现有留言
    const allMessages = getLocalMessages()

    // 创建新留言
    const username = userNickname.value.trim() || '爱心网友'
    const newMsg = {
      id: `msg-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      userId: userStore.userId || `anon-${Date.now()}`,
      username: username,
      avatar: '', // 稍后由getAvatarUrl函数生成
      content: content,
      createTime: new Date().toISOString(),
      likeCount: 0,
      isLiked: false,
    }
    // 生成头像URL
    newMsg.avatar = getAvatarUrl(newMsg)

    // 添加到所有留言的最前面
    allMessages.unshift(newMsg)

    // 保存到本地存储
    saveLocalMessages(allMessages)

    // 更新当前列表
    messages.value.unshift(newMsg)
    totalCount.value++

    // 清空输入框
    messageContent.value = ''
    userNickname.value = ''

    // 重置文本框高度
    const textarea = document.querySelector('.post-message textarea')
    if (textarea) {
      textarea.style.height = 'auto'
    }

    ElMessage.success('留言发布成功！')

    // 自动滚动到最新留言
    setTimeout(() => {
      const firstMessage = document.querySelector('.message-item:first-child')
      if (firstMessage) {
        firstMessage.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        })
      }
    }, 100)
  } catch (error) {
    console.error('发布留言失败：', error)
    ElMessage.error('发布留言失败，请稍后再试')
  } finally {
    submitting.value = false
  }
}

// 确认删除留言
const confirmDelete = (msgId) => {
  if (confirm('确定要删除这条留言吗？')) {
    deleteMessage(msgId)
  }
}

// 删除留言
const deleteMessage = async (msgId) => {
  try {
    // 从本地存储获取所有留言
    const allMessages = getLocalMessages()

    // 过滤掉要删除的留言
    const updatedMessages = allMessages.filter((msg) => msg.id !== msgId)

    // 保存到本地存储
    saveLocalMessages(updatedMessages)

    // 从当前列表中移除
    messages.value = messages.value.filter((msg) => msg.id !== msgId)
    totalCount.value--

    // 如果删除的留言有点赞，也从点赞记录中移除
    if (likedMessages.value.has(msgId)) {
      likedMessages.value.delete(msgId)
      saveLocalLikes(likedMessages.value)
    }

    ElMessage.success('留言已删除')
  } catch (error) {
    console.error('删除留言失败：', error)
    ElMessage.error('删除失败，请稍后再试')
  }
}

// 点赞/取消点赞
const toggleLike = async (msgId) => {
  try {
    const msgIndex = messages.value.findIndex((msg) => msg.id === msgId)
    if (msgIndex === -1) return

    const msg = messages.value[msgIndex]
    const isCurrentlyLiked = likedMessages.value.has(msgId)

    // 更新当前列表中的点赞状态
    if (isCurrentlyLiked) {
      // 取消点赞
      msg.likeCount--
      likedMessages.value.delete(msgId)
    } else {
      // 点赞
      msg.likeCount++
      likedMessages.value.add(msgId)
    }

    // 更新留言数据
    messages.value[msgIndex] = { ...msg }

    // 从本地存储获取所有留言并更新点赞数
    const allMessages = getLocalMessages()
    const localMsgIndex = allMessages.findIndex((m) => m.id === msgId)
    if (localMsgIndex !== -1) {
      allMessages[localMsgIndex].likeCount = msg.likeCount
      allMessages[localMsgIndex].isLiked = !isCurrentlyLiked
      saveLocalMessages(allMessages)
    }

    // 保存点赞状态到本地存储
    saveLocalLikes(likedMessages.value)
  } catch (error) {
    console.error('点赞操作失败：', error)
    ElMessage.error('操作失败，请稍后再试')
  }
}

// 加载更多留言
const loadMoreMessages = () => {
  currentPage.value++
  fetchMessages(true)
}

// 显示登录弹窗
const toLogin = () => {
  userStore.showLogin()
}

// 添加示例留言数据
const addSampleMessages = () => {
  const existingMessages = getLocalMessages()

  // 检查是否已存在示例数据
  const hasSampleData = existingMessages.some((msg) => msg.id.startsWith('msg-sample-'))
  if (hasSampleData) return // 如果已有示例数据则不再添加

  const sampleMessages = [
    {
      id: `msg-sample-1`,
      userId: `user-1`,
      username: '热心市民小李',
      avatar: '', // 稍后由getAvatarUrl函数生成
      content: '希望所有失踪的孩子都能早日回家，家人都在等着你们！',
      createTime: new Date(Date.now() - 3600000 * 24 * 3).toISOString(), // 3天前
      likeCount: 15,
      isLiked: false,
    },
    {
      id: `msg-sample-2`,
      userId: `user-2`,
      username: '爱心志愿者',
      avatar: '', // 稍后由getAvatarUrl函数生成
      content: '我们志愿者团队一直在关注失踪儿童问题，愿意提供任何帮助！',
      createTime: new Date(Date.now() - 3600000 * 24 * 2).toISOString(), // 2天前
      likeCount: 8,
      isLiked: false,
    },
    {
      id: `msg-sample-3`,
      userId: `user-3`,
      username: '孩子家长',
      avatar: '', // 稍后由getAvatarUrl函数生成
      content: '感谢这个平台，让我们有机会分享信息，谢谢大家的关心和帮助！',
      createTime: new Date(Date.now() - 3600000 * 24).toISOString(), // 1天前
      likeCount: 22,
      isLiked: false,
    },
    {
      id: `msg-sample-4`,
      userId: `user-4`,
      username: '爱心网友',
      avatar: '', // 稍后由getAvatarUrl函数生成
      content: '每次看到失踪儿童的信息都很揪心，希望能通过大家的力量让更多家庭团聚！',
      createTime: new Date(Date.now() - 3600000 * 12).toISOString(), // 12小时前
      likeCount: 6,
      isLiked: false,
    },
    {
      id: `msg-sample-5`,
      userId: `user-5`,
      username: '公益组织',
      avatar: '', // 稍后由getAvatarUrl函数生成
      content: '我们会定期组织寻人活动，欢迎大家关注和参与！',
      createTime: new Date(Date.now() - 3600000 * 6).toISOString(), // 6小时前
      likeCount: 12,
      isLiked: false,
    },
  ]

  // 为示例留言生成头像URL
  sampleMessages.forEach((msg) => {
    msg.avatar = getAvatarUrl(msg)
  })

  // 将示例数据添加到现有数据中
  const updatedMessages = [...sampleMessages, ...existingMessages]
  saveLocalMessages(updatedMessages)
}

// 页面加载时获取留言
onMounted(() => {
  // 更新所有已存储留言的头像URL
  updateAllAvatars()
  addSampleMessages() // 添加示例数据
  fetchMessages()
})
</script>

<style scoped>
.message-board {
  max-width: 900px;
  margin: 0 auto;
  padding: 20px;
}

.board-header {
  text-align: center;
  margin: 30px 0 40px;
}

.board-header h2 {
  font-size: 2rem;
  color: #333;
  margin-bottom: 10px;
}

.board-header p {
  color: #666;
  font-size: 1.1rem;
  margin: 0;
}

/* 发布留言区域 */
.post-message {
  background: #f9f9f9;
  border-radius: 10px;
  padding: 20px;
  margin-bottom: 40px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
}

/* 昵称输入框 */
.nickname-input {
  margin-bottom: 15px;
}

.nickname-input input {
  width: 100%;
  padding: 10px 15px;
  border: 1px solid #ddd;
  border-radius: 6px;
  font-size: 1rem;
  transition: border-color 0.3s;
  box-sizing: border-box;
}

.nickname-input input:focus {
  outline: none;
  border-color: #42b983;
}

.post-message textarea {
  width: 100%;
  min-height: 80px;
  padding: 12px 15px;
  border: 1px solid #ddd;
  border-radius: 6px;
  resize: none;
  font-size: 1rem;
  line-height: 1.6;
  transition: border-color 0.3s;
  box-sizing: border-box;
}

.post-message textarea:focus {
  outline: none;
  border-color: #42b983;
}

.post-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 15px;
}

.word-count {
  color: #888;
  font-size: 0.9rem;
}

.submit-btn {
  padding: 8px 20px;
  background: #42b983;
  color: white;
  border: none;
  border-radius: 6px;
  font-size: 1rem;
  cursor: pointer;
  transition: background 0.3s;
}

.submit-btn:disabled {
  background: #a0d9b7;
  cursor: not-allowed;
}

.submit-btn:not(:disabled):hover {
  background: #359e6d;
}

/* 未登录提示 */
.login-prompt {
  background: #fff8e6;
  border: 1px solid #ffe082;
  border-radius: 6px;
  padding: 15px;
  text-align: center;
  margin-bottom: 40px;
}

.login-prompt a {
  color: #42b983;
  text-decoration: underline;
  cursor: pointer;
}

/* 留言列表 */
.messages-list h3 {
  font-size: 1.5rem;
  color: #333;
  margin-bottom: 20px;
  padding-bottom: 10px;
  border-bottom: 1px solid #eee;
}

.count {
  color: #42b983;
  font-size: 1rem;
  font-weight: normal;
}

/* 留言项 */
.message-item {
  padding: 20px;
  margin-bottom: 16px;
  background: white;
  border: 1px solid #f0f0f0;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  transition: all 0.3s ease;
}

.message-item:hover {
  background: #fafafa;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  transform: translateY(-2px);
}

.user-info {
  display: flex;
  align-items: center;
  margin-bottom: 12px;
}

.avatar {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  object-fit: cover;
  margin-right: 16px;
  border: 2px solid #f0f0f0;
  transition: all 0.3s ease;
}

.message-item:hover .avatar {
  border-color: #42b983;
}

.user-detail {
  display: flex;
  flex-direction: column;
}

.username {
  font-weight: 600;
  color: #333;
  font-size: 1.1rem;
  transition: color 0.3s ease;
}

.message-item:hover .username {
  color: #42b983;
}

.time {
  font-size: 0.85rem;
  color: #999;
  margin-top: 4px;
}

.message-content {
  color: #555;
  line-height: 1.7;
  margin-bottom: 16px;
  font-size: 1.05rem;
  word-break: break-word;
  padding: 12px;
  background: #fafafa;
  border-radius: 8px;
  border-left: 3px solid #42b983;
}

.message-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding-top: 12px;
  border-top: 1px solid #f0f0f0;
}

.delete-btn {
  color: #ff4d4f;
  background: transparent;
  border: none;
  font-size: 0.9rem;
  cursor: pointer;
  padding: 6px 12px;
  border-radius: 6px;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  gap: 4px;
}

.delete-btn:hover {
  background: #fff1f0;
  transform: scale(1.05);
}

/* 点赞按钮 */
.like-btn {
  color: #999;
  background: transparent;
  border: none;
  font-size: 0.9rem;
  cursor: pointer;
  padding: 6px 12px;
  border-radius: 6px;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  gap: 6px;
}

.like-btn:hover {
  background: #f0f9f0;
  color: #42b983;
  transform: scale(1.05);
}

.like-btn.liked {
  color: #ff4d4f;
}

.like-btn.liked:hover {
  background: #fff1f0;
}

.like-icon {
  font-size: 1rem;
  transition: all 0.3s ease;
}

.like-btn.liked .like-icon {
  animation: heartBeat 0.6s ease;
}

@keyframes heartBeat {
  0% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.3);
  }
  100% {
    transform: scale(1);
  }
}

.like-count {
  font-weight: 500;
}

/* 加载状态 */
.loading {
  text-align: center;
  padding: 80px 0;
  background: white;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.spinner {
  width: 40px;
  height: 40px;
  margin: 0 auto 20px;
  border: 4px solid #f0f9f0;
  border-top: 4px solid #42b983;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
}

.loading p {
  color: #666;
  font-size: 1rem;
  margin: 0;
}

/* 空状态 */
.empty-state {
  text-align: center;
  padding: 100px 0;
  color: #999;
  background: white;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.empty-img {
  width: 150px;
  height: 150px;
  margin-bottom: 25px;
  opacity: 0.7;
  transition: opacity 0.3s ease;
}

.empty-state:hover .empty-img {
  opacity: 0.9;
}

.empty-state p {
  font-size: 1.1rem;
  margin: 0;
  color: #666;
}

/* 加载更多 */
.load-more {
  text-align: center;
  margin: 30px 0;
  padding: 20px;
}

.load-more button {
  padding: 10px 30px;
  background: white;
  border: 2px solid #42b983;
  color: #42b983;
  border-radius: 25px;
  font-size: 1rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.load-more button:hover:not(:disabled) {
  background: #42b983;
  color: white;
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(66, 185, 131, 0.3);
}

.load-more button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
  transform: none;
}

/* 骨架屏效果（可选） */
.skeleton-item {
  padding: 20px;
  margin-bottom: 16px;
  background: white;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.skeleton-header {
  display: flex;
  align-items: center;
  margin-bottom: 16px;
}

.skeleton-avatar {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
  background-size: 200% 100%;
  animation: loading 1.5s infinite;
  margin-right: 16px;
}

.skeleton-info {
  flex: 1;
}

.skeleton-line {
  height: 16px;
  background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
  background-size: 200% 100%;
  animation: loading 1.5s infinite;
  margin-bottom: 8px;
  border-radius: 4px;
}

.skeleton-line.short {
  width: 60%;
}

.skeleton-content {
  height: 80px;
  background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
  background-size: 200% 100%;
  animation: loading 1.5s infinite;
  border-radius: 8px;
}

@keyframes loading {
  0% {
    background-position: 200% 0;
  }
  100% {
    background-position: -200% 0;
  }
}

/* 响应式调整 */
@media (max-width: 768px) {
  .message-board {
    padding: 15px;
  }

  .board-header h2 {
    font-size: 1.6rem;
  }

  .post-message {
    padding: 15px;
  }

  .message-item {
    padding: 15px 0;
  }
}
</style>
