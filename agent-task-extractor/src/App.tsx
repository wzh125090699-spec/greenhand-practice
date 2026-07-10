import { useEffect, useState } from 'react'
import { fetchTasks, type Task } from './api'
import './App.css'

function App() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadTasks() {
      try {
        const data = await fetchTasks()
        setTasks(data)
      } catch (err) {
        console.error(err)
        setError('任务加载失败，请检查后端 API 是否正常运行')
      } finally {
        setLoading(false)
      }
    }

    loadTasks()
  }, [])

  if (loading) {
    return <div>正在加载任务...</div>
  }

  if (error) {
    return <div style={{ color: 'red' }}>{error}</div>
  }

  return (
    <div>
      <h1>任务 Dashboard</h1>

      {tasks.length === 0 ? (
        <p>暂无任务</p>
      ) : (
        <table border={1} cellPadding={8}>
          <thead>
            <tr>
              <th>任务标题</th>
              <th>状态</th>
              <th>负责人</th>
              <th>截止日期</th>
              <th>优先级</th>
            </tr>
          </thead>

          <tbody>
            {tasks.map((task, index) => (
              <tr key={task.id ?? index}>
                <td>{task.title}</td>
                <td>{task.status || '-'}</td>
                <td>{task.assignee || '-'}</td>
                <td>{task.deadline || '-'}</td>
                <td>{task.priority || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}

export default App
