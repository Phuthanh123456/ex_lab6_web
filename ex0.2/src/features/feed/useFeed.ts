import { useEffect, useState } from 'react'
import { createPost, getPosts } from './postApi'
import type { FeedState, NewPost } from './postTypes'

export function useFeed() {
  const [feed, setFeed] = useState<FeedState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      try {
        const posts = await getPosts(controller.signal)
        if (!controller.signal.aborted) setFeed({ status: 'ready', posts })
      } catch (cause) {
        if (!controller.signal.aborted) {
          const message = cause instanceof Error ? cause.message : 'Could not load the feed.'
          setFeed({ status: 'error', message })
        }
      }
    }
    void load()
    return () => controller.abort()
  }, [attempt])

  function retry() {
    setFeed({ status: 'loading' })
    setAttempt((current) => current + 1)
  }

  async function publish(input: NewPost, signal: AbortSignal) {
    const post = await createPost(input, signal)
    if (signal.aborted) return
    setFeed((current) => current.status === 'ready'
      ? { status: 'ready', posts: [post, ...current.posts.filter((item) => item._id !== post._id)] }
      : current)
  }

  return { feed, retry, publish }
}
