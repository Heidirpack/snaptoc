import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import type { StickerInstance } from '../lib/stickers'

interface Props {
  stickers: StickerInstance[]
  onChange: (stickers: StickerInstance[]) => void
}

type DragMode = 'move' | 'resize'

export default function StickerEditor({ stickers, onChange }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [containerWidth, setContainerWidth] = useState(320)
  const dragState = useRef<{ id: string; mode: DragMode } | null>(null)

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => setContainerWidth(entry.contentRect.width))
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  function updateSticker(id: string, patch: Partial<StickerInstance>) {
    onChange(stickers.map((s) => (s.id === id ? { ...s, ...patch } : s)))
  }

  function startDrag(e: ReactPointerEvent, id: string, mode: DragMode) {
    e.stopPropagation()
    ;(e.target as Element).setPointerCapture(e.pointerId)
    dragState.current = { id, mode }
    setSelectedId(id)
  }

  function handlePointerMove(e: ReactPointerEvent) {
    const drag = dragState.current
    const rect = containerRef.current?.getBoundingClientRect()
    if (!drag || !rect) return
    const sticker = stickers.find((s) => s.id === drag.id)
    if (!sticker) return

    if (drag.mode === 'move') {
      const xPct = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width))
      const yPct = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height))
      updateSticker(drag.id, { xPct, yPct })
    } else {
      const cx = rect.left + sticker.xPct * rect.width
      const cy = rect.top + sticker.yPct * rect.height
      const dist = Math.hypot(e.clientX - cx, e.clientY - cy)
      const sizePct = Math.min(0.45, Math.max(0.05, (dist * 2) / rect.width))
      updateSticker(drag.id, { sizePct })
    }
  }

  function endDrag() {
    dragState.current = null
  }

  return (
    <div
      ref={containerRef}
      className="sticker-layer"
      onPointerMove={handlePointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onPointerDown={() => setSelectedId(null)}
    >
      {stickers.map((sticker) => {
        return (
          <div
            key={sticker.id}
            className={`sticker ${selectedId === sticker.id ? 'selected' : ''}`}
            style={{
              left: `${sticker.xPct * 100}%`,
              top: `${sticker.yPct * 100}%`,
              fontSize: containerWidth * sticker.sizePct,
            }}
            onPointerDown={(e) => startDrag(e, sticker.id, 'move')}
          >
            {sticker.emoji}
            {selectedId === sticker.id && (
              <>
                <button
                  type="button"
                  className="sticker-delete"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation()
                    onChange(stickers.filter((s) => s.id !== sticker.id))
                    setSelectedId(null)
                  }}
                  aria-label="Remove sticker"
                >
                  ✕
                </button>
                <div
                  className="sticker-resize-handle"
                  onPointerDown={(e) => startDrag(e, sticker.id, 'resize')}
                />
              </>
            )}
          </div>
        )
      })}
    </div>
  )
}
