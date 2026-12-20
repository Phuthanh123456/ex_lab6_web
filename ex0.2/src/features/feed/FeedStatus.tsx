import { CircleAlert, Coffee, LoaderCircle } from 'lucide-react'
import type { FeedState } from './postTypes'

export function FeedStatus({ feed, retry }: { feed: FeedState; retry: () => void }) {
  if (feed.status === 'loading') return (
    <div className="panel feed-status" role="status">
      <LoaderCircle className="spinner" size={25} aria-hidden="true" />
      <p>Loading campus posts…</p>
    </div>
  )
  if (feed.status === 'error') return (
    <div className="panel feed-status">
      <CircleAlert size={25} aria-hidden="true" />
      <div role="alert">
        <h3>Couldn’t load the feed</h3>
        <p>{feed.message}</p>
      </div>
      <button className="button button-secondary" type="button" onClick={retry}>Try again</button>
    </div>
  )
  if (feed.posts.length === 0) return (
    <div className="panel feed-status" role="status">
      <Coffee size={25} aria-hidden="true" />
      <h3>No posts yet</h3>
      <p>Start the conversation with a campus update.</p>
    </div>
  )
  return null
}
