import { useEffect, useState, type FormEvent } from 'react'
import { useParams } from 'react-router-dom'
import { useAuth } from '../lib/useAuth'
import { supabase } from '../supabaseClient'
import { fetchProfile, updateDisplayName, countUserLikes, fetchUserPosts, toggleLike, deletePost } from '../lib/api'
import type { Profile as ProfileType, PostWithMeta } from '../types'
import { resolveFilterCss } from '../lib/filters'
import CommentsSheet from '../components/CommentsSheet'
import TrashIcon from '../components/TrashIcon'

export default function Profile() {
  const { userId } = useParams<{ userId?: string }>()
  const { session, profile: viewerProfile, refreshProfile } = useAuth()
  const targetId = userId ?? session?.user.id
  const isSelf = !userId || userId === session?.user.id

  const [profile, setProfile] = useState<ProfileType | null>(null)
  const [posts, setPosts] = useState<PostWithMeta[]>([])
  const [likeCount, setLikeCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [name, setName] = useState('')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  const [commentsOpen, setCommentsOpen] = useState(false)

  useEffect(() => {
    if (activeIndex === null) return
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setActiveIndex(null)
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [activeIndex])

  useEffect(() => {
    let cancelled = false
    async function load() {
      if (!targetId || !session) return
      setLoading(true)
      setError('')
      try {
        const [p, userPosts, likes] = await Promise.all([
          fetchProfile(targetId),
          fetchUserPosts(targetId, session.user.id),
          countUserLikes(targetId),
        ])
        if (cancelled) return
        setProfile(p)
        setName(p?.display_name ?? '')
        setPosts(userPosts)
        setLikeCount(likes)
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Could not load this profile.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [targetId, session])

  async function handleToggleLike(post: PostWithMeta) {
    if (!session) return
    const optimistic = posts.map((p) =>
      p.id === post.id
        ? { ...p, likedByMe: !p.likedByMe, likeCount: p.likeCount + (p.likedByMe ? -1 : 1) }
        : p,
    )
    setPosts(optimistic)
    setLikeCount((c) => c + (post.likedByMe ? -1 : 1))
    try {
      await toggleLike(post.id, session.user.id, post.likedByMe)
    } catch {
      setPosts(posts)
      setLikeCount((c) => c + (post.likedByMe ? 1 : -1))
    }
  }

  function handleCommentAdded(post: PostWithMeta) {
    setPosts((prev) => prev.map((p) => (p.id === post.id ? { ...p, commentCount: p.commentCount + 1 } : p)))
  }

  async function handleDelete(post: PostWithMeta) {
    if (!confirm(post.media_type === 'video' ? 'Delete this video?' : 'Delete this photo?')) return
    setActiveIndex(null)
    setCommentsOpen(false)
    setPosts((prev) => prev.filter((p) => p.id !== post.id))
    setLikeCount((c) => c - post.likeCount)
    try {
      await deletePost(post)
    } catch {
      setPosts((prev) => [...prev, post].sort((a, b) => b.created_at.localeCompare(a.created_at)))
      setLikeCount((c) => c + post.likeCount)
    }
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault()
    if (!targetId || !name.trim()) return
    setSaving(true)
    setSaved(false)
    try {
      await updateDisplayName(targetId, name.trim())
      setProfile((p) => (p ? { ...p, display_name: name.trim() } : p))
      await refreshProfile()
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save your name.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="page-state">Loading…</div>
  if (error) return <div className="page-state error-msg">{error}</div>
  if (!profile) return <div className="page-state">Profile not found.</div>

  return (
    <div className="profile-page">
      <div className="profile-header">
        <div className="avatar profile-avatar" aria-hidden>
          {profile.display_name.slice(0, 1).toUpperCase()}
        </div>
        {!isSelf && <h1>{profile.display_name}</h1>}
      </div>

      <div className="profile-stats">
        <div>
          <div className="profile-stat-value">{posts.length}</div>
          <div className="muted small">{posts.length === 1 ? 'post' : 'posts'}</div>
        </div>
        <div>
          <div className="profile-stat-value">{likeCount}</div>
          <div className="muted small">{likeCount === 1 ? 'like' : 'likes'}</div>
        </div>
      </div>

      {isSelf && (
        <>
          <form onSubmit={handleSave} className="profile-name-form">
            <label className="muted small" htmlFor="displayName">
              Display name
            </label>
            <input
              id="displayName"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={40}
              required
            />
            <button type="submit" disabled={saving || name.trim() === profile.display_name}>
              {saving ? 'Saving…' : saved ? 'Saved!' : 'Save'}
            </button>
          </form>

          <button className="secondary sign-out-btn" onClick={() => supabase.auth.signOut()}>
            Sign out
          </button>
        </>
      )}

      {posts.length > 0 && (
        <div className="profile-grid">
          {posts.map((post, index) => (
            <button
              key={post.id}
              className="profile-grid-item"
              onClick={() => {
                setActiveIndex(index)
                setCommentsOpen(false)
              }}
              aria-label={post.media_type === 'video' ? 'Open video' : 'Open photo'}
            >
              {!post.imageUrl ? (
                <div className="post-image-fallback">Media unavailable</div>
              ) : post.media_type === 'video' ? (
                <video src={post.imageUrl} style={{ filter: resolveFilterCss(post.filter) }} muted playsInline preload="metadata" />
              ) : (
                <img src={post.imageUrl} alt={post.caption ?? 'Photo'} loading="lazy" />
              )}
              {post.media_type === 'video' && <span className="profile-grid-video-icon">▶</span>}
              {post.likeCount > 0 && (
                <span className="profile-grid-like-count">♥ {post.likeCount}</span>
              )}
            </button>
          ))}
        </div>
      )}

      {activeIndex !== null && posts[activeIndex] && (
        <div
          className="profile-lightbox"
          onClick={() => {
            setActiveIndex(null)
            setCommentsOpen(false)
          }}
        >
          <button
            className="profile-lightbox-close"
            onClick={() => {
              setActiveIndex(null)
              setCommentsOpen(false)
            }}
            aria-label="Close"
          >
            ✕
          </button>
          {(posts[activeIndex].user_id === session?.user.id || Boolean(viewerProfile?.is_admin)) && (
            <button
              className="delete-btn profile-lightbox-delete"
              onClick={(e) => {
                e.stopPropagation()
                handleDelete(posts[activeIndex])
              }}
              aria-label="Delete post"
            >
              <TrashIcon />
            </button>
          )}
          <div className="profile-lightbox-media" onClick={(e) => e.stopPropagation()}>
            {posts[activeIndex].imageUrl && posts[activeIndex].media_type === 'video' ? (
              <video
                src={posts[activeIndex].imageUrl!}
                style={{ filter: resolveFilterCss(posts[activeIndex].filter) }}
                controls
                autoPlay
                playsInline
              />
            ) : posts[activeIndex].imageUrl ? (
              // Photos already have their filter baked into the pixels at
              // upload time — no style filter here, or it'd apply twice.
              <img src={posts[activeIndex].imageUrl!} alt={posts[activeIndex].caption ?? 'Photo'} />
            ) : (
              <div className="post-image-fallback">Media unavailable</div>
            )}
          </div>

          <div className="post-actions profile-lightbox-actions" onClick={(e) => e.stopPropagation()}>
            <button
              className={`like-btn ${posts[activeIndex].likedByMe ? 'liked' : ''}`}
              onClick={() => handleToggleLike(posts[activeIndex])}
              aria-pressed={posts[activeIndex].likedByMe}
            >
              {posts[activeIndex].likedByMe ? '♥' : '♡'}
            </button>
            {posts[activeIndex].likeCount > 0 && (
              <span className="like-count">{posts[activeIndex].likeCount}</span>
            )}

            <button className="comment-btn" onClick={() => setCommentsOpen(true)} aria-label="View comments">
              💬
            </button>
            {posts[activeIndex].commentCount > 0 && (
              <span className="like-count">{posts[activeIndex].commentCount}</span>
            )}
          </div>

          {commentsOpen && session && (
            <div onClick={(e) => e.stopPropagation()}>
              <CommentsSheet
                postId={posts[activeIndex].id}
                currentUserId={session.user.id}
                onClose={() => setCommentsOpen(false)}
                onCommentAdded={() => handleCommentAdded(posts[activeIndex])}
              />
            </div>
          )}
        </div>
      )}
    </div>
  )
}
