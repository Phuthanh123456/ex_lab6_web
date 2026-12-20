import { useEffect, useReducer, useState } from 'react'
import { initialSync, syncFeed } from './feedSync'
import { createPost, getPosts } from './postApi'
import { subscribeToPosts } from './postRealtime'
import type { NewPost } from './postTypes'

export function useFeed() {
  const [{ feed }, dispatch] = useReducer(syncFeed, initialSync)
  const [attempt, setAttempt] = useState(0)
  const [transportReady, setTransportReady] = useState(false)

  useEffect(() => {
    let active = true
    const ready = () => {
      if (active) setTransportReady(true)
    }
    // A slow or unavailable connection must not prevent loading the snapshot.
    const timeout = window.setTimeout(ready, 1500)
    const dispose = subscribeToPosts((delta) => {
      if (active) dispatch({ type: 'delta', delta })
    }, () => {
      window.clearTimeout(timeout)
      ready()
    })
    return () => {
      active = false
      window.clearTimeout(timeout)
      dispose()
    }
  }, [])

  useEffect(() => {
    if (!transportReady) return
    const controller = new AbortController()
    async function load() {
      try {
        const posts = await getPosts(controller.signal)
        if (!controller.signal.aborted) dispatch({ type: 'snapshot', posts })
      } catch (cause) {
        if (!controller.signal.aborted) {
          const message = cause instanceof Error ? cause.message : 'Could not load the feed.'
          dispatch({ type: 'failed', message })
        }
      }
    }
    void load()
    return () => controller.abort()
  }, [attempt, transportReady])

  function retry() {
    dispatch({ type: 'loading' })
    setAttempt((current) => current + 1)
  }

  async function publish(input: NewPost, signal: AbortSignal) {
    const post = await createPost(input, signal)
    if (signal.aborted) return
    dispatch({ type: 'created', post })
  }

  return { feed, retry, publish }
}
