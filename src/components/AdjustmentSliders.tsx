import type { Adjustments } from '../lib/filters'

interface Props {
  value: Adjustments
  onChange: (value: Adjustments) => void
}

const SLIDERS: { key: keyof Adjustments; label: string }[] = [
  { key: 'brightness', label: 'Brightness' },
  { key: 'contrast', label: 'Contrast' },
  { key: 'saturation', label: 'Saturation' },
]

export default function AdjustmentSliders({ value, onChange }: Props) {
  return (
    <div className="adjustment-sliders">
      {SLIDERS.map(({ key, label }) => (
        <label key={key} className="adjustment-row">
          <span className="adjustment-label">
            {label}
            <span className="muted small">{value[key] > 0 ? `+${value[key]}` : value[key]}</span>
          </span>
          <input
            type="range"
            min={-50}
            max={50}
            step={1}
            value={value[key]}
            onChange={(e) => onChange({ ...value, [key]: Number(e.target.value) })}
          />
        </label>
      ))}
    </div>
  )
}
