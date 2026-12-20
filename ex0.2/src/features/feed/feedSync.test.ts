import { expect, it } from 'vitest'
import { demoPosts } from '../../../server/demoPosts'
import { initialSync, syncFeed } from './feedSync'

const [first, second] = demoPosts

it('replays the latest delta per ID over a stale initial snapshot', () => {
  const updated = { ...first, caption: 'Current library announcement' }
  const older = { ...updated, caption: 'Previous announcement' }
  let state = syncFeed(initialSync, { type: 'delta', delta: { type: 'post.upserted', post: older } })
  state = syncFeed(state, { type: 'delta', delta: { type: 'post.upserted', post: updated } })
  state = syncFeed(state, { type: 'delta', delta: { type: 'post.deleted', _id: second._id } })
  expect(syncFeed(state, { type: 'snapshot', posts: [first, second] }).feed)
    .toEqual({ status: 'ready', posts: [updated] })
})

it('inserts, updates and deduplicates events in timestamp order', () => {
  const inserted = { ...first, _id: 'lab-activity', createdAt: '2026-12-19T10:00:00.000Z' }
  const updated = { ...first, caption: 'Updated library announcement' }
  let state = syncFeed(initialSync, { type: 'snapshot', posts: [second, first] })
  for (const post of [inserted, inserted, updated, updated]) {
    state = syncFeed(state, { type: 'delta', delta: { type: 'post.upserted', post } })
  }
  expect(state.feed).toEqual({ status: 'ready', posts: [inserted, updated, second] })
  state = syncFeed(state, { type: 'delta', delta: { type: 'post.deleted', _id: inserted._id } })
  expect(syncFeed(state, { type: 'created', post: inserted }).feed)
    .toEqual({ status: 'ready', posts: [updated, second] })
})
