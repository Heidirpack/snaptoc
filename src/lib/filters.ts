export interface FilterPreset {
  id: string
  label: string
  css: string
}

export const FILTERS: FilterPreset[] = [
  { id: 'original', label: 'Original', css: 'none' },
  { id: 'mono', label: 'B&W', css: 'grayscale(1) contrast(1.05)' },
  { id: 'vintage', label: 'Vintage', css: 'sepia(0.45) saturate(1.2) contrast(0.9) brightness(1.05)' },
  { id: 'warm', label: 'Warm', css: 'saturate(1.3) sepia(0.15) brightness(1.05)' },
  { id: 'cool', label: 'Cool', css: 'saturate(1.1) hue-rotate(-8deg) brightness(1.03) contrast(1.05)' },
  { id: 'fade', label: 'Fade', css: 'contrast(0.85) brightness(1.1) saturate(0.85)' },
  { id: 'vivid', label: 'Vivid', css: 'contrast(1.25) saturate(1.4)' },
]

export function getFilter(id: string): FilterPreset {
  return FILTERS.find((f) => f.id === id) ?? FILTERS[0]
}

const MAX_DIMENSION = 1600

/** Loads an image file into an HTMLImageElement. */
function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = (err) => {
      URL.revokeObjectURL(url)
      reject(err)
    }
    img.src = url
  })
}

/**
 * Downscales (if needed) and bakes the chosen filter into the image pixels,
 * so everyone sees the same filtered photo regardless of their own browser.
 */
export async function renderFilteredImage(file: File, filterId: string): Promise<Blob> {
  const img = await loadImage(file)

  let { naturalWidth: width, naturalHeight: height } = img
  if (Math.max(width, height) > MAX_DIMENSION) {
    const scale = MAX_DIMENSION / Math.max(width, height)
    width = Math.round(width * scale)
    height = Math.round(height * scale)
  }

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas is not supported on this device.')

  ctx.filter = getFilter(filterId).css
  ctx.drawImage(img, 0, 0, width, height)

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Could not export image.'))),
      'image/jpeg',
      0.9,
    )
  })
}

/** Quick object URL preview (unfiltered) used while picking a filter. */
export function previewUrl(file: File): string {
  return URL.createObjectURL(file)
}
