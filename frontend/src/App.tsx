import { useEffect, useMemo, useState } from 'react'
import './App.css'

type Task = {
  id: number
  title: string
  description?: string
  status?: 'todo' | 'in_progress' | 'done' | string
  priority?: 'high' | 'medium' | 'low' | string
  due_date?: string
  deadline?: string
  assignee?: string
  assignee_id?: number | string | null
  created_at?: string
  updated_at?: string
}

const API_BASE = '/api'

function formatDate(value?: string | null) {
  if (!value) return '-'
  return String(value).slice(0, 10)
}

function getStatusText(status?: string) {
  const map: Record<string, string> = {
    todo: '待办',
    doing: '进行中',
    in_progress: '进行中',
    done: '已完成'
  }

  return map[status || 'todo'] || status || '待办'
}

function getPriorityText(priority?: string) {
  const map: Record<string, string> = {
    high: '高',
    medium: '中',
    low: '低'
  }

  return map[priority || 'medium'] || priority || '中'
}

function getPriorityClass(priority?: string) {
  if (priority === 'high') return 'priority-high'
  if (priority === 'low') return 'priority-low'
  return 'priority-medium'
}

function getStatusClass(status?: string) {
  if (status === 'done') return 'status-done'
  if (status === 'in_progress') return 'status-in_progress'
  return 'status-todo'
}

function App() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [creating, setCreating] = useState(false)

function normalizeStatus(status?: string) {
  if (!status) return 'todo'

  if (status === 'doing') return 'in_progress'

  return status
}

function getStatusText(status?: string) {
  const normalizedStatus = normalizeStatus(status)

  const map: Record<string, string> = {
    todo: '待办',
    in_progress: '进行中',
    done: '已完成',
  }

  return map[normalizedStatus] || status || '待办'
}

  const [form, setForm] = useState({
    title: '',
    description: '',
    status: 'todo',
    deadline: '',
    priority: 'medium'
  })

  async function fetchTasks() {
    try {
      setLoading(true)
      setError('')

      const response = await fetch(`${API_BASE}/tasks`, {
        method: 'GET',
        headers: {
          Accept: 'application/json'
        }
      })

      if (!response.ok) {
        const text = await response.text()
        throw new Error(`获取任务失败：${response.status} ${text}`)
      }

      const data = await response.json()
      setTasks(Array.isArray(data) ? data : [])
    } catch (err: any) {
      console.error(err)
      setError(err.message || '获取任务失败')
    } finally {
      setLoading(false)
    }
  }

  async function createTask(event: React.FormEvent) {
    event.preventDefault()

    if (!form.title.trim()) {
      alert('请输入任务标题')
      return
    }

    try {
      setCreating(true)
      setError('')

      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        status: form.status,
        deadline: form.deadline || null,
        priority: form.priority
      }

      const response = await fetch(`${API_BASE}/tasks`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json'
        },
        body: JSON.stringify(payload)
      })

      if (!response.ok) {
        const text = await response.text()
        throw new Error(`创建任务失败：${response.status} ${text}`)
      }

      setForm({
        title: '',
        description: '',
        status: 'todo',
        deadline: '',
        priority: 'medium'
      })

      await fetchTasks()
    } catch (err: any) {
      console.error(err)
      setError(err.message || '创建任务失败')
    } finally {
      setCreating(false)
    }
  }

  useEffect(() => {
    fetchTasks()
  }, [])

  const stats = useMemo(() => {
    return {
      total: tasks.length,
      todo: tasks.filter((task) => task.status === 'todo').length,
      in_progress: tasks.filter((task) => task.status === 'in_progress').length,
      done: tasks.filter((task) => task.status === 'done').length,
      high: tasks.filter((task) => task.priority === 'high').length
    }
  }, [tasks])

  return (
    <main className="page">
      <section className="hero">
        <div>
          <p className="eyebrow">Project Management</p>
          <h1>任务管理 Dashboard</h1>
          <p className="subtitle">
            本页面通过前端 <code>fetch</code> 调用后端 API：
            <code>GET /tasks</code> 和 <code>POST /tasks</code>
          </p>
        </div>

        <button className="refresh-button" onClick={fetchTasks} disabled={loading}>
          {loading ? '刷新中...' : '刷新任务'}
        </button>
      </section>

      <section className="stats-grid">
        <div className="stat-card">
          <span>全部任务</span>
          <strong>{stats.total}</strong>
        </div>

        <div className="stat-card">
          <span>待办</span>
          <strong>{stats.todo}</strong>
        </div>

        <div className="stat-card">
          <span>进行中</span>
          <strong>{stats.in_progress}</strong>
        </div>

        <div className="stat-card">
          <span>已完成</span>
          <strong>{stats.done}</strong>
        </div>

        <div className="stat-card danger">
          <span>高优先级</span>
          <strong>{stats.high}</strong>
        </div>
      </section>

      <section className="content-grid">
        <section className="panel">
          <div className="panel-header">
            <div>
              <h2>任务列表</h2>
              <p>
                数据来源：<code>http://backend:3000/tasks</code>
              </p>
            </div>
          </div>

          {error && <div className="error-box">{error}</div>}

          {loading ? (
            <div className="empty">正在加载任务...</div>
          ) : tasks.length === 0 ? (
            <div className="empty">暂无任务，请先通过 DeepSeek 脚本或右侧表单创建任务。</div>
          ) : (
            <div className="task-list">
              {tasks.map((task) => (
                <article className="task-card" key={task.id}>
                  <div className="task-card-header">
                    <div>
                      <div className="task-id">#{task.id}</div>
                      <h3>{task.title}</h3>
                    </div>

                    <span className={`badge ${getPriorityClass(task.priority)}`}>
                      优先级：{getPriorityText(task.priority)}
                    </span>
                  </div>

                  <p className="description">
                    {task.description || '暂无描述'}
                  </p>

                  <div className="meta-row">
                    <span className={`status ${getStatusClass(task.status)}`}>
                      {getStatusText(task.status)}
                    </span>

                    <span>
                      截止日期：{formatDate(task.due_date || task.deadline)}
                    </span>

                    <span>
                      负责人：{task.assignee || task.assignee_id || '-'}
                    </span>
                  </div>

                  <div className="time-row">
                    <span>创建时间：{formatDate(task.created_at)}</span>
                    <span>更新时间：{formatDate(task.updated_at)}</span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="panel">
          <h2>新建任务</h2>
          <p className="form-tip">
            这个表单会调用 <code>POST /tasks</code>，用于证明前端可以调用后端 API。
          </p>

          <form className="task-form" onSubmit={createTask}>
            <label>
              任务标题
              <input
                value={form.title}
                onChange={(event) => setForm({ ...form, title: event.target.value })}
                placeholder="例如：完成登录页开发"
              />
            </label>

            <label>
              任务描述
              <textarea
                value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
                placeholder="请输入任务说明"
                rows={4}
              />
            </label>

            <label>
              状态
              <select
                value={form.status}
                onChange={(event) => setForm({ ...form, status: event.target.value })}
              >
                <option value="todo">待办</option>
                <option value="in_progress">进行中</option>
                <option value="done">已完成</option>
              </select>
            </label>

            <label>
              截止日期
              <input
                type="date"
                value={form.deadline}
                onChange={(event) => setForm({ ...form, deadline: event.target.value })}
              />
            </label>

            <label>
              优先级
              <select
                value={form.priority}
                onChange={(event) => setForm({ ...form, priority: event.target.value })}
              >
                <option value="high">高</option>
                <option value="medium">中</option>
                <option value="low">低</option>
              </select>
            </label>

            <button className="submit-button" type="submit" disabled={creating}>
              {creating ? '创建中...' : '创建任务'}
            </button>
          </form>
        </section>
      </section>
    </main>
  )
}

export default App
