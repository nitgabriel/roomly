import type { MemberResponse } from '../api/households'

interface Props {
  members: MemberResponse[]
  value: Record<string, number>
  onChange: (v: Record<string, number>) => void
}

export default function PercentageEditor({ members, value, onChange }: Props) {
  const total = members.reduce((sum, m) => sum + (value[m.id] ?? 0), 0)
  const isValid = Math.abs(total - 100) < 0.01

  const set = (id: string, raw: string) => {
    const parsed = parseFloat(raw)
    onChange({ ...value, [id]: isNaN(parsed) ? 0 : parsed })
  }

  return (
    <div className="space-y-3">
      {members.map(m => (
        <div key={m.id} className="flex items-center gap-3">
          <span className="flex-1 text-sm font-body text-ink truncate">{m.name}</span>
          <div className="relative w-28">
            <input
              type="number"
              min="0"
              max="100"
              step="0.01"
              value={value[m.id] ?? ''}
              onChange={e => set(m.id, e.target.value)}
              placeholder="0"
              className="input-style font-mono pr-7 text-right"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted text-sm">%</span>
          </div>
        </div>
      ))}
      <p className={`text-xs font-body text-right ${isValid ? 'text-ink-muted' : 'text-red-400'}`}>
        Total: {total.toFixed(2)} / 100
      </p>
    </div>
  )
}
