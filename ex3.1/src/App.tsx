import { useId, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { addTask, createTask, deleteTask, filterTasks, taskStatistics, titleLimit, toggleTask } from './tasks'
import type { Task, TaskFilter } from './tasks'

const demoTasks: readonly Task[] = [
  { id: 'verify', title: 'Review the acceptance criteria', completed: false },
  { id: 'keyboard', title: 'Check the dashboard with a keyboard', completed: false },
  { id: 'domain', title: 'Add unit tests for task operations', completed: true },
]

const filters: readonly { value: TaskFilter; label: string }[] = [
  { value: 'all', label: 'All tasks' },
  { value: 'active', label: 'Active' },
  { value: 'completed', label: 'Completed' },
]

const emptyText: Record<TaskFilter, string> = {
  all: 'No tasks yet. Add a task to start tracking your work.',
  active: 'You have no active tasks.',
  completed: 'Completed tasks will appear here.',
}

export function App() {
  const [tasks, setTasks] = useState(demoTasks)
  const [filter, setFilter] = useState<TaskFilter>('all')
  const [title, setTitle] = useState('')
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const titleId = useId()
  const filterName = useId()
  const errorId = `${titleId}-error`
  const stats = taskStatistics(tasks)
  const visibleTasks = filterTasks(tasks, filter)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const result = createTask(crypto.randomUUID(), title)
    if (!result.task) {
      setError(result.error)
      input.current?.focus()
      return
    }
    const { task } = result
    setTasks((current) => addTask(current, task))
    if (filter === 'completed') setFilter('all')
    setTitle('')
    setError('')
    setFeedback(`Task added: ${task.title}.`)
    input.current?.focus()
  }

  function toggle(task: Task) {
    setTasks((current) => toggleTask(current, task.id))
    setFeedback(task.completed ? `Task reopened: ${task.title}.` : `Task completed: ${task.title}.`)
    if (filter !== 'all') input.current?.focus()
  }

  function remove(task: Task) {
    setTasks((current) => deleteTask(current, task.id))
    setFeedback(`Task deleted: ${task.title}.`)
    input.current?.focus()
  }

  return (
    <>
      <header className="site-header">
        <div className="shell brand">
          <span className="brand-mark" aria-hidden="true">CC</span>
          <span>Campus Connect</span>
        </div>
      </header>
      <main className="shell">
        <div className="intro">
          <h1>Engineering Quality Dashboard</h1>
          <p>Track verification tasks and see how much work is complete.</p>
        </div>
        <section className="overview" aria-label="Task statistics">
          <dl className="stats">
            <div><dt>Total tasks</dt><dd>{stats.total}</dd></div>
            <div><dt>Active</dt><dd>{stats.active}</dd></div>
            <div><dt>Completed</dt><dd>{stats.completed}</dd></div>
          </dl>
          <div className="progress-card">
            <div><label htmlFor="completion">Completion</label><strong>{stats.percent}%</strong></div>
            <progress id="completion" value={stats.percent} max={100} />
          </div>
        </section>
        <section className="task-panel" aria-labelledby="tasks-heading">
          <h2 id="tasks-heading">Task board</h2>
          <form onSubmit={submit} noValidate>
            <label htmlFor={titleId}>Task title</label>
            <div className="composer">
              <input ref={input} id={titleId} value={title} type="text" required
                placeholder="e.g. Verify the mobile layout"
                aria-invalid={Boolean(error)} aria-describedby={error ? errorId : undefined}
                onChange={(event) => { setTitle(event.target.value); setError('') }} />
              <button className="primary" type="submit">Add task</button>
            </div>
            <div className="form-detail">
              <p className="validation" id={errorId} aria-live="polite">{error}</p>
              <span>{title.length}/{titleLimit} characters</span>
            </div>
          </form>
          <fieldset className="filters">
            <legend>Filter tasks</legend>
            {filters.map(({ value, label }) => (
              <label key={value}>
                <input type="radio" name={filterName} value={value} checked={filter === value}
                  onChange={() => setFilter(value)} />
                <span>{label}</span>
              </label>
            ))}
          </fieldset>
          {visibleTasks.length ? (
            <ul className="task-list" aria-label="Tasks">
              {visibleTasks.map((task) => (
                <li key={task.id}>
                  <label className="task-label">
                    <input type="checkbox" checked={task.completed} onChange={() => toggle(task)} />
                    <span>{task.title}</span>
                  </label>
                  <button className="delete" type="button" aria-label={`Delete ${task.title}`}
                    onClick={() => remove(task)}>Delete</button>
                </li>
              ))}
            </ul>
          ) : <p className="empty">{emptyText[filter]}</p>}
          <p className="sr-only" role="status">{feedback}</p>
        </section>
      </main>
    </>
  )
}
