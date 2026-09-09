export interface StickerInstance {
  id: string
  emoji: string
  xPct: number // 0..1, position within the image
  yPct: number // 0..1
  sizePct: number // font size as a fraction of image width
}

export const STICKER_EMOJIS = [
  '😂', '🤪', '😜', '🥸', '🤡', '👻', '💀', '😎',
  '🥳', '😱', '🕶️', '👑', '🎩', '🌟', '💖', '🔥',
  '✨', '🎉', '👀', '💯',
]

const DEFAULT_SIZE_PCT = 0.18

export function createSticker(emoji: string): StickerInstance {
  return { id: crypto.randomUUID(), emoji, xPct: 0.5, yPct: 0.5, sizePct: DEFAULT_SIZE_PCT }
}

/** Bakes stickers onto the canvas in full color, ignoring any active photo filter. */
export function drawStickers(
  ctx: CanvasRenderingContext2D,
  stickers: StickerInstance[],
  width: number,
  height: number,
) {
  if (stickers.length === 0) return
  ctx.save()
  ctx.filter = 'none'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (const sticker of stickers) {
    ctx.font = `${Math.round(sticker.sizePct * width)}px sans-serif`
    ctx.fillText(sticker.emoji, sticker.xPct * width, sticker.yPct * height)
  }
  ctx.restore()
}
