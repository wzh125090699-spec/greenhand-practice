require('dotenv').config()

const OpenAI = require('openai')
const { saveTasksToProjectManagement } = require('./projectClient.cjs')

const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY
const DEEPSEEK_BASE_URL = process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com'
const DEEPSEEK_MODEL = process.env.DEEPSEEK_MODEL || 'deepseek-v4-flash'

if (!DEEPSEEK_API_KEY) {
  console.error('缺少 DEEPSEEK_API_KEY，请在 .env 里配置。')
  process.exit(1)
}

const client = new OpenAI({
  apiKey: DEEPSEEK_API_KEY,
  baseURL: DEEPSEEK_BASE_URL
})

function getToday() {
  return new Date().toISOString().slice(0, 10)
}

async function extractTasksWithDeepSeek(inputText) {
  const today = getToday()

  const systemPrompt = `
你是一个项目管理任务提取助手。

你的任务是从用户输入的自然语言中提取项目任务，并返回严格 JSON。

你必须遵守：
1. 只返回 JSON，不要解释。
2. 不要使用 markdown 代码块。
3. 最外层必须是一个对象，格式为：
{
  "tasks": [
    {
      "title": "任务标题",
      "description": "任务描述",
      "status": "todo",
      "assignee": "负责人，没有则为 null",
      "deadline": "YYYY-MM-DD 或 null",
      "priority": "high | medium | low"
    }
  ]
}
4. status 只能是 "todo"、"doing"、"done"。
5. priority 只能是 "high"、"medium"、"low"。
6. deadline 只能是 "YYYY-MM-DD" 或 null。
7. 绝对不要把 deadline 写成 “周五”、“明天”、“下周一”、“月底” 这种自然语言。
8. 当前日期是：${today}。
9. 如果用户说“今天”“明天”“周五”“下周一”等相对日期，请根据当前日期 ${today} 尽量转换为 YYYY-MM-DD。
10. 如果无法确定具体日期，deadline 必须返回 null。
`

  const userPrompt = `
请从下面内容中提取任务：

${inputText}
`

  const completion = await client.chat.completions.create({
    model: DEEPSEEK_MODEL,
    messages: [
      {
        role: 'system',
        content: systemPrompt
      },
      {
        role: 'user',
        content: userPrompt
      }
    ],
    temperature: 0
  })

  const content = completion.choices?.[0]?.message?.content

  if (!content) {
    throw new Error(`DeepSeek 没有返回有效内容：${JSON.stringify(completion)}`)
  }

  return content
}

async function main() {
  const inputText = process.argv.slice(2).join(' ')

  if (!inputText) {
    console.error('请在命令后输入要提取任务的文本。')
    console.error('')
    console.error('示例：')
    console.error('node extract-and-post-deepseek-v4.cjs "LMW 周五前完成 React Dashboard，优先级高；下周一前完成 API 对接，优先级中等。"')
    process.exit(1)
  }

  console.log('使用模型:', DEEPSEEK_MODEL)
  console.log('DeepSeek Base URL:', DEEPSEEK_BASE_URL)
  console.log('正在调用 DeepSeek V4 Flash 提取任务...')

  const llmOutput = await extractTasksWithDeepSeek(inputText)

  console.log('\nDeepSeek 输出：')
  console.log(llmOutput)

  console.log('\n正在 POST 到 project_management...')
  const savedTasks = await saveTasksToProjectManagement(llmOutput)

  console.log('\n已保存任务：')
  console.log(JSON.stringify(savedTasks, null, 2))

  console.log('\n完成。可以用下面命令查看：')
  console.log('curl http://localhost:3000/tasks')
}

main().catch((error) => {
  console.error('\n执行失败：')
  console.error(error)

  if (String(error).includes('401')) {
    console.error('\n可能原因：DEEPSEEK_API_KEY 不正确。')
  }

  if (String(error).includes('404')) {
    console.error('\n可能原因：DEEPSEEK_BASE_URL 或 DEEPSEEK_MODEL 不正确。')
    console.error('你可以尝试把 .env 改成：')
    console.error('DEEPSEEK_BASE_URL=https://api.deepseek.com/v1')
  }

  process.exit(1)
})
