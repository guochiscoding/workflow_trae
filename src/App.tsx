import { useState } from 'react'
import './App.css'

interface TaskItem {
  id: number
  title: string
  done: boolean
}

const INITIAL_TASKS: TaskItem[] = [
  { id: 1, title: '初始化前端工程并推送到 GitHub', done: true },
  { id: 2, title: '在 Trae 中拉取仓库并创建特性分支', done: false },
  { id: 3, title: '提交代码变更并发起 Pull Request', done: false },
]

export default function App() {
  const [tasks, setTasks] = useState<TaskItem[]>(INITIAL_TASKS)
  const [input, setInput] = useState('')

  const toggleTask = (id: number) => {
    setTasks((prev) =>
      prev.map((task) => (task.id === id ? { ...task, done: !task.done } : task)),
    )
  }

  const addTask = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = input.trim()
    if (!trimmed) return
    setTasks((prev) => [...prev, { id: Date.now(), title: trimmed, done: false }])
    setInput('')
  }

  const completedCount = tasks.filter((t) => t.done).length

  return (
    <main className="app">
      <header className="header">
        <h1>Workflow Trae Demo</h1>
        <p className="subtitle">
          Git &amp; Trae 流转测试项目 · 已完成 {completedCount}/{tasks.length}
        </p>
      </header>

      <form className="task-form" onSubmit={addTask}>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="新增测试流转步骤..."
        />
        <button type="submit">添加</button>
      </form>

      <ul className="task-list">
        {tasks.map((task) => (
          <li key={task.id} className={task.done ? 'task-item done' : 'task-item'}>
            <label>
              <input
                type="checkbox"
                checked={task.done}
                onChange={() => toggleTask(task.id)}
              />
              <span>{task.title}</span>
            </label>
          </li>
        ))}
      </ul>
    </main>
  )
}
