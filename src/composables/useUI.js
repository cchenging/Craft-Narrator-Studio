import { ref, reactive } from 'vue'

// Toast 配置选项
export const ToastTypes = {
  SUCCESS: 'success',
  ERROR: 'error',
  WARNING: 'warning',
  INFO: 'info'
}

// Toast 状态
const toasts = reactive([])
let toastIdCounter = 0

// Toast 配置默认值
const DEFAULT_TOAST_CONFIG = {
  duration: 3000,
  position: 'top-right',
  showClose: true,
  type: ToastTypes.INFO
}

// 创建 Toast
const createToast = (message, options = {}) => {
  const id = ++toastIdCounter
  const config = { ...DEFAULT_TOAST_CONFIG, ...options }
  
  const toast = {
    id,
    message,
    ...config
  }
  
  toasts.push(toast)
  
  // 自动关闭
  if (config.duration > 0) {
    setTimeout(() => {
      removeToast(id)
    }, config.duration)
  }
  
  return id
}

// 移除 Toast
const removeToast = (id) => {
  const index = toasts.findIndex(toast => toast.id === id)
  if (index !== -1) {
    toasts.splice(index, 1)
  }
}

// 清除所有 Toast
const clearToasts = () => {
  toasts.length = 0
}

// 快捷方法
const toast = {
  success: (message, options = {}) => createToast(message, { ...options, type: ToastTypes.SUCCESS }),
  error: (message, options = {}) => createToast(message, { ...options, type: ToastTypes.ERROR }),
  warning: (message, options = {}) => createToast(message, { ...options, type: ToastTypes.WARNING }),
  info: (message, options = {}) => createToast(message, { ...options, type: ToastTypes.INFO })
}

// Alert 配置选项
export const AlertTypes = {
  CONFIRM: 'confirm',
  ALERT: 'alert',
  PROMPT: 'prompt'
}

// Alert 状态
const alertState = ref(null)
let resolveAlert = null

// 显示 Alert
const showAlert = (config) => {
  return new Promise((resolve) => {
    resolveAlert = resolve
    alertState.value = {
      id: ++toastIdCounter,
      type: AlertTypes.ALERT,
      title: '提示',
      message: '',
      confirmText: '确定',
      cancelText: '取消',
      showCancel: true,
      inputValue: '',
      inputPlaceholder: '',
      inputType: 'text',
      ...config
    }
  })
}

// 显示 Confirm
const showConfirm = (message, title = '确认', options = {}) => {
  return showAlert({
    type: AlertTypes.CONFIRM,
    title,
    message,
    ...options
  })
}

// 显示 Prompt
const showPrompt = (message, title = '输入', options = {}) => {
  return showAlert({
    type: AlertTypes.PROMPT,
    title,
    message,
    showCancel: true,
    ...options
  })
}

// 处理 Alert 确认
const handleAlertConfirm = () => {
  if (alertState.value && resolveAlert) {
    const result = alertState.value.type === AlertTypes.PROMPT 
      ? alertState.value.inputValue 
      : true
    resolveAlert(result)
    resolveAlert = null
    alertState.value = null
  }
}

// 处理 Alert 取消
const handleAlertCancel = () => {
  if (resolveAlert) {
    resolveAlert(alertState.value.type === AlertTypes.CONFIRM ? false : null)
    resolveAlert = null
    alertState.value = null
  }
}

// 更新 Alert 输入值
const updateAlertInput = (value) => {
  if (alertState.value) {
    alertState.value.inputValue = value
  }
}

export default function useUI() {
  return {
    // Toast 功能
    toasts,
    toast,
    createToast,
    removeToast,
    clearToasts,
    
    // Alert 功能
    alertState,
    showAlert,
    showConfirm,
    showPrompt,
    handleAlertConfirm,
    handleAlertCancel,
    updateAlertInput
  }
}

// 命名导出供其他模块直接使用
export {
  toasts,
  toast,
  createToast,
  removeToast,
  clearToasts,
  alertState,
  showAlert,
  showConfirm,
  showPrompt,
  handleAlertConfirm,
  handleAlertCancel,
  updateAlertInput
}