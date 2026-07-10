// server.js
require('dotenv').config(); // 加载 .env 配置
const express = require('express');
const { Pool } = require('pg'); // 引入 PostgreSQL 连接池
const app = express();
const PORT = 3000;

// --- 数据库连接配置 ---
const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

// 中间件，用于解析 JSON 格式的请求体
app.use(express.json());

// 1. 创建任务: POST /tasks
app.post('/tasks', async (req, res) => {
  try {
    const {
      title,
      description,
      status,
      assignee_id,
      deadline,
      priority
    } = req.body;

    const query = `
      INSERT INTO tasks (
        title,
        description,
        status,
        assignee_id,
        deadline,
        priority
      )
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `;

    const values = [
      title,
      description,
      status,
      assignee_id || null,
      deadline || null,
      priority
    ];

    const result = await pool.query(query, values);

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('创建任务失败:', err);
    res.status(500).json({ error: '创建任务失败' });
  }
});

// 2. 查询任务列表: GET /tasks
app.get('/tasks', async (req, res) => {
  try {
    const query = `
      SELECT 
        t.id,
        t.title,
        t.description,
        t.status,
        t.priority,
        t.deadline,
        t.assignee_id,
        u.username AS assignee,
        u.email AS assignee_email,
        t.created_at,
        t.updated_at
      FROM tasks t
      LEFT JOIN users u ON t.assignee_id = u.id
      ORDER BY t.created_at DESC;
    `;

    const result = await pool.query(query);
    res.json(result.rows);
  } catch (err) {
    console.error('查询任务列表失败:', err);
    res.status(500).json({ error: '查询任务列表失败' });
  }
});

// 3. 查询单个任务: GET /tasks/:id
app.get('/tasks/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const query = `
      SELECT 
        t.id,
        t.title,
        t.description,
        t.status,
        t.assignee_id,
        u.username as assignee,
        t.deadline as deadline,
        t.priority
      FROM tasks t
      LEFT JOIN users u ON t.assignee_id = u.id
      WHERE t.id = $1;
    `;
    const result = await pool.query(query, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: '未找到该任务' });
    }
    
    res.json(result.rows[0]);
  } catch (err) {
    console.error('查询任务失败:', err);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

// 4. 更新任务状态: PATCH /tasks/:id
app.patch('/tasks/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, status, assignee_id, deadline, priority } = req.body;

    // 动态构建更新语句 (只更新提供的字段)
    const fields = [];
    const values = [];
    let paramIndex = 1;

    if (title) {
      fields.push(`title = $${paramIndex++}`);
      values.push(title);
    }
    if (description !== undefined) {
      fields.push(`description = $${paramIndex++}`);
      values.push(description);
    }
    if (status) {
      fields.push(`status = $${paramIndex++}`);
      values.push(status);
    }
    if (deadline) {
      fields.push(`deadline = $${paramIndex++}`);
      values.push(deadline);
    }
    if (priority) {
      fields.push(`priority = $${paramIndex++}`);
      values.push(priority);
    }
    
    // 如果有要更新的字段
    if (fields.length > 0) {
      values.push(id); // 最后一个是 WHERE 条件的 id
      
      const query = `
        UPDATE tasks
        SET
          title = $1,
          description = $2,
          status = $3,
          assignee_id = $4,
          deadline = $5,
          priority = $6,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = $7
        RETURNING *
      `; 
      
      const values = [
        title,
        description,
        status,
        assignee_id || null,
        deadline || null,
        priority,
        id
      ];

      const result = await pool.query(query, values);
      
      if (result.rows.length === 0) {
        return res.status(404).json({ error: '未找到该任务' });
      }
      
      res.json(result.rows[0]);
    } else {
      // 没有提供任何要更新的字段
      res.json({ message: '没有提供任何要更新的字段' });
    }
  } catch (err) {
    console.error('更新任务失败:', err);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

// 5. 删除任务: DELETE /tasks/:id
app.delete('/tasks/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const query = `
      DELETE FROM tasks 
      WHERE id = $1 
      RETURNING *;
    `;
    
    const result = await pool.query(query, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: '未找到该任务' });
    }
    
    res.json(result.rows[0]);
  } catch (err) {
    console.error('删除任务失败:', err);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

// --- 启动服务器 ---
app.listen(PORT, () => {
  console.log(`Task API 服务已启动：http://localhost:${PORT}`);
  console.log(`连接到数据库：${process.env.DB_NAME}`);
});

// --- 优雅关闭数据库连接 ---
process.on('SIGINT', async () => {
  await pool.end();
  console.log('数据库连接已关闭');
  process.exit(0);
});
