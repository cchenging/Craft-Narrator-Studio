/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    // 精确指定需要扫描的文件，减少不必要的扫描
    './src/**/*.vue',
    './src/**/*.js',
    './src/index.html'
  ],
  theme: {
    extend: {
      colors: {
        // Primary色系：使用Indigo作为主色
        primary: {
          50: '#EEF2FF',
          100: '#E0E7FF',
          200: '#C7D2FE',
          300: '#A5B4FC',
          400: '#818CF8',
          500: '#6366F1',
          600: '#4F46E5', // 主要使用的主色
          700: '#4338CA',
          800: '#3730A3',
          900: '#312E81',
          950: '#1E1B4B',
        },
      },
      // 自定义阴影
      boxShadow: {
        // Soft: 极淡的弥散阴影
        'soft': '0 4px 20px -2px rgba(0,0,0,0.05)',
        // Hover: 悬浮加深
        'hover': '0 10px 25px -5px rgba(0,0,0,0.1)',
        // 2xl: 巨大的柔和阴影
        '2xl': '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
      },
      // 自定义动画
      animation: {
        // 淡入动画
        'fade-in': 'fadeIn 0.3s ease-out',
        // 滑入动画
        'slide-up': 'slideUp 0.3s ease-out',
        // 滑入右侧动画
        'slide-in-right': 'slideInRight 0.3s ease-out',
      },
      // 动画关键帧
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        slideInRight: {
          '0%': { transform: 'translateX(100%)' },
          '100%': { transform: 'translateX(0)' },
        },
      },
      // 自定义变换
      transform: {
        'hover-lift': 'translateY(-2px)',
      },
    },
  },
  plugins: [],
  // 开发环境优化
  mode: 'jit',
}