import { useEffect, useMemo, useState } from 'react'
import type { FormEvent, KeyboardEvent } from 'react'
import './App.css'

type Priority = 'high' | 'medium' | 'low'
type StatusFilter = 'all' | 'active' | 'completed'

interface TaskItem {
  id: number
  title: string
  done: boolean
  priority: Priority
}

const STORAGE_KEY = 'workflow_trae_tasks'

const INITIAL_TASKS: TaskItem[] = [
  { id: 1, title: '初始化前端工程并推送到 GitHub', done: true, priority: 'high' },
  { id: 2, title: '在 Trae 中拉取仓库并创建特性分支', done: false, priority: 'medium' },
  { id: 3, title: '提交代码变更并发起 Pull Request', done: false, priority: 'low' },
]

const PRIORITY_LABELS: Record<Priority, string> = {
  high: '高',
  medium: '中',
  low: '低',
}

const isPriority = (value: unknown): value is Priority =>
  value === 'high' || value === 'medium' || value === 'low'

/** 从 localStorage 恢复任务，无缓存或解析异常时回退到默认示例数据 */
const loadTasks = (): TaskItem[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return INITIAL_TASKS
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return INITIAL_TASKS
    const tasks = parsed
      .filter(
        (item): item is Partial<TaskItem> & { id: number; title: string } =>
          typeof item === 'object' &&
          item !== null &&
          typeof (item as TaskItem).id === 'number' &&
          typeof (item as TaskItem).title === 'string',
      )
      .map((item) => ({
        id: item.id,
        title: item.title,
        done: item.done === true,
        priority: isPriority(item.priority) ? item.priority : 'medium',
      }))
    return tasks
  } catch {
    return INITIAL_TASKS
  }
}

export default function App() {
  const [tasks, setTasks] = useState<TaskItem[]>(loadTasks)
  const [input, setInput] = useState('')
  const [inputPriority, setInputPriority] = useState<Priority>('medium')
  const [filter, setFilter] = useState<StatusFilter>('all')
  const [keyword, setKeyword] = useState('')
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editingTitle, setEditingTitle] = useState('')

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks))
    } catch {
      // 存储不可用时忽略，保持内存态可用
    }
  }, [tasks])

  const toggleTask = (id: number) => {
    setTasks((prev) =>
      prev.map((task) => (task.id === id ? { ...task, done: !task.done } : task)),
    )
  }

  const addTask = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = input.trim()
    if (!trimmed) return
    setTasks((prev) => [
      ...prev,
      { id: Date.now(), title: trimmed, done: false, priority: inputPriority },
    ])
    setInput('')
    setInputPriority('medium')
  }

  const deleteTask = (id: number) => {
    setTasks((prev) => prev.filter((task) => task.id !== id))
    if (editingId === id) setEditingId(null)
  }

  const startEdit = (task: TaskItem) => {
    setEditingId(task.id)
    setEditingTitle(task.title)
  }

  const cancelEdit = () => {
    setEditingId(null)
    setEditingTitle('')
  }

  const commitEdit = () => {
    if (editingId === null) return
    const trimmed = editingTitle.trim()
    if (!trimmed) return
    setTasks((prev) =>
      prev.map((task) => (task.id === editingId ? { ...task, title: trimmed } : task)),
    )
    cancelEdit()
  }

  const handleEditKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      commitEdit()
    } else if (e.key === 'Escape') {
      e.preventDefault()
      cancelEdit()
    }
  }

  const clearCompleted = () => {
    setTasks((prev) => prev.filter((task) => !task.done))
    if (editingId !== null && tasks.find((t) => t.id === editingId)?.done) {
      cancelEdit()
    }
  }

  const resetTasks = () => {
    setTasks(INITIAL_TASKS.map((task) => ({ ...task })))
    cancelEdit()
  }

  const completedCount = tasks.filter((task) => task.done).length
  const activeCount = tasks.length - completedCount

  const visibleTasks = useMemo(() => {
    const query = keyword.trim().toLowerCase()
    return tasks.filter((task) => {
      const matchStatus =
        filter === 'all' ||
        (filter === 'active' ? !task.done : task.done)
      const matchKeyword = query === '' || task.title.toLowerCase().includes(query)
      return matchStatus && matchKeyword
    })
  }, [tasks, filter, keyword])

  const tabs: { value: StatusFilter; label: string; count: number }[] = [
    { value: 'all', label: '全部', count: tasks.length },
    { value: 'active', label: '进行中', count: activeCount },
    { value: 'completed', label: '已完成', count: completedCount },
  ]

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
          className="task-input"
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="新增测试流转步骤..."
        />
        <select
          className="priority-select"
          value={inputPriority}
          onChange={(e) => setInputPriority(e.target.value as Priority)}
          aria-label="优先级"
        >
          <option value="high">高优先级</option>
          <option value="medium">中优先级</option>
          <option value="low">低优先级</option>
        </select>
        <button type="submit">添加</button>
      </form>

      <div className="toolbar">
        <div className="tabs" role="tablist" aria-label="状态筛选">
          {tabs.map((tab) => (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={filter === tab.value}
              className={filter === tab.value ? 'tab active' : 'tab'}
              onClick={() => setFilter(tab.value)}
            >
              {tab.label}
              <span className="tab-count">{tab.count}</span>
            </button>
          ))}
        </div>

        <input
          className="search-input"
          type="search"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="搜索任务标题..."
          aria-label="搜索任务标题"
        />
      </div>

      <ul className="task-list">
        {visibleTasks.map((task) => {
          const isEditing = editingId === task.id
          return (
            <li
              key={task.id}
              className={task.done ? 'task-item done' : 'task-item'}
            >
              <input
                className="task-checkbox"
                type="checkbox"
                checked={task.done}
                onChange={() => toggleTask(task.id)}
                aria-label={`标记「${task.title}」为${task.done ? '未完成' : '已完成'}`}
              />

              {isEditing ? (
                <input
                  className="edit-input"
                  type="text"
                  value={editingTitle}
                  autoFocus
                  onChange={(e) => setEditingTitle(e.target.value)}
                  onKeyDown={handleEditKeyDown}
                  aria-label="编辑任务标题"
                />
              ) : (
                <span className="task-title" onDoubleClick={() => startEdit(task)}>
                  {task.title}
                </span>
              )}

              <span className={`badge badge-${task.priority}`}>
                {PRIORITY_LABELS[task.priority]}
              </span>

              <div className="task-actions">
                {isEditing ? (
                  <>
                    <button
                      type="button"
                      className="action-btn primary"
                      onClick={commitEdit}
                      disabled={editingTitle.trim() === ''}
                    >
                      保存
                    </button>
                    <button type="button" className="action-btn" onClick={cancelEdit}>
                      取消
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      className="action-btn"
                      onClick={() => startEdit(task)}
                    >
                      编辑
                    </button>
                    <button
                      type="button"
                      className="action-btn danger"
                      onClick={() => deleteTask(task.id)}
                    >
                      删除
                    </button>
                  </>
                )}
              </div>
            </li>
          )
        })}
      </ul>

      {visibleTasks.length === 0 && (
        <p className="empty-state">
          {tasks.length === 0
            ? '还没有任务，先添加一条吧。'
            : '没有匹配的任务，换个关键词或筛选条件试试。'}
        </p>
      )}

      <footer className="footer">
        <button
          type="button"
          className="footer-btn"
          onClick={clearCompleted}
          disabled={completedCount === 0}
        >
          清除已完成
        </button>
        <button type="button" className="footer-btn" onClick={resetTasks}>
          重置示例数据
        </button>
      </footer>
    </main>
  )
}
