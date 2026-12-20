import type { FeedState, Post, PostDelta } from './postTypes'

interface SyncState {
  feed: FeedState
  pending: ReadonlyMap<string, PostDelta>
  seenIds: ReadonlySet<string>
}

type Action =
  | { type: 'loading' }
  | { type: 'failed'; message: string }
  | { type: 'snapshot'; posts: Post[] }
  | { type: 'delta'; delta: PostDelta }
  | { type: 'created'; post: Post }

export const initialSync: SyncState = {
  feed: { status: 'loading' },
  pending: new Map(),
  seenIds: new Set(),
}

function orderPosts(posts: Post[]): Post[] {
  return posts.sort((first, second) => Date.parse(second.createdAt) - Date.parse(first.createdAt)
    || first._id.localeCompare(second._id))
}

function applyDelta(posts: Map<string, Post>, delta: PostDelta) {
  if (delta.type === 'post.upserted') posts.set(delta.post._id, delta.post)
  else posts.delete(delta._id)
}

function indexPosts(posts: Post[]) {
  return new Map(posts.map((post) => [post._id, post]))
}

export function syncFeed(state: SyncState, action: Action): SyncState {
  switch (action.type) {
    case 'loading':
      return { ...state, feed: { status: 'loading' } }
    case 'failed':
      return { ...state, feed: { status: 'error', message: action.message } }
    case 'snapshot': {
      const posts = indexPosts(action.posts)
      for (const delta of state.pending.values()) applyDelta(posts, delta)
      return { ...state, feed: { status: 'ready', posts: orderPosts([...posts.values()]) }, pending: new Map() }
    }
    case 'delta': {
      const id = action.delta.type === 'post.upserted' ? action.delta.post._id : action.delta._id
      const seenIds = state.seenIds.has(id) ? state.seenIds : new Set(state.seenIds).add(id)
      if (state.feed.status !== 'ready') {
        return { ...state, pending: new Map(state.pending).set(id, action.delta), seenIds }
      }
      const posts = indexPosts(state.feed.posts)
      applyDelta(posts, action.delta)
      return { ...state, feed: { status: 'ready', posts: orderPosts([...posts.values()]) }, seenIds }
    }
    case 'created': {
      if (state.feed.status !== 'ready' || state.seenIds.has(action.post._id)) return state
      const posts = indexPosts(state.feed.posts)
      posts.set(action.post._id, action.post)
      return { ...state, feed: { status: 'ready', posts: orderPosts([...posts.values()]) } }
    }
  }
}
