import { describe, expect, it } from 'vitest'
import { addTask, createTask, deleteTask, filterTasks, taskStatistics, titleLimit, toggleTask } from '../src/tasks'
import type { Task } from '../src/tasks'

const active: Task = { id: 'a', title: 'Review verification results', completed: false }
const completed: Task = { id: 'b', title: 'Record unit test coverage', completed: true }

describe('task domain', () => {
  it('normalizes a valid title and adds the active task', () => {
    const result = createTask('a', '  Review verification results  ')
    expect(result.task).toEqual(active)
    if (!result.task) throw new Error('Expected a valid task')
    expect(addTask([completed], result.task)).toEqual([active, completed])
  })

  it.each(['', '  \t\n '])('rejects an empty title (%j)', (title) => {
    expect(createTask('a', title).error).toMatch(/enter/i)
  })

  it('enforces the title length limit', () => {
    expect(createTask('a', 'x'.repeat(titleLimit)).task).toBeDefined()
    expect(createTask('a', 'x'.repeat(titleLimit + 1)).error).toMatch(/80/)
  })

  it('toggles only the selected task and can reopen it', () => {
    const original = [active, completed]
    const next = toggleTask(original, active.id)
    expect(next).toEqual([{ ...active, completed: true }, completed])
    expect(original[0].completed).toBe(false)
    expect(toggleTask(next, active.id)).toEqual(original)
  })

  it('deletes only the selected task', () => {
    expect(deleteTask([active, completed], active.id)).toEqual([completed])
  })

  it('filters tasks while preserving their order', () => {
    const tasks = [active, completed]
    expect(filterTasks(tasks, 'all')).toEqual(tasks)
    expect(filterTasks(tasks, 'active')).toEqual([active])
    expect(filterTasks(tasks, 'completed')).toEqual([completed])
  })

  it('derives totals and completion rate from the full collection', () => {
    expect(taskStatistics([active, completed])).toEqual({ total: 2, active: 1, completed: 1, percent: 50 })
    expect(taskStatistics([])).toEqual({ total: 0, active: 0, completed: 0, percent: 0 })
  })
})
