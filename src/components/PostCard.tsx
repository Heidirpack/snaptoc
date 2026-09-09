import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import type { PostWithMeta } from '../types'
import { timeAgo } from '../lib/format'
import { resolveFilterCss } from '../lib/filters'
import CommentsSheet from './CommentsSheet'
import TrashIcon from './TrashIcon'

interface Props {
  post: PostWithMeta
  currentUserId: string
  canDelete: boolean
  onToggleLike: (post: PostWithMeta) => void
  onDelete: (post: PostWithMeta) => void
  onCommentAdded: (post: PostWithMeta) => void
}

export default function PostCard({
  post,
  currentUserId,
  canDelete,
  onToggleLike,
  onDelete,
  onCommentAdded,
}: Props) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [muted, setMuted] = useState(true)
  const [commentsOpen, setCommentsOpen] = useState(false)

  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && entry.intersectionRatio > 0.6) {
          video.play().catch(() => {})
        } else {
          video.pause()
        }
      },
      { threshold: [0, 0.6, 1] },
    )
    observer.observe(video)
    return () => observer.disconnect()
  }, [])

  return (
    <article className="post-card">
      <div className="post-image-wrap">
        {!post.imageUrl ? (
          <div className="post-image-fallback">Media unavailable</div>
        ) : post.media_type === 'video' ? (
          <video
            ref={videoRef}
            src={post.imageUrl}
            style={{ filter: resolveFilterCss(post.filter) }}
            loop
            muted={muted}
            playsInline
            onClick={() => setMuted((m) => !m)}
          />
        ) : (
          <img src={post.imageUrl} alt={post.caption ?? 'Photo'} loading="lazy" />
        )}
      </div>

      {post.media_type === 'video' && (
        <button className="mute-btn" onClick={() => setMuted((m) => !m)} aria-label={muted ? 'Unmute' : 'Mute'}>
          {muted ? '🔇' : '🔊'}
        </button>
      )}

      {canDelete && (
        <button className="delete-btn" onClick={() => onDelete(post)} aria-label="Delete post">
          <TrashIcon />
        </button>
      )}

      <header className="post-card-header">
        <Link to={`/profile/${post.user_id}`} className="avatar" aria-hidden>
          {(post.author?.display_name ?? '?').slice(0, 1).toUpperCase()}
        </Link>
        <div>
          <Link to={`/profile/${post.user_id}`} className="post-author">
            {post.author?.display_name ?? 'Unknown'}
          </Link>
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

        <button className="comment-btn" onClick={() => setCommentsOpen(true)} aria-label="View comments">
          💬
        </button>
        {post.commentCount > 0 && <span className="like-count">{post.commentCount}</span>}
      </div>

      {commentsOpen && (
        <CommentsSheet
          postId={post.id}
          currentUserId={currentUserId}
          onClose={() => setCommentsOpen(false)}
          onCommentAdded={() => onCommentAdded(post)}
        />
      )}
    </article>
  )
}
