import { useEffect, useState, useCallback } from 'react'
import { useAuth } from '../lib/useAuth'
import { fetchFeed, toggleLike, deletePost } from '../lib/api'
import type { PostWithMeta } from '../types'
import PostCard from '../components/PostCard'

export default function Feed() {
  const { session, profile } = useAuth()
  const [posts, setPosts] = useState<PostWithMeta[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (!session) return
    try {
      setError('')
      const data = await fetchFeed(session.user.id)
      setPosts(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load the feed.')
    } finally {
      setLoading(false)
    }
  }, [session])

  useEffect(() => {
    load()
  }, [load])

  async function handleToggleLike(post: PostWithMeta) {
    if (!session) return
    const optimistic = posts.map((p) =>
      p.id === post.id
        ? { ...p, likedByMe: !p.likedByMe, likeCount: p.likeCount + (p.likedByMe ? -1 : 1) }
        : p,
    )
    setPosts(optimistic)
    try {
      await toggleLike(post.id, session.user.id, post.likedByMe)
    } catch {
      setPosts(posts) // revert on failure
    }
  }

  function handleCommentAdded(post: PostWithMeta) {
    setPosts((prev) => prev.map((p) => (p.id === post.id ? { ...p, commentCount: p.commentCount + 1 } : p)))
  }

  async function handleDelete(post: PostWithMeta) {
    if (!confirm('Delete this photo?')) return
    setPosts((prev) => prev.filter((p) => p.id !== post.id))
    try {
      await deletePost(post)
    } catch {
      load()
    }
  }

  if (loading) return <div className="page-state">Loading feed…</div>
  if (error) return <div className="page-state error-msg">{error}</div>

  if (posts.length === 0) {
    return (
      <div className="page-state">
        <p>No photos yet.</p>
        <p className="muted small">Be the first to post something.</p>
      </div>
    )
  }

  return (
    <div className="feed">
      {posts.map((post) => (
        <PostCard
          key={post.id}
          post={post}
          currentUserId={session?.user.id ?? ''}
          canDelete={post.user_id === session?.user.id || Boolean(profile?.is_admin)}
          onToggleLike={handleToggleLike}
          onDelete={handleDelete}
          onCommentAdded={handleCommentAdded}
        />
      ))}
    </div>
  )
}
