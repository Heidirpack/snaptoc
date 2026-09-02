import type { PostWithMeta } from '../types'
import { timeAgo } from '../lib/format'

interface Props {
  post: PostWithMeta
  canDelete: boolean
  onToggleLike: (post: PostWithMeta) => void
  onDelete: (post: PostWithMeta) => void
}

export default function PostCard({ post, canDelete, onToggleLike, onDelete }: Props) {
  return (
    <article className="post-card">
      <header className="post-card-header">
        <div className="avatar" aria-hidden>
          {(post.author?.display_name ?? '?').slice(0, 1).toUpperCase()}
        </div>
        <div>
          <div className="post-author">{post.author?.display_name ?? 'Unknown'}</div>
          <div className="post-time muted small">{timeAgo(post.created_at)}</div>
        </div>
        {canDelete && (
          <button className="icon-btn danger" onClick={() => onDelete(post)} aria-label="Delete post">
            ✕
          </button>
        )}
      </header>

      <div className="post-image-wrap">
        {post.imageUrl ? (
          <img src={post.imageUrl} alt={post.caption ?? 'Photo'} loading="lazy" />
        ) : (
          <div className="post-image-fallback">Photo unavailable</div>
        )}
      </div>

      <div className="post-actions">
        <button
          className={`like-btn ${post.likedByMe ? 'liked' : ''}`}
          onClick={() => onToggleLike(post)}
          aria-pressed={post.likedByMe}
        >
          {post.likedByMe ? '♥' : '♡'} {post.likeCount > 0 && post.likeCount}
        </button>
      </div>

      {post.caption && <p className="post-caption">{post.caption}</p>}
    </article>
  )
}
