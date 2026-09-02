import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../lib/useAuth'
import { createPost } from '../lib/api'
import { getFilter, previewUrl, renderFilteredImage } from '../lib/filters'
import FilterPicker from '../components/FilterPicker'

export default function NewPost() {
  const { session } = useAuth()
  const navigate = useNavigate()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string>('')
  const [filterId, setFilterId] = useState('original')
  const [caption, setCaption] = useState('')
  const [posting, setPosting] = useState(false)
  const [error, setError] = useState('')

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files?.[0]
    if (!selected) return
    setFile(selected)
    setPreview(previewUrl(selected))
    setFilterId('original')
  }

  async function handlePost() {
    if (!file || !session) return
    setPosting(true)
    setError('')
    try {
      const blob = await renderFilteredImage(file, filterId)
      await createPost(session.user.id, blob, filterId, caption.trim())
      navigate('/')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not post that photo.')
      setPosting(false)
    }
  }

  if (!file) {
    return (
      <div className="new-post-picker">
        <p className="muted">Take a photo or choose one from your library.</p>
        <div className="picker-buttons">
          <label className="button-like">
            Take Photo
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileChange}
              hidden
            />
          </label>
          <label className="button-like secondary">
            Choose from Library
            <input type="file" accept="image/*" onChange={handleFileChange} hidden />
          </label>
        </div>
      </div>
    )
  }

  return (
    <div className="new-post-editor">
      <div className="new-post-preview">
        <img src={preview} alt="Selected" style={{ filter: getFilter(filterId).css }} />
      </div>

      <FilterPicker previewSrc={preview} selected={filterId} onSelect={setFilterId} />

      <input
        className="caption-input"
        placeholder="Add a caption (optional)"
        value={caption}
        onChange={(e) => setCaption(e.target.value)}
        maxLength={280}
      />

      {error && <p className="error-msg">{error}</p>}

      <div className="new-post-actions">
        <button
          className="secondary"
          onClick={() => {
            setFile(null)
            setPreview('')
          }}
          disabled={posting}
        >
          Choose different photo
        </button>
        <button onClick={handlePost} disabled={posting}>
          {posting ? 'Posting…' : 'Post'}
        </button>
      </div>
    </div>
  )
}
