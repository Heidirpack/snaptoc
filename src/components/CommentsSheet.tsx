import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import type { Comment } from '../types'
import { fetchComments, addComment } from '../lib/api'
import { timeAgo } from '../lib/format'

interface Props {
  postId: string
  currentUserId: string
  onClose: () => void
  onCommentAdded: () => void
}

export default function CommentsSheet({ postId, currentUserId, onClose, onCommentAdded }: Props) {
  const [comments, setComments] = useState<Comment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [body, setBody] = useState('')
  const [posting, setPosting] = useState(false)

  useEffect(() => {
    let cancelled = false
    fetchComments(postId)
      .then((data) => {
        if (!cancelled) setComments(data)
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Could not load comments.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [postId])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const trimmed = body.trim()
    if (!trimmed) return
    setPosting(true)
    setError('')
    try {
      const comment = await addComment(postId, currentUserId, trimmed)
      setComments((prev) => [...prev, comment])
      setBody('')
      onCommentAdded()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not post your comment.')
    } finally {
      setPosting(false)
    }
  }

  return (
    <div className="comments-sheet-backdrop" onClick={onClose}>
      <div className="comments-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="comments-sheet-header">
          <span>Comments</span>
          <button className="comments-sheet-close" onClick={onClose} aria-label="Close comments">
            ✕
          </button>
        </div>

        <div className="comments-sheet-list">
          {loading && <p className="muted small">Loading comments…</p>}
          {!loading && error && <p className="error-msg small">{error}</p>}
          {!loading && !error && comments.length === 0 && (
            <p className="muted small">No comments yet. Be the first to say something.</p>
          )}
          {comments.map((comment) => (
            <div key={comment.id} className="comment-row">
              <Link to={`/profile/${comment.user_id}`} className="avatar comment-avatar" aria-hidden>
                {(comment.author?.display_name ?? '?').slice(0, 1).toUpperCase()}
              </Link>
              <div className="comment-body">
                <div>
                  <Link to={`/profile/${comment.user_id}`} className="comment-author">
                    {comment.author?.display_name ?? 'Unknown'}
                  </Link>{' '}
                  <span className="comment-text">{comment.body}</span>
                </div>
                <div className="muted small comment-time">{timeAgo(comment.created_at)}</div>
              </div>
            </div>
          ))}
        </div>

        <form className="comments-sheet-form" onSubmit={handleSubmit}>
          <input
            type="text"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Add a comment…"
            maxLength={500}
          />
          <button type="submit" disabled={posting || !body.trim()}>
            Post
          </button>
        </form>
      </div>
    </div>
  )
}
