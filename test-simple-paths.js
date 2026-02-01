// 简单路径测试脚本
const path = require('path')
const fs = require('fs')

console.log('=== 路径测试 ===')
console.log('process.cwd():', process.cwd())
console.log('__dirname:', __dirname)

// 测试配置路径计算
const appRoot = process.cwd()
console.log('\n=== 配置路径测试 ===')
console.log('应用根目录:', appRoot)

const configDir = path.join(appRoot, 'config')
const configFile = path.join(configDir, 'settings.json')

console.log('配置目录:', configDir)
console.log('配置文件:', configFile)

// 检查文件是否存在
const configExists = fs.existsSync(configFile)
console.log('配置文件存在:', configExists)

if (configExists) {
  console.log('配置文件内容:')
  const content = fs.readFileSync(configFile, 'utf8')
  console.log(JSON.parse(content))
}

// 测试 Projects 目录
const projectsDir = path.join(appRoot, 'Projects')
console.log('\n=== Projects目录测试 ===')
console.log('Projects目录:', projectsDir)

const projectsExist = fs.existsSync(projectsDir)
console.log('Projects目录存在:', projectsExist)

if (projectsExist) {
  const projects = fs.readdirSync(projectsDir, { withFileTypes: true })
  console.log('Projects目录内容:')
  projects.forEach(item => {
    console.log(`- ${item.name} (${item.isDirectory() ? '目录' : '文件'})`)
    
    if (item.isDirectory()) {
      const projectJsonPath = path.join(projectsDir, item.name, 'project.json')
      const projectJsonExists = fs.existsSync(projectJsonPath)
      console.log(`  project.json存在: ${projectJsonExists}`)
      
      if (projectJsonExists) {
        const content = fs.readFileSync(projectJsonPath, 'utf8')
        const projectData = JSON.parse(content)
        console.log(`  项目名称: ${projectData.name}`)
        console.log(`  项目ID: ${projectData.id}`)
      }
    }
  })
}

console.log('\n=== 测试完成 ===')