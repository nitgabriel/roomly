interface Props {
  value: string
  onChange: (mode: string) => void
}

const modes = [
  { value: 'EQUAL', label: 'Equal', desc: 'Split evenly between all members' },
  { value: 'PERCENTAGE', label: 'Percentage', desc: 'Each member pays a custom %' },
  { value: 'INCOME_RATIO', label: 'By income', desc: 'Split proportional to monthly income' },
]

export default function SplitModeSelector({ value, onChange }: Props) {
  return (
    <div className="space-y-2">
      {modes.map(mode => (
        <button
          key={mode.value}
          type="button"
          onClick={() => onChange(mode.value)}
          className={`w-full flex items-center gap-3 p-3 rounded-lg border transition-all text-left ${
            value === mode.value
              ? 'border-gold bg-gold/5 shadow-gold-sm'
              : 'border-bg-border bg-bg-elevated hover:border-ink-faint'
          }`}
        >
          <span className={`w-4 h-4 rounded-full border-2 shrink-0 transition-colors ${
            value === mode.value ? 'border-gold bg-gold' : 'border-ink-faint'
          }`} />
          <div>
            <p className={`text-sm font-body font-medium ${value === mode.value ? 'text-gold' : 'text-ink'}`}>
              {mode.label}
            </p>
            <p className="text-xs text-ink-muted font-body">{mode.desc}</p>
          </div>
        </button>
      ))}
    </div>
  )
}
