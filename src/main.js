import { createApp } from 'vue'
import './composables/useNative.js' // 确保Electron环境判断准确
import App from './App.vue'
import './style.css'

// 创建Vue应用
const app = createApp(App)

// 挂载应用
app.mount('#app')