import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/useAuth'
import { createPhotoPost, createVideoPost } from '../lib/api'
import {
  previewUrl,
  renderFilteredImage,
  combinedFilterCss,
  DEFAULT_ADJUSTMENTS,
  type Adjustments,
} from '../lib/filters'
import { checkVideo, videoExtension, getVideoPosterDataUrl, MAX_VIDEO_SECONDS } from '../lib/video'
import { createSticker, type StickerInstance } from '../lib/stickers'
import FilterPicker from '../components/FilterPicker'
import AdjustmentSliders from '../components/AdjustmentSliders'
import StickerEditor from '../components/StickerEditor'
import StickerPicker from '../components/StickerPicker'
import type { MediaType } from '../types'

export default function NewPost() {
  const { session } = useAuth()
  const navigate = useNavigate()

  const [mediaType, setMediaType] = useState<MediaType | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string>('')
  const [thumbnail, setThumbnail] = useState<string>('')
  const [filterId, setFilterId] = useState('original')
  const [adjustments, setAdjustments] = useState<Adjustments>(DEFAULT_ADJUSTMENTS)
  const [stickers, setStickers] = useState<StickerInstance[]>([])
  const [caption, setCaption] = useState('')
  const [posting, setPosting] = useState(false)
  const [error, setError] = useState('')
  const [checkingVideo, setCheckingVideo] = useState(false)

  const liveCss = combinedFilterCss(filterId, adjustments)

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
    setAdjustments(DEFAULT_ADJUSTMENTS)
    setStickers([])
    setMediaType(type)
  }

  function reset() {
    setFile(null)
    setPreview('')
    setThumbnail('')
    setStickers([])
    setMediaType(null)
    setError('')
  }

  async function handlePost() {
    if (!file || !session || !mediaType) return
    setPosting(true)
    setError('')
    try {
      if (mediaType === 'photo') {
        const blob = await renderFilteredImage(file, liveCss, stickers)
        await createPhotoPost(session.user.id, blob, liveCss, caption.trim())
      } else {
        await createVideoPost(session.user.id, file, videoExtension(file), liveCss, caption.trim())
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
          <>
            <img src={preview} alt="Selected" style={{ filter: liveCss }} />
            <StickerEditor stickers={stickers} onChange={setStickers} />
          </>
        ) : (
          <video src={preview} style={{ filter: liveCss }} controls loop muted playsInline />
        )}
      </div>

      <FilterPicker
        previewSrc={mediaType === 'video' ? thumbnail : preview}
        selected={filterId}
        onSelect={(id) => {
          setFilterId(id)
          setAdjustments(DEFAULT_ADJUSTMENTS)
        }}
      />

      <AdjustmentSliders value={adjustments} onChange={setAdjustments} />

      {mediaType === 'photo' && (
        <div className="sticker-picker-section">
          <h3>Stickers</h3>
          <p className="muted small">Tap to add, drag to move, use the corner handle to resize.</p>
          <StickerPicker onPick={(emoji) => setStickers((prev) => [...prev, createSticker(emoji)])} />
        </div>
      )}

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
