// src/main.js
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import ElementPlus from 'element-plus'
import zhCn from 'element-plus/dist/locale/zh-cn.mjs'
import 'element-plus/dist/index.css'
// 导入 vue-lazyload（正式版无需加 @next）
import VueLazyload from 'vue-lazyload'
import App from './App.vue'
import router from './router'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'

const app = createApp(App)

// 1. 注册 ElementPlus，配置中文语言
app.use(ElementPlus, {
  locale: zhCn,
})

// 2. 注册 vue-lazyload（配置和之前完全一致）
app.use(VueLazyload, {
  preLoad: 1.3,
  loading: 'https://picsum.photos/300/400', // 加载中占位图
  error: 'https://picsum.photos/300/400', // 加载失败兜底图
  attempt: 1,
})

// 3. 注册图标和其他依赖
for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
  app.component(key, component)
}
app.use(createPinia())
app.use(router)

app.mount('#app')
