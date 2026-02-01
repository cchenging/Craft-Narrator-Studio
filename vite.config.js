import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import path from 'path'

export default defineConfig({
  plugins: [vue()],
  root: 'src',
  build: {
    outDir: '../dist',
    emptyOutDir: true
  },
  server: {
    port: 3000,
    host: '127.0.0.1', // 明确监听IPv4地址
    // 启用文件系统缓存
    fs: {
      // 减少不必要的文件监听
      strict: false,
      // 不监听的文件类型
      ignore: ['node_modules/**', '.git/**', '*.log']
    },
    // 提高文件更新速度
    hmr: {
      overlay: true
    }
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src')
    },
    // 优化依赖解析
    extensions: ['.mjs', '.js', '.ts', '.jsx', '.tsx', '.json', '.vue']
  },
  // 优化依赖预构建
  optimizeDeps: {
    // 预构建的依赖列表
    include: ['vue', 'vue-router', 'axios'],
    // 不预构建的依赖
    exclude: ['electron'],
    // 缓存目录
    cacheDir: '../node_modules/.vite'
  },
  // 开发环境优化
  css: {
    // 启用CSS模块化
    modules: {
      localsConvention: 'camelCaseOnly'
    },
    // 提高CSS编译速度
    devSourcemap: false
  }
})