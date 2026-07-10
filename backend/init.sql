CREATE TABLE IF NOT EXISTS tasks (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  status VARCHAR(50) DEFAULT 'todo',
  priority VARCHAR(50) DEFAULT 'medium',
  deadline DATE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO tasks (title, description, status, priority, deadline)
VALUES
  ('示例任务：完成 Docker Compose 联调', '确保 PostgreSQL、后端、前端可以一起启动', 'todo', 'high', '2026-07-19'),
  ('示例任务：检查前端 Dashboard', '确认前端可以从后端读取任务数据', 'in_progress', 'medium', '2026-07-18')
ON CONFLICT DO NOTHING;
