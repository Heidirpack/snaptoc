export interface Profile {
  id: string
  display_name: string
  is_admin: boolean
  created_at: string
}

export interface Post {
  id: string
  user_id: string
  image_path: string
  filter: string
  caption: string | null
  created_at: string
}

export interface PostWithMeta extends Post {
  author: Profile | null
  likeCount: number
  likedByMe: boolean
  imageUrl: string | null
}

export interface Invite {
  id: string
  code: string
  created_by: string
  invited_email: string | null
  used_by: string | null
  used_at: string | null
  expires_at: string
  created_at: string
}
