// @vitest-environment jsdom
import { StrictMode, act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, expect, it, vi } from 'vitest'
import { demoPosts } from '../../../server/demoPosts'
import { getPosts } from './postApi'
import { subscribeToPosts } from './postRealtime'
import type { Post, PostDelta } from './postTypes'
import { useFeed } from './useFeed'

vi.mock('./postApi', () => ({ getPosts: vi.fn(), createPost: vi.fn() }))
vi.mock('./postRealtime', () => ({ subscribeToPosts: vi.fn() }))
afterEach(() => vi.unstubAllGlobals())

it('cleans up StrictMode subscriptions and merges deltas without refetching', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  const close = vi.fn()
  const transports: Array<{ emit: (delta: PostDelta) => void; ready: () => void }> = []
  vi.mocked(subscribeToPosts).mockImplementation((emit, ready) => {
    transports.push({ emit, ready })
    return close
  })
  let resolveSnapshot!: (posts: Post[]) => void
  vi.mocked(getPosts).mockReturnValue(new Promise((resolve) => { resolveSnapshot = resolve }))

  function Probe() {
    const { feed } = useFeed()
    return <output>{feed.status === 'ready' ? feed.posts.map((post) => post.caption).join(' | ') : feed.status}</output>
  }

  const container = document.createElement('div')
  const root = createRoot(container)
  try {
    await act(() => root.render(<StrictMode><Probe /></StrictMode>))
    expect(subscribeToPosts).toHaveBeenCalledTimes(2)
    expect(close).toHaveBeenCalledOnce()
    await act(() => transports[0].ready())
    expect(getPosts).not.toHaveBeenCalled()
    await act(() => transports[1].ready())
    expect(getPosts).toHaveBeenCalledOnce()

    const post = { ...demoPosts[0], caption: 'Arrived during initial fetch' }
    await act(() => transports[1].emit({ type: 'post.upserted', post }))
    await act(() => resolveSnapshot(demoPosts))
    expect(container.textContent).toContain(post.caption)
    await act(() => {
      transports[1].emit({ type: 'post.upserted', post })
      transports[1].ready()
    })
    expect(container.textContent?.split(post.caption)).toHaveLength(2)
    expect(getPosts).toHaveBeenCalledOnce()
    expect(subscribeToPosts).toHaveBeenCalledTimes(2)
  } finally {
    await act(() => root.unmount())
  }
  expect(close).toHaveBeenCalledTimes(2)
  expect(vi.mocked(getPosts).mock.calls[0][0].aborted).toBe(true)
})
