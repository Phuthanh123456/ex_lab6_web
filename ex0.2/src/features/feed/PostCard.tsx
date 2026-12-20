import { useState } from 'react'
import { Bookmark, Heart } from 'lucide-react'
import { postMediaUrl } from './feedConfig'
import type { Post } from './postTypes'

const formatTime = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' })

export function PostCard({ post }: { post: Post }) {
  const [liked, setLiked] = useState(false)
  const [saved, setSaved] = useState(false)
  const initials = post.author.name.split(/\s+/).slice(0, 2).map((word) => Array.from(word)[0]).join('').toUpperCase()

  return (
    <article className="panel post" aria-label={`Post by ${post.author.name}`}>
      <div className="post-content">
        <header className="post-byline">
          <span className="avatar" aria-hidden="true">{initials}</span>
          <div>
            <h3>{post.author.name}</h3>
            <time dateTime={post.createdAt}>{formatTime.format(new Date(post.createdAt))}</time>
          </div>
        </header>
        <p className="post-caption">{post.caption}</p>
        {post.media && <img className="post-image" src={postMediaUrl(post.media.url)} alt={post.media.alt} loading="lazy" />}
      </div>
      <footer className="post-actions">
        <button className="action" type="button" aria-pressed={liked} onClick={() => setLiked((value) => !value)}>
          <Heart size={18} aria-hidden="true" /> Like
        </button>
        <button className="action" type="button" aria-pressed={saved} onClick={() => setSaved((value) => !value)}>
          <Bookmark size={18} aria-hidden="true" /> Save
        </button>
      </footer>
    </article>
  )
}
