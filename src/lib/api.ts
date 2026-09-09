import { supabase } from '../supabaseClient'
import type { Comment, Invite, Post, PostWithMeta, Profile } from '../types'

const SIGNED_URL_TTL_SECONDS = 60 * 60 // 1 hour

// Supabase Storage uploads use plain fetch under the hood, which has no
// built-in timeout — on a stalled mobile connection the upload promise can
// hang forever with no error, leaving the UI stuck on "Posting…" with no
// way to retry. Race it against a timeout so it fails instead.
const UPLOAD_TIMEOUT_MS = 3 * 60 * 1000 // 3 minutes

function withTimeout<T>(promise: Promise<T>, ms: number, message: string): Promise<T> {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error(message)), ms)),
  ])
}

export async function fetchFeed(currentUserId: string): Promise<PostWithMeta[]> {
  const { data: posts, error } = await supabase
    .from('posts')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100)
  if (error) throw error
  if (!posts || posts.length === 0) return []

  const userIds = [...new Set(posts.map((p) => p.user_id))]
  const postIds = posts.map((p) => p.id)

  const [{ data: profiles }, { data: likes }, { data: comments }, signedUrls] = await Promise.all([
    supabase.from('profiles').select('*').in('id', userIds),
    supabase.from('likes').select('post_id, user_id').in('post_id', postIds),
    supabase.from('comments').select('post_id').in('post_id', postIds),
    signImagePaths(posts.map((p) => p.image_path)),
  ])

  const profileById = new Map((profiles ?? []).map((p: Profile) => [p.id, p]))
  const urlByPath = new Map(signedUrls)

  return posts.map((post: Post) => {
    const postLikes = (likes ?? []).filter((l) => l.post_id === post.id)
    return {
      ...post,
      author: profileById.get(post.user_id) ?? null,
      likeCount: postLikes.length,
      likedByMe: postLikes.some((l) => l.user_id === currentUserId),
      commentCount: (comments ?? []).filter((c) => c.post_id === post.id).length,
      imageUrl: urlByPath.get(post.image_path) ?? null,
    }
  })
}

async function signImagePaths(paths: string[]): Promise<[string, string][]> {
  const unique = [...new Set(paths)]
  const { data, error } = await supabase.storage
    .from('photos')
    .createSignedUrls(unique, SIGNED_URL_TTL_SECONDS)
  if (error) throw error
  return (data ?? [])
    .filter((d) => d.signedUrl && !d.error)
    .map((d) => [d.path ?? '', d.signedUrl as string])
}

export async function createPhotoPost(userId: string, imageBlob: Blob, filterCss: string, caption: string) {
  const path = `${userId}/${crypto.randomUUID()}.jpg`
  const { error: uploadError } = await withTimeout(
    supabase.storage.from('photos').upload(path, imageBlob, { contentType: 'image/jpeg' }),
    UPLOAD_TIMEOUT_MS,
    'Upload timed out — check your connection and try again.',
  )
  if (uploadError) throw uploadError

  const { error: insertError } = await supabase.from('posts').insert({
    user_id: userId,
    image_path: path,
    filter: filterCss,
    media_type: 'photo',
    caption: caption || null,
  })
  if (insertError) throw insertError
}

export async function createVideoPost(
  userId: string,
  videoFile: File,
  extension: string,
  filterCss: string,
  caption: string,
) {
  const path = `${userId}/${crypto.randomUUID()}.${extension}`
  const { error: uploadError } = await withTimeout(
    supabase.storage.from('photos').upload(path, videoFile, { contentType: videoFile.type || 'video/mp4' }),
    UPLOAD_TIMEOUT_MS,
    'Upload timed out — check your connection and try again.',
  )
  if (uploadError) throw uploadError

  const { error: insertError } = await supabase.from('posts').insert({
    user_id: userId,
    image_path: path,
    filter: filterCss,
    media_type: 'video',
    caption: caption || null,
  })
  if (insertError) throw insertError
}

export async function deletePost(post: Post) {
  const { error: dbError } = await supabase.from('posts').delete().eq('id', post.id)
  if (dbError) throw dbError
  await supabase.storage.from('photos').remove([post.image_path])
}

export async function toggleLike(postId: string, userId: string, currentlyLiked: boolean) {
  if (currentlyLiked) {
    const { error } = await supabase.from('likes').delete().eq('post_id', postId).eq('user_id', userId)
    if (error) throw error
  } else {
    const { error } = await supabase.from('likes').insert({ post_id: postId, user_id: userId })
    if (error) throw error
  }
}

function generateInviteCode(): string {
  return crypto.randomUUID().replace(/-/g, '').slice(0, 12)
}

export async function createInvite(userId: string): Promise<Invite> {
  const code = generateInviteCode()
  const { data, error } = await supabase
    .from('invites')
    .insert({ code, created_by: userId })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function fetchInvites(): Promise<Invite[]> {
  const { data, error } = await supabase
    .from('invites')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data ?? []
}

export function inviteLink(code: string): string {
  return `${window.location.origin}/invite/${code}`
}

export async function fetchProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle()
  if (error) throw error
  return data
}

export async function updateDisplayName(userId: string, displayName: string) {
  const { error } = await supabase
    .from('profiles')
    .update({ display_name: displayName })
    .eq('id', userId)
  if (error) throw error
}

export async function countUserPosts(userId: string): Promise<number> {
  const { count, error } = await supabase
    .from('posts')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
  if (error) throw error
  return count ?? 0
}

export async function fetchUserPosts(userId: string, currentUserId: string): Promise<PostWithMeta[]> {
  const { data: posts, error } = await supabase
    .from('posts')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
  if (error) throw error
  if (!posts || posts.length === 0) return []

  const postIds = posts.map((p) => p.id)
  const [{ data: likes }, { data: comments }, signedUrls] = await Promise.all([
    supabase.from('likes').select('post_id, user_id').in('post_id', postIds),
    supabase.from('comments').select('post_id').in('post_id', postIds),
    signImagePaths(posts.map((p) => p.image_path)),
  ])
  const urlByPath = new Map(signedUrls)

  return posts.map((post: Post) => {
    const postLikes = (likes ?? []).filter((l) => l.post_id === post.id)
    return {
      ...post,
      author: null,
      likeCount: postLikes.length,
      likedByMe: postLikes.some((l) => l.user_id === currentUserId),
      commentCount: (comments ?? []).filter((c) => c.post_id === post.id).length,
      imageUrl: urlByPath.get(post.image_path) ?? null,
    }
  })
}

export async function fetchComments(postId: string): Promise<Comment[]> {
  const { data: comments, error } = await supabase
    .from('comments')
    .select('*')
    .eq('post_id', postId)
    .order('created_at', { ascending: true })
  if (error) throw error
  if (!comments || comments.length === 0) return []

  const userIds = [...new Set(comments.map((c) => c.user_id))]
  const { data: profiles } = await supabase.from('profiles').select('*').in('id', userIds)
  const profileById = new Map((profiles ?? []).map((p: Profile) => [p.id, p]))

  return comments.map((comment) => ({
    ...comment,
    author: profileById.get(comment.user_id) ?? null,
  }))
}

export async function addComment(postId: string, userId: string, body: string): Promise<Comment> {
  const { data, error } = await supabase
    .from('comments')
    .insert({ post_id: postId, user_id: userId, body })
    .select('*')
    .single()
  if (error) throw error
  const { data: author } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle()
  return { ...data, author: author ?? null }
}

export async function countUserLikes(userId: string): Promise<number> {
  const { data: posts, error: postsError } = await supabase.from('posts').select('id').eq('user_id', userId)
  if (postsError) throw postsError
  const postIds = (posts ?? []).map((p) => p.id)
  if (postIds.length === 0) return 0

  const { count, error } = await supabase
    .from('likes')
    .select('post_id', { count: 'exact', head: true })
    .in('post_id', postIds)
  if (error) throw error
  return count ?? 0
}
