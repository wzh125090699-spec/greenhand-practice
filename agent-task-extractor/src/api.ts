export type Task = {
  id?: number
  title: string
  status: string
  assignee: string
  deadline: string
  priority: string
}

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL

export async function fetchTasks(): Promise<Task[]> {
  const response = await fetch(`${API_BASE_URL}/tasks`)

  if (!response.ok) {
    throw new Error('获取任务列表失败')
  }

  return response.json()
}
