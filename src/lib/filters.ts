import { drawStickers, type StickerInstance } from './stickers'

export interface FilterPreset {
  id: string
  label: string
  css: string
}

// Named presets, each a tasteful combination of CSS filter functions.
// Hue-rotate is kept small everywhere — large rotations make skin tones
// look broken rather than "cool".
export const FILTERS: FilterPreset[] = [
  { id: 'original', label: 'Original', css: 'none' },
  { id: 'noir', label: 'Noir', css: 'grayscale(1) contrast(1.2) brightness(0.95)' },
  { id: 'vintage', label: 'Vintage', css: 'sepia(0.45) saturate(1.2) contrast(0.9) brightness(1.05)' },
  {
    id: 'golden',
    label: 'Golden Hour',
    css: 'sepia(0.3) saturate(1.4) brightness(1.1) contrast(1.05) hue-rotate(-5deg)',
  },
  { id: 'arctic', label: 'Arctic', css: 'saturate(1.1) hue-rotate(-8deg) brightness(1.05) contrast(1.08)' },
  { id: 'fade', label: 'Fade', css: 'contrast(0.8) brightness(1.15) saturate(0.7)' },
  { id: 'vivid', label: 'Vivid Pop', css: 'contrast(1.3) saturate(1.6) brightness(1.02)' },
  { id: 'moody', label: 'Moody', css: 'contrast(1.15) saturate(0.75) brightness(0.9) sepia(0.1)' },
  { id: 'dreamy', label: 'Dreamy', css: 'brightness(1.15) contrast(0.85) saturate(1.15) blur(0.4px)' },
  { id: 'electric', label: 'Electric', css: 'saturate(1.9) contrast(1.2) hue-rotate(12deg)' },
  { id: 'rose', label: 'Rose', css: 'sepia(0.2) saturate(1.3) hue-rotate(-12deg) brightness(1.05)' },
]

export function getFilter(id: string): FilterPreset {
  return FILTERS.find((f) => f.id === id) ?? FILTERS[0]
}

export interface Adjustments {
  brightness: number // -50..50
  contrast: number // -50..50
  saturation: number // -50..50
}

export const DEFAULT_ADJUSTMENTS: Adjustments = { brightness: 0, contrast: 0, saturation: 0 }

function adjustmentsCss(adjustments: Adjustments): string {
  const { brightness, contrast, saturation } = adjustments
  if (!brightness && !contrast && !saturation) return ''
  return `brightness(${1 + brightness / 100}) contrast(${1 + contrast / 100}) saturate(${1 + saturation / 100})`
}

/** The final CSS `filter` value for a preset + fine-tune sliders combined. */
export function combinedFilterCss(presetId: string, adjustments: Adjustments): string {
  const preset = getFilter(presetId).css
  const extra = adjustmentsCss(adjustments)
  if (!extra) return preset
  return preset === 'none' ? extra : `${preset} ${extra}`
}

/**
 * posts.filter historically stored a preset id (e.g. "mono") looked up via
 * getFilter(). It now stores the fully-combined CSS filter string directly
 * (preset + slider adjustments baked together) so video playback doesn't
 * need to separately track adjustments. This resolves either shape: a raw
 * CSS filter string is used as-is, anything else falls back to the legacy
 * id lookup so old posts keep working.
 */
export function resolveFilterCss(value: string): string {
  return value.includes('(') || value === 'none' ? value : getFilter(value).css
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
 * Downscales (if needed) and bakes the chosen filter CSS — plus any placed
 * stickers — into the image pixels, so everyone sees the same result
 * regardless of their own browser. `filterCss` should be a raw CSS filter
 * value (see combinedFilterCss).
 */
export async function renderFilteredImage(
  file: File,
  filterCss: string,
  stickers: StickerInstance[] = [],
): Promise<Blob> {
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

  ctx.filter = filterCss
  ctx.drawImage(img, 0, 0, width, height)
  drawStickers(ctx, stickers, width, height)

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
