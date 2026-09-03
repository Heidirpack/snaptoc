import { useEffect, useState, type FormEvent } from 'react'
import { useParams } from 'react-router-dom'
import { useAuth } from '../lib/useAuth'
import { supabase } from '../supabaseClient'
import { fetchProfile, updateDisplayName, countUserLikes, fetchUserPosts } from '../lib/api'
import type { Profile as ProfileType, Post } from '../types'
import { getFilter } from '../lib/filters'

export default function Profile() {
  const { userId } = useParams<{ userId?: string }>()
  const { session, refreshProfile } = useAuth()
  const targetId = userId ?? session?.user.id
  const isSelf = !userId || userId === session?.user.id

  const [profile, setProfile] = useState<ProfileType | null>(null)
  const [posts, setPosts] = useState<(Post & { imageUrl: string | null })[]>([])
  const [likeCount, setLikeCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [name, setName] = useState('')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    let cancelled = false
    async function load() {
      if (!targetId) return
      setLoading(true)
      setError('')
      try {
        const [p, userPosts, likes] = await Promise.all([
          fetchProfile(targetId),
          fetchUserPosts(targetId),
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
  }, [targetId])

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
          {posts.map((post) => (
            <div key={post.id} className="profile-grid-item">
              {!post.imageUrl ? (
                <div className="post-image-fallback">Media unavailable</div>
              ) : post.media_type === 'video' ? (
                <video src={post.imageUrl} style={{ filter: getFilter(post.filter).css }} muted playsInline preload="metadata" />
              ) : (
                <img src={post.imageUrl} alt={post.caption ?? 'Photo'} loading="lazy" />
              )}
              {post.media_type === 'video' && <span className="profile-grid-video-icon">▶</span>}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
