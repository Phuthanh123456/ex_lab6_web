import { BookOpen, GraduationCap, LayoutList, PenLine } from 'lucide-react'
import { Feed } from './features/feed/Feed'
import { pusherConfigured, realtimeMode } from './features/feed/feedConfig'
import { PostComposer } from './features/feed/PostComposer'
import { useFeed } from './features/feed/useFeed'

export function App() {
  const { feed, retry, publish } = useFeed()

  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <header className="site-header">
        <div className="shell topbar">
          <a className="brand" href="#main">
            <span className="brand-icon"><GraduationCap size={22} aria-hidden="true" /></span>
            <span>Campus <strong>Connect</strong></span>
          </a>
          <span className="demo-label">Local demo</span>
        </div>
      </header>

      <div className="shell workspace">
        <nav className="side-nav" aria-label="Campus Connect">
          <a className="nav-current" href="#feed"><LayoutList size={19} aria-hidden="true" /> Feed</a>
          <a href="#composer"><PenLine size={19} aria-hidden="true" /> Create post</a>
          <a href="#guidelines"><BookOpen size={19} aria-hidden="true" /> Guidelines</a>
        </nav>

        <main id="main" tabIndex={-1} className="content">
          <header className="feed-banner">
            <h1>Campus Social Feed</h1>
            <p>Share updates, find study partners, and see what’s happening on campus.</p>
          </header>
          <PostComposer ready={feed.status === 'ready'} publish={publish} />
          <Feed feed={feed} retry={retry} />
        </main>

        <aside id="guidelines" className="panel guidelines" aria-labelledby="guidelines-title">
          <span className="guide-icon"><BookOpen size={21} aria-hidden="true" /></span>
          <h2 id="guidelines-title">Posting guidelines</h2>
          <ul>
            <li>Keep updates relevant to campus life.</li>
            <li>Keep personal information private.</li>
            <li>Use JPEG, PNG or WebP images up to 5 MiB.</li>
          </ul>
          <p className="demo-note">
            {realtimeMode === 'local' ? 'Simulated realtime via local SSE.'
              : pusherConfigured ? 'Realtime transport: Pusher Channels.' : 'Pusher configuration unavailable.'}
            {' '}Posts reset when the demo restarts.
          </p>
        </aside>
      </div>
    </>
  )
}
