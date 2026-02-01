// 测试 SettingsDrawer.vue 中的连接测试功能
// 这个脚本模拟浏览器环境下的 API 连接测试

const testConnection = async (apiKey, baseUrl) => {
  console.log('开始测试 API 连接...');
  console.log('API Key:', apiKey ? '已设置' : '未设置');
  console.log('Base URL:', baseUrl || '使用默认值');
  
  if (!apiKey) {
    console.error('❌ 错误：请先输入 API Key');
    return { success: false, error: '请先输入 API Key' };
  }
  
  try {
    const startTime = performance.now();
    
    // 构造请求地址：BaseURL + /models (标准协议验证接口)
    let url = baseUrl || 'https://api.openai.com/v1';
    if (url.endsWith('/')) url = url.slice(0, -1);
    const testUrl = `${url}/models`;
    
    console.log('测试 URL:', testUrl);
    
    // 发起真实请求
    const response = await fetch(testUrl, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      }
    });

    const endTime = performance.now();
    const latency = Math.round(endTime - startTime);

    if (response.ok) {
      console.log('✅ 连接成功！API Key 有效');
      console.log('延迟:', latency + 'ms');
      return { success: true, latency, error: null };
    } else {
      let errorMessage = `HTTP Error: ${response.status}`;
      try {
        const errorData = await response.json();
        if (errorData.error && errorData.error.message) {
          errorMessage = errorData.error.message;
        }
      } catch (e) { /* ignore */ }
      
      console.error('❌ 连接失败:', errorMessage);
      return { success: false, latency: 0, error: errorMessage };
    }
  } catch (error) {
    console.error('❌ 连接失败:', error.message);
    
    let displayError = error.message;
    if (error.message.includes('Failed to fetch')) {
      displayError = '网络请求失败，请检查 Base URL 是否正确';
    }
    
    return { success: false, latency: 0, error: displayError };
  }
};

// 测试用例
const testCases = [
  { name: '空 API Key', apiKey: '', baseUrl: 'https://api.openai.com/v1' },
  { name: '无效 API Key', apiKey: 'sk-invalid-key', baseUrl: 'https://api.openai.com/v1' },
  { name: '无效 Base URL', apiKey: 'sk-test-key', baseUrl: 'https://invalid-url.com' }
];

// 运行测试
const runTests = async () => {
  console.log('=== SettingsDrawer.vue 连接测试功能验证 ===\n');
  
  for (const testCase of testCases) {
    console.log(`\n测试用例: ${testCase.name}`);
    console.log('='.repeat(50));
    
    const result = await testConnection(testCase.apiKey, testCase.baseUrl);
    
    if (result.success) {
      console.log('✅ 测试通过');
    } else {
      console.log('❌ 测试失败 - 预期行为');
    }
    
    console.log('='.repeat(50));
  }
  
  console.log('\n=== 测试完成 ===');
};

// 如果直接运行此脚本，则执行测试
if (typeof require !== 'undefined' && require.main === module) {
  runTests();
}

module.exports = { testConnection };