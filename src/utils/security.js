/**
 * 安全工具类 - 提供前端脱敏和安全相关功能
 */

/**
 * 脱敏API密钥
 * @param {string} apiKey - API密钥
 * @returns {string} 脱敏后的API密钥
 */
export const maskApiKey = (apiKey) => {
  if (!apiKey || typeof apiKey !== 'string') {
    return ''
  }
  
  const length = apiKey.length
  if (length <= 8) {
    return '*'.repeat(length)
  }
  
  const start = apiKey.substring(0, 4)
  const end = apiKey.substring(length - 4)
  const middle = '*'.repeat(length - 8)
  
  return `${start}${middle}${end}`
}

/**
 * 脱敏邮箱地址
 * @param {string} email - 邮箱地址
 * @returns {string} 脱敏后的邮箱地址
 */
export const maskEmail = (email) => {
  if (!email || typeof email !== 'string') {
    return ''
  }
  
  const [username, domain] = email.split('@')
  if (!username || !domain) {
    return email
  }
  
  const maskedUsername = username.length <= 2 
    ? username.charAt(0) + '*'.repeat(username.length - 1)
    : username.charAt(0) + '*'.repeat(username.length - 2) + username.charAt(username.length - 1)
  
  return `${maskedUsername}@${domain}`
}

/**
 * 验证API密钥格式
 * @param {string} apiKey - API密钥
 * @returns {boolean} 是否为有效格式
 */
export const validateApiKey = (apiKey) => {
  if (!apiKey || typeof apiKey !== 'string') {
    return false
  }
  
  // 简单验证：长度至少为10位，且包含字母和数字
  return apiKey.length >= 10 && /[a-zA-Z]/.test(apiKey) && /[0-9]/.test(apiKey)
}

/**
 * 生成随机字符串
 * @param {number} length - 字符串长度
 * @returns {string} 随机字符串
 */
export const generateRandomString = (length = 16) => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  let result = ''
  
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  
  return result
}

/**
 * 安全地复制到剪贴板
 * @param {string} text - 要复制的文本
 * @returns {Promise<boolean>} 是否复制成功
 */
export const copyToClipboard = async (text) => {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch (error) {
    console.error('复制到剪贴板失败:', error)
    return false
  }
}

/**
 * 简单的XOR加密函数（用于本地存储API密钥）
 * @param {string} text - 要加密的文本
 * @returns {string} 加密后的文本
 */
export const encrypt = (text) => {
  if (!text) return ''
  
  // 使用简单的XOR加密算法
  const key = 'craft-narrator-studio-secret-key' // 密钥可以根据需要更改
  let result = ''
  
  for (let i = 0; i < text.length; i++) {
    const charCode = text.charCodeAt(i) ^ key.charCodeAt(i % key.length)
    result += String.fromCharCode(charCode)
  }
  
  // 将结果转换为Base64以便存储
  return btoa(unescape(encodeURIComponent(result)))
}

/**
 * 简单的XOR解密函数（用于解密本地存储的API密钥）
 * @param {string} encryptedText - 要解密的文本
 * @returns {string} 解密后的文本
 */
export const decrypt = (encryptedText) => {
  if (!encryptedText) return ''
  
  // 使用简单的XOR解密算法
  const key = 'craft-narrator-studio-secret-key' // 与加密密钥相同
  
  // 先从Base64解码
  const decodedText = decodeURIComponent(escape(atob(encryptedText)))
  let result = ''
  
  for (let i = 0; i < decodedText.length; i++) {
    const charCode = decodedText.charCodeAt(i) ^ key.charCodeAt(i % key.length)
    result += String.fromCharCode(charCode)
  }
  
  return result
}