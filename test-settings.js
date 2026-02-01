// 测试配置设置的正确保存和加载功能
// 这个脚本模拟 useSettings.js 中的配置管理功能

const fs = require('fs').promises;
const path = require('path');

// 模拟加密解密函数
const encrypt = (text) => {
  return Buffer.from(text).toString('base64');
};

const decrypt = (encrypted) => {
  return Buffer.from(encrypted, 'base64').toString('utf8');
};

// 模拟配置管理类
class SettingsManager {
  constructor() {
    this.settings = {
      provider: 'openai',
      apiKey: '',
      baseUrl: 'https://api.openai.com/v1',
      model: 'gpt-4o',
      maxTokens: 2000,
      temperature: 0.7,
      defaultPath: '',
      enableSound: true,
      soundEffect: 'jarvis'
    };
    this.configDir = path.join(__dirname, 'config');
    this.configFile = path.join(this.configDir, 'settings.json');
  }

  // 创建配置目录
  async createConfigDir() {
    try {
      await fs.mkdir(this.configDir, { recursive: true });
      console.log('✅ 配置目录创建成功');
      return true;
    } catch (error) {
      console.error('❌ 创建配置目录失败:', error.message);
      return false;
    }
  }

  // 保存配置
  async saveSettings() {
    try {
      await this.createConfigDir();
      
      const settingsToSave = {
        provider: this.settings.provider,
        apiKey: this.settings.apiKey ? encrypt(this.settings.apiKey) : '',
        baseUrl: this.settings.baseUrl,
        model: this.settings.model,
        maxTokens: this.settings.maxTokens,
        temperature: this.settings.temperature,
        defaultPath: this.settings.defaultPath,
        enableSound: this.settings.enableSound,
        soundEffect: this.settings.soundEffect
      };
      
      await fs.writeFile(this.configFile, JSON.stringify(settingsToSave, null, 2));
      console.log('✅ 配置保存成功');
      return true;
    } catch (error) {
      console.error('❌ 保存配置失败:', error.message);
      return false;
    }
  }

  // 加载配置
  async loadSettings() {
    try {
      const content = await fs.readFile(this.configFile, 'utf8');
      const loadedConfig = JSON.parse(content);
      
      // 解密 API Key
      if (loadedConfig.apiKey) {
        loadedConfig.apiKey = decrypt(loadedConfig.apiKey);
      }
      
      // 合并配置
      Object.assign(this.settings, loadedConfig);
      
      console.log('✅ 配置加载成功');
      return true;
    } catch (error) {
      if (error.code === 'ENOENT') {
        console.log('⚠️ 配置文件不存在，将创建默认配置');
        await this.saveSettings();
        return true;
      }
      console.error('❌ 加载配置失败:', error.message);
      return false;
    }
  }

  // 更新设置
  updateSettings(newSettings) {
    Object.assign(this.settings, newSettings);
    console.log('✅ 设置已更新');
  }

  // 显示当前设置
  showSettings() {
    console.log('\n=== 当前配置 ===');
    console.log('服务商:', this.settings.provider);
    console.log('API Key:', this.settings.apiKey ? '***' + this.settings.apiKey.slice(-4) : '未设置');
    console.log('Base URL:', this.settings.baseUrl);
    console.log('模型:', this.settings.model);
    console.log('最大 Token:', this.settings.maxTokens);
    console.log('随机性:', this.settings.temperature);
    console.log('默认路径:', this.settings.defaultPath || '未设置');
    console.log('启用音效:', this.settings.enableSound);
    console.log('音效类型:', this.settings.soundEffect);
    console.log('================\n');
  }
}

// 测试函数
const runSettingsTest = async () => {
  console.log('=== 配置设置保存和加载功能测试 ===\n');
  
  const settingsManager = new SettingsManager();
  
  // 测试1: 创建配置目录
  console.log('1. 测试配置目录创建...');
  await settingsManager.createConfigDir();
  
  // 测试2: 保存默认配置
  console.log('\n2. 测试保存默认配置...');
  await settingsManager.saveSettings();
  
  // 测试3: 更新配置并保存
  console.log('\n3. 测试更新配置...');
  settingsManager.updateSettings({
    provider: 'deepseek',
    apiKey: 'sk-test-api-key-12345',
    baseUrl: 'https://api.deepseek.com/v1',
    model: 'deepseek-chat',
    maxTokens: 4000,
    temperature: 0.8,
    defaultPath: '/custom/projects/path'
  });
  await settingsManager.saveSettings();
  
  // 显示更新后的配置
  settingsManager.showSettings();
  
  // 测试4: 重新加载配置
  console.log('4. 测试重新加载配置...');
  const settingsManager2 = new SettingsManager();
  await settingsManager2.loadSettings();
  
  // 显示加载的配置
  settingsManager2.showSettings();
  
  // 验证配置是否正确加载
  console.log('5. 验证配置一致性...');
  const original = settingsManager.settings;
  const loaded = settingsManager2.settings;
  
  const isConsistent = 
    original.provider === loaded.provider &&
    original.apiKey === loaded.apiKey &&
    original.baseUrl === loaded.baseUrl &&
    original.model === loaded.model &&
    original.maxTokens === loaded.maxTokens &&
    original.temperature === loaded.temperature &&
    original.defaultPath === loaded.defaultPath;
  
  if (isConsistent) {
    console.log('✅ 配置一致性验证通过');
  } else {
    console.log('❌ 配置一致性验证失败');
  }
  
  // 测试5: 验证加密功能
  console.log('\n6. 测试 API Key 加密功能...');
  const configContent = await fs.readFile(settingsManager.configFile, 'utf8');
  const savedConfig = JSON.parse(configContent);
  
  if (savedConfig.apiKey && savedConfig.apiKey !== 'sk-test-api-key-12345') {
    console.log('✅ API Key 已正确加密存储');
    const decrypted = decrypt(savedConfig.apiKey);
    console.log('✅ 解密验证:', decrypted === 'sk-test-api-key-12345' ? '通过' : '失败');
  } else {
    console.log('❌ API Key 加密功能异常');
  }
  
  console.log('\n=== 测试完成 ===');
};

// 运行测试
runSettingsTest().catch(console.error);