const fs = require('fs/promises')
require('dotenv').config()

const PROJECT_API_URL = process.env.PROJECT_API_URL || 'http://localhost:3000'

function cleanJsonText(text) {
  return text
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```$/i, '')
    .trim()
}

function normalizeDeadline(value) {
  if (!value) return null

  // 如果已经是 Date 对象
  if (value instanceof Date) {
    return value.toISOString().slice(0, 10)
  }

  const text = String(value).trim()

  // 只允许 YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    return text
  }

  // 其他类似 “周五”、“明天”、“下周一” 全部先存 null
  return null
}

function normalizeTask(task) {
  return {
    title: task.title || task.task || task.name,
    description: task.description || '',
    status: task.status || 'todo',
    assignee: task.assignee || null,
    deadline: normalizeDeadline(task.deadline || task.due_date),
    priority: task.priority || 'medium'
  }
}

async function postTask(task) {
  const normalizedTask = normalizeTask(task)

  if (!normalizedTask.title) {
    throw new Error(`任务缺少 title 字段: ${JSON.stringify(task)}`)
  }

  const response = await fetch(`${PROJECT_API_URL}/tasks`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(normalizedTask)
  })

  const text = await response.text()

  if (!response.ok) {
    throw new Error(`POST /tasks 失败: ${response.status} ${text}`)
  }

  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

async function main() {
  const filePath = process.argv[2] || 'tasks.json'

  const raw = await fs.readFile(filePath, 'utf8')
  const cleaned = cleanJsonText(raw)

  const data = JSON.parse(cleaned)

  let tasks

  if (Array.isArray(data)) {
    tasks = data
  } else if (Array.isArray(data.tasks)) {
    tasks = data.tasks
  } else {
    tasks = [data]
  }

  console.log(`准备发送 ${tasks.length} 个任务到 ${PROJECT_API_URL}/tasks`)

  for (const task of tasks) {
    const savedTask = await postTask(task)
    console.log('已保存任务:', savedTask)
  }

  console.log('全部任务已发送完成')
}

main().catch((error) => {
  console.error('发送任务失败:', error)
  process.exit(1)
})
