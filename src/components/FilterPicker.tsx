import { FILTERS } from '../lib/filters'

interface Props {
  previewSrc: string
  selected: string
  onSelect: (id: string) => void
}

export default function FilterPicker({ previewSrc, selected, onSelect }: Props) {
  return (
    <div className="filter-strip">
      {FILTERS.map((preset) => (
        <button
          key={preset.id}
          className={`filter-thumb ${selected === preset.id ? 'selected' : ''}`}
          onClick={() => onSelect(preset.id)}
          type="button"
        >
          <img src={previewSrc} alt="" style={{ filter: preset.css }} />
          <span>{preset.label}</span>
        </button>
      ))}
    </div>
  )
}
