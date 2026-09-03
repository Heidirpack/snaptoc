import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/useAuth'
import { createPhotoPost, createVideoPost } from '../lib/api'
import { getFilter, previewUrl, renderFilteredImage } from '../lib/filters'
import { checkVideo, videoExtension, getVideoPosterDataUrl, MAX_VIDEO_SECONDS } from '../lib/video'
import FilterPicker from '../components/FilterPicker'
import type { MediaType } from '../types'

export default function NewPost() {
  const { session } = useAuth()
  const navigate = useNavigate()

  const [mediaType, setMediaType] = useState<MediaType | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string>('')
  const [thumbnail, setThumbnail] = useState<string>('')
  const [filterId, setFilterId] = useState('original')
  const [caption, setCaption] = useState('')
  const [posting, setPosting] = useState(false)
  const [error, setError] = useState('')
  const [checkingVideo, setCheckingVideo] = useState(false)

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>, type: MediaType) {
    const selected = e.target.files?.[0]
    if (!selected) return
    e.target.value = ''

    if (type === 'video') {
      setCheckingVideo(true)
      setError('')
      const result = await checkVideo(selected)
      if (!result.ok) {
        setCheckingVideo(false)
        setError(result.error ?? 'That video could not be used.')
        return
      }
      try {
        setThumbnail(await getVideoPosterDataUrl(selected))
      } catch {
        setThumbnail('')
      }
      setCheckingVideo(false)
    }

    setFile(selected)
    setPreview(previewUrl(selected))
    setFilterId('original')
    setMediaType(type)
  }

  function reset() {
    setFile(null)
    setPreview('')
    setThumbnail('')
    setMediaType(null)
    setError('')
  }

  async function handlePost() {
    if (!file || !session || !mediaType) return
    setPosting(true)
    setError('')
    try {
      if (mediaType === 'photo') {
        const blob = await renderFilteredImage(file, filterId)
        await createPhotoPost(session.user.id, blob, filterId, caption.trim())
      } else {
        await createVideoPost(session.user.id, file, videoExtension(file), filterId, caption.trim())
      }
      navigate('/')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not post that.')
      setPosting(false)
    }
  }

  if (!file || !mediaType) {
    return (
      <div className="new-post-picker">
        <p className="muted">Take a photo, record a video, or choose one from your library.</p>
        {error && <p className="error-msg">{error}</p>}
        {checkingVideo && <p className="muted">Checking video…</p>}

        <div className="picker-section">
          <h3>Photo</h3>
          <div className="picker-buttons">
            <label className="button-like">
              Take Photo
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={(e) => handleFileChange(e, 'photo')}
                hidden
              />
            </label>
            <label className="button-like secondary">
              Choose from Library
              <input type="file" accept="image/*" onChange={(e) => handleFileChange(e, 'photo')} hidden />
            </label>
          </div>
        </div>

        <div className="picker-section">
          <h3>Video</h3>
          <p className="muted small">Up to {MAX_VIDEO_SECONDS}s, under 50MB.</p>
          <div className="picker-buttons">
            <label className="button-like">
              Record Video
              <input
                type="file"
                accept="video/*"
                capture="environment"
                onChange={(e) => handleFileChange(e, 'video')}
                hidden
              />
            </label>
            <label className="button-like secondary">
              Choose from Library
              <input type="file" accept="video/*" onChange={(e) => handleFileChange(e, 'video')} hidden />
            </label>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="new-post-editor">
      <div className="new-post-preview">
        {mediaType === 'photo' ? (
          <img src={preview} alt="Selected" style={{ filter: getFilter(filterId).css }} />
        ) : (
          <video src={preview} style={{ filter: getFilter(filterId).css }} controls loop muted playsInline />
        )}
      </div>

      <FilterPicker
        previewSrc={mediaType === 'video' ? thumbnail : preview}
        selected={filterId}
        onSelect={setFilterId}
      />

      <input
        className="caption-input"
        placeholder="Add a caption (optional)"
        value={caption}
        onChange={(e) => setCaption(e.target.value)}
        maxLength={280}
      />

      {error && <p className="error-msg">{error}</p>}

      <div className="new-post-actions">
        <button className="secondary" onClick={reset} disabled={posting}>
          Choose different {mediaType}
        </button>
        <button onClick={handlePost} disabled={posting}>
          {posting ? 'Posting…' : 'Post'}
        </button>
      </div>
    </div>
  )
}
