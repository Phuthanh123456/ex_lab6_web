export interface Task {
  readonly id: string
  readonly title: string
  readonly completed: boolean
}

export type TaskFilter = 'all' | 'active' | 'completed'

export const titleLimit = 80

export function createTask(id: string, value: string) {
  const title = value.trim()
  if (!title) return { error: 'Enter a task title.' } as const
  if (title.length > titleLimit) return { error: 'Use 80 characters or fewer.' } as const
  const task: Task = { id, title, completed: false }
  return { task } as const
}

export function addTask(tasks: readonly Task[], task: Task) {
  return [task, ...tasks]
}

export function toggleTask(tasks: readonly Task[], id: string) {
  return tasks.map((task) => task.id === id ? { ...task, completed: !task.completed } : task)
}

export function deleteTask(tasks: readonly Task[], id: string) {
  return tasks.filter((task) => task.id !== id)
}

export function filterTasks(tasks: readonly Task[], filter: TaskFilter) {
  if (filter === 'all') return tasks
  return tasks.filter((task) => task.completed === (filter === 'completed'))
}

export function taskStatistics(tasks: readonly Task[]) {
  const total = tasks.length
  const completed = tasks.filter((task) => task.completed).length
  return { total, completed, active: total - completed, percent: total ? Math.round(completed * 100 / total) : 0 }
}
