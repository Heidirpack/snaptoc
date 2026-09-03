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
      <div className="post-image-wrap">
        {post.imageUrl ? (
          <img src={post.imageUrl} alt={post.caption ?? 'Photo'} loading="lazy" />
        ) : (
          <div className="post-image-fallback">Photo unavailable</div>
        )}
      </div>

      {canDelete && (
        <button className="delete-btn" onClick={() => onDelete(post)} aria-label="Delete post">
          ✕
        </button>
      )}

      <header className="post-card-header">
        <div className="avatar" aria-hidden>
          {(post.author?.display_name ?? '?').slice(0, 1).toUpperCase()}
        </div>
        <div>
          <div className="post-author">{post.author?.display_name ?? 'Unknown'}</div>
          <div className="post-time">{timeAgo(post.created_at)}</div>
        </div>
      </header>

      {post.caption && <p className="post-caption">{post.caption}</p>}

      <div className="post-actions">
        <button
          className={`like-btn ${post.likedByMe ? 'liked' : ''}`}
          onClick={() => onToggleLike(post)}
          aria-pressed={post.likedByMe}
        >
          {post.likedByMe ? '♥' : '♡'}
        </button>
        {post.likeCount > 0 && <span className="like-count">{post.likeCount}</span>}
      </div>
    </article>
  )
}
