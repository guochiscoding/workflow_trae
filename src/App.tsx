import { useEffect, useState, type FormEvent, type KeyboardEvent } from 'react'
import './App.css'

type Priority = 'high' | 'medium' | 'low'
type Filter = 'all' | 'active' | 'completed'

interface TaskItem {
  id: number
  title: string
  done: boolean
  priority: Priority
}

const STORAGE_KEY = 'workflow_trae_tasks'

const PRIORITY_LABEL: Record<Priority, string> = {
  high: '高',
  medium: '中',
  low: '低',
}

const INITIAL_TASKS: TaskItem[] = [
  { id: 1, title: '初始化前端工程并推送到 GitHub', done: true, priority: 'high' },
  { id: 2, title: '在 Trae 中拉取仓库并创建特性分支', done: false, priority: 'medium' },
  { id: 3, title: '提交代码变更并发起 Pull Request', done: false, priority: 'low' },
]

const isPriority = (value: unknown): value is Priority =>
  value === 'high' || value === 'medium' || value === 'low'

/** 从 localStorage 恢复任务，缺失或解析异常时回退到默认示例数据 */
const loadTasks = (): TaskItem[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return INITIAL_TASKS
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return INITIAL_TASKS
    return parsed
      .filter(
        (item): item is Record<string, unknown> =>
          typeof item === 'object' && item !== null,
      )
      .map((item, index) => ({
        id: typeof item.id === 'number' ? item.id : Date.now() + index,
        title: typeof item.title === 'string' ? item.title : '',
        done: item.done === true,
        priority: isPriority(item.priority) ? item.priority : 'medium',
      }))
      .filter((task) => task.title.trim().length > 0)
  } catch {
    return INITIAL_TASKS
  }
}

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: '全部' },
  { key: 'active', label: '进行中' },
  { key: 'completed', label: '已完成' },
]

export default function App() {
  const [tasks, setTasks] = useState<TaskItem[]>(loadTasks)
  const [input, setInput] = useState('')
  const [priority, setPriority] = useState<Priority>('medium')
  const [filter, setFilter] = useState<Filter>('all')
  const [query, setQuery] = useState('')
  const [editingId, setEditingId] = useState<number | null>(null)
  const [draft, setDraft] = useState('')

  // 任务变更时自动写入 localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks))
  }, [tasks])

  const completedCount = tasks.filter((task) => task.done).length
  const activeCount = tasks.length - completedCount
  const counts: Record<Filter, number> = {
    all: tasks.length,
    active: activeCount,
    completed: completedCount,
  }

  const keyword = query.trim().toLowerCase()
  const visibleTasks = tasks.filter((task) => {
    const matchStatus =
      filter === 'all' ||
      (filter === 'active' && !task.done) ||
      (filter === 'completed' && task.done)
    const matchKeyword = !keyword || task.title.toLowerCase().includes(keyword)
    return matchStatus && matchKeyword
  })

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
      { id: Date.now(), title: trimmed, done: false, priority },
    ])
    setInput('')
    setPriority('medium')
  }

  const deleteTask = (id: number) => {
    setTasks((prev) => prev.filter((task) => task.id !== id))
    if (editingId === id) setEditingId(null)
  }

  const clearCompleted = () => {
    setTasks((prev) => prev.filter((task) => !task.done))
    setEditingId(null)
  }

  const startEdit = (task: TaskItem) => {
    setEditingId(task.id)
    setDraft(task.title)
  }

  const cancelEdit = () => {
    setEditingId(null)
    setDraft('')
  }

  const saveEdit = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = draft.trim()
    if (!trimmed) return
    setTasks((prev) =>
      prev.map((task) => (task.id === editingId ? { ...task, title: trimmed } : task)),
    )
    cancelEdit()
  }

  const handleEditKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      cancelEdit()
    }
  }

  const resetTasks = () => {
    setTasks(INITIAL_TASKS)
    setFilter('all')
    setQuery('')
    cancelEdit()
  }

  const emptyText =
    tasks.length === 0
      ? '暂无任务，先在上方添加一条吧。'
      : keyword
        ? `没有找到标题包含「${query.trim()}」的任务。`
        : filter === 'active'
          ? '没有进行中的任务，全部已完成。'
          : '还没有已完成的任务。'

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
        <select
          className="priority-select"
          value={priority}
          onChange={(e) => setPriority(e.target.value as Priority)}
          aria-label="优先级"
        >
          <option value="high">高优先级</option>
          <option value="medium">中优先级</option>
          <option value="low">低优先级</option>
        </select>
        <button type="submit">添加</button>
      </form>

      <div className="toolbar">
        <div className="filter-tabs" role="tablist" aria-label="状态筛选">
          {FILTERS.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={filter === key}
              className={filter === key ? 'filter-tab active' : 'filter-tab'}
              onClick={() => setFilter(key)}
            >
              {label}
              <span className="filter-count">{counts[key]}</span>
            </button>
          ))}
        </div>
        <input
          className="search-input"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="搜索任务标题..."
          aria-label="搜索任务标题"
        />
      </div>

      <ul className="task-list">
        {visibleTasks.map((task) => (
          <li key={task.id} className={task.done ? 'task-item done' : 'task-item'}>
            {editingId === task.id ? (
              <form className="edit-form" onSubmit={saveEdit}>
                <input
                  type="text"
                  autoFocus
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={handleEditKeyDown}
                  aria-label="编辑任务标题"
                />
                <button type="submit" disabled={!draft.trim()}>
                  保存
                </button>
                <button type="button" className="ghost" onClick={cancelEdit}>
                  取消
                </button>
              </form>
            ) : (
              <>
                <label className="task-main">
                  <input
                    type="checkbox"
                    checked={task.done}
                    onChange={() => toggleTask(task.id)}
                  />
                  <span className={`badge badge-${task.priority}`}>
                    {PRIORITY_LABEL[task.priority]}
                  </span>
                  <span
                    className="task-title"
                    title="双击编辑"
                    onDoubleClick={() => startEdit(task)}
                  >
                    {task.title}
                  </span>
                </label>
                <div className="task-actions">
                  <button type="button" className="ghost" onClick={() => startEdit(task)}>
                    编辑
                  </button>
                  <button
                    type="button"
                    className="ghost danger"
                    onClick={() => deleteTask(task.id)}
                  >
                    删除
                  </button>
                </div>
              </>
            )}
          </li>
        ))}
      </ul>

      {visibleTasks.length === 0 && <p className="empty-state">{emptyText}</p>}

      <footer className="footer">
        <span className="footer-summary">
          共 {tasks.length} 条 · 进行中 {activeCount} 条
        </span>
        <div className="footer-actions">
          <button
            type="button"
            className="ghost"
            onClick={clearCompleted}
            disabled={completedCount === 0}
          >
            清除已完成
          </button>
          <button type="button" className="ghost" onClick={resetTasks}>
            重置示例数据
          </button>
        </div>
      </footer>
    </main>
  )
}
