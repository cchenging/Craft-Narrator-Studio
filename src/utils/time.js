/**
 * 时间工具类 - 提供时间格式化和计算功能
 */

/**
 * 格式化秒数为 HH:MM:SS 格式
 * @param {number} seconds - 秒数
 * @returns {string} 格式化后的时间字符串
 */
export const formatTime = (seconds) => {
  if (isNaN(seconds) || seconds < 0) return '00:00'
  
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const secs = Math.floor(seconds % 60)
  
  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
  } else {
    return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
  }
}

/**
 * ✅ 新增：格式化为 SMPTE 时间码 (HH:MM:SS:FF)
 * @param {number} seconds - 秒数
 * @param {number} fps - 帧率 (默认 24)
 * @returns {string} 00:00:00:00
 */
export const formatTimecode = (seconds, fps = 24) => {
  if (isNaN(seconds) || seconds < 0) return '00:00:00:00'
  
  // 1. 处理帧率：将 23.976 等浮点帧率四舍五入为整数逻辑帧率 (24) 用于计算余数
  // 这样能保证帧数位不会超过 23
  const timebase = Math.round(fps) 
  
  // 2. 计算总帧数
  const totalFrames = Math.floor(seconds * fps)
  
  // 3. 计算当前秒内的帧数 (强制取整)
  const frames = Math.floor(totalFrames % timebase)
  
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const secs = Math.floor(seconds % 60)
  
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}:${String(frames).padStart(2, '0')}`
}

/**
 * 格式化毫秒数为可读时间
 * @param {number} milliseconds - 毫秒数
 * @returns {string} 格式化后的时间字符串
 */
export const formatMilliseconds = (milliseconds) => {
  return formatTime(milliseconds / 1000)
}

/**
 * 解析时间字符串为秒数
 * @param {string} timeString - 时间字符串 (HH:MM:SS:FF 或 HH:MM:SS 或 MM:SS)
 * @returns {number} 秒数
 */
export const parseTime = (timeString) => {
  if (!timeString) return 0
  const parts = timeString.split(':').map(Number)
  let seconds = 0
  if (parts.length === 4) { // HH:MM:SS:FF 
     // 粗略处理，暂不支持反算帧
     seconds = parts[0] * 3600 + parts[1] * 60 + parts[2]
  } else if (parts.length === 3) {
    seconds = parts[0] * 3600 + parts[1] * 60 + parts[2]
  } else if (parts.length === 2) {
    seconds = parts[0] * 60 + parts[1]
  } else if (parts.length === 1) {
    seconds = parts[0]
  }
  return isNaN(seconds) ? 0 : seconds
}

/**
 * 获取当前时间戳
 * @returns {number} 当前时间戳（毫秒）
 */
export const getTimestamp = () => {
  return Date.now()
}

/**
 * 计算两个时间戳之间的差异（秒）
 * @param {number} startTimestamp - 开始时间戳
 * @param {number} endTimestamp - 结束时间戳
 * @returns {number} 时间差（秒）
 */
export const getTimeDifference = (startTimestamp, endTimestamp) => {
  return Math.abs(endTimestamp - startTimestamp) / 1000
}