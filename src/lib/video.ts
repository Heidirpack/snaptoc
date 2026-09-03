// Supabase's free-tier Storage plan has a hard 50MB-per-file upload limit
// (not just a soft default) — there's no way to raise it without upgrading
// to a paid plan, so we enforce it client-side with a clear message instead
// of letting the upload fail with a cryptic error.
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024
export const MAX_VIDEO_SECONDS = 120

export interface VideoCheck {
  ok: boolean
  error?: string
  durationSeconds?: number
}

function getVideoDuration(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const video = document.createElement('video')
    video.preload = 'metadata'
    video.onloadedmetadata = () => {
      URL.revokeObjectURL(url)
      resolve(video.duration)
    }
    video.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Could not read that video file.'))
    }
    video.src = url
  })
}

export async function checkVideo(file: File): Promise<VideoCheck> {
  if (file.size > MAX_VIDEO_BYTES) {
    return {
      ok: false,
      error: `That video is ${(file.size / (1024 * 1024)).toFixed(0)}MB — videos need to be under ${
        MAX_VIDEO_BYTES / (1024 * 1024)
      }MB. Try a shorter clip or a lower-quality recording.`,
    }
  }

  try {
    const durationSeconds = await getVideoDuration(file)
    if (durationSeconds > MAX_VIDEO_SECONDS) {
      return {
        ok: false,
        error: `That video is ${Math.round(durationSeconds)}s — please keep clips under ${MAX_VIDEO_SECONDS}s.`,
        durationSeconds,
      }
    }
    return { ok: true, durationSeconds }
  } catch {
    // If we can't read duration (some formats/browsers), fall back to the
    // size check alone rather than blocking the post.
    return { ok: true }
  }
}

const EXTENSION_BY_MIME: Record<string, string> = {
  'video/mp4': 'mp4',
  'video/quicktime': 'mov',
  'video/webm': 'webm',
  'video/3gpp': '3gp',
}

export function videoExtension(file: File): string {
  return EXTENSION_BY_MIME[file.type] ?? file.name.split('.').pop() ?? 'mp4'
}

/** A still frame from the video, used as the thumbnail in the filter picker. */
export function getVideoPosterDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const video = document.createElement('video')
    video.preload = 'auto'
    video.muted = true
    video.playsInline = true
    video.src = url

    const cleanup = () => URL.revokeObjectURL(url)

    video.onloadeddata = () => {
      video.currentTime = Math.min(0.1, video.duration / 2)
    }
    video.onseeked = () => {
      const canvas = document.createElement('canvas')
      canvas.width = video.videoWidth
      canvas.height = video.videoHeight
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        cleanup()
        reject(new Error('Canvas is not supported on this device.'))
        return
      }
      ctx.drawImage(video, 0, 0)
      cleanup()
      resolve(canvas.toDataURL('image/jpeg', 0.8))
    }
    video.onerror = () => {
      cleanup()
      reject(new Error('Could not read that video file.'))
    }
  })
}
