import { FeedStatus } from './FeedStatus'
import { PostCard } from './PostCard'
import type { FeedState } from './postTypes'

export function Feed({ feed, retry }: { feed: FeedState; retry: () => void }) {
  return (
    <section id="feed" className="feed" aria-labelledby="feed-title">
      <div className="section-heading">
        <h2 id="feed-title">Latest posts</h2>
        {feed.status === 'ready' && <span>{feed.posts.length} {feed.posts.length === 1 ? 'post' : 'posts'}</span>}
      </div>
      <FeedStatus feed={feed} retry={retry} />
      {feed.status === 'ready' && feed.posts.length > 0 && (
        <ul className="posts" aria-label="Campus posts">
          {feed.posts.map((post) => <li key={post._id}><PostCard post={post} /></li>)}
        </ul>
      )}
    </section>
  )
}
