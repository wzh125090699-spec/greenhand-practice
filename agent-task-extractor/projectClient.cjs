require('dotenv').config()

const PROJECT_API_URL = process.env.PROJECT_API_URL || 'http://localhost:3000'

function cleanJsonText(text) {
  let cleaned = String(text).trim()

  cleaned = cleaned
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```$/i, '')
    .trim()

  const firstArray = cleaned.indexOf('[')
  const firstObject = cleaned.indexOf('{')

  let start = -1

  if (firstArray === -1) {
    start = firstObject
  } else if (firstObject === -1) {
    start = firstArray
  } else {
    start = Math.min(firstArray, firstObject)
  }

  const lastArray = cleaned.lastIndexOf(']')
  const lastObject = cleaned.lastIndexOf('}')
  const end = Math.max(lastArray, lastObject)

  if (start !== -1 && end !== -1 && end > start) {
    cleaned = cleaned.slice(start, end + 1)
  }

  return cleaned
}

function parseTasks(input) {
  let data = input

  if (typeof input === 'string') {
    const cleaned = cleanJsonText(input)
    data = JSON.parse(cleaned)
  }

  if (Array.isArray(data)) {
    return data
  }

  if (Array.isArray(data.tasks)) {
    return data.tasks
  }

  return [data]
}

function normalizeDeadline(value) {
  if (!value) return null

  const text = String(value).trim()

  // 只允许 PostgreSQL date 可接受的 YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    return text
  }

  // 避免把 “周五”、“明天”、“下周一” 传给数据库导致报错
  return null
}

function normalizePriority(value) {
  const text = String(value || '').toLowerCase().trim()

  if (['high', 'medium', 'low'].includes(text)) {
    return text
  }

  if (['高', '紧急', '重要', 'high priority'].includes(text)) {
    return 'high'
  }

  if (['低', '不急', 'low priority'].includes(text)) {
    return 'low'
  }

  return 'medium'
}

function normalizeStatus(value) {
  const text = String(value || '').toLowerCase().trim()

  if (['todo', 'doing', 'done'].includes(text)) {
    return text
  }

  if (['未开始', '待办', '待处理'].includes(text)) {
    return 'todo'
  }

  if (['进行中', '处理中'].includes(text)) {
    return 'doing'
  }

  if (['已完成', '完成', 'done'].includes(text)) {
    return 'done'
  }

  return 'todo'
}

function normalizeTask(task) {
  return {
    title: task.title || task.task || task.name || task.summary,
    description: task.description || task.detail || '',
    status: normalizeStatus(task.status),
    assignee: task.assignee || task.owner || task.person || null,
    deadline: normalizeDeadline(task.deadline || task.due_date || task.dueDate),
    priority: normalizePriority(task.priority)
  }
}

async function saveTaskToProjectManagement(task) {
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
    throw new Error(`保存任务失败: ${response.status} ${text}`)
  }

  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

async function saveTasksToProjectManagement(llmOutput) {
  const tasks = parseTasks(llmOutput)

  const savedTasks = []

  for (const task of tasks) {
    const savedTask = await saveTaskToProjectManagement(task)
    savedTasks.push(savedTask)
  }

  return savedTasks
}

module.exports = {
  saveTasksToProjectManagement,
  parseTasks
}
