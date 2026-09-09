import { STICKER_EMOJIS } from '../lib/stickers'

interface Props {
  onPick: (emoji: string) => void
}

export default function StickerPicker({ onPick }: Props) {
  return (
    <div className="sticker-picker">
      {STICKER_EMOJIS.map((emoji) => (
        <button key={emoji} type="button" onClick={() => onPick(emoji)} aria-label={`Add ${emoji} sticker`}>
          {emoji}
        </button>
      ))}
    </div>
  )
}
