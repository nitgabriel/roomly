import { useEffect, useState } from 'react'

interface Props {
  message: string
  onConfirm: () => void
  onCancel: () => void
}

export default function ConfirmModal({ message, onConfirm, onCancel }: Props) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 10)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onCancel() }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [onCancel])

  return (
    <div
      className={`fixed inset-0 flex items-center justify-center z-50 transition-all duration-200 ${visible ? 'bg-black/60 backdrop-blur-sm' : 'bg-transparent'}`}
      onClick={e => { if (e.target === e.currentTarget) onCancel() }}
    >
      <div className={`bg-bg-surface border border-bg-border rounded-2xl p-6 max-w-sm w-full mx-4 shadow-surface relative
        transition-all duration-200 ease-out
        ${visible ? 'scale-100 opacity-100 translate-y-0' : 'scale-95 opacity-0 translate-y-2'}`}>

        {/* Close button */}
        <button
          onClick={onCancel}
          className="absolute top-4 right-4 w-7 h-7 flex items-center justify-center rounded-lg text-ink-muted hover:text-ink hover:bg-bg-elevated transition-colors text-lg leading-none"
          aria-label="Close"
        >
          ×
        </button>

        {/* Warning icon + message */}
        <div className="flex items-start gap-3 mb-6 pr-6">
          <span className="text-gold text-xl mt-0.5 shrink-0">⚠</span>
          <p className="text-ink font-body leading-relaxed">{message}</p>
        </div>

        <div className="flex gap-3 justify-end">
          <button
            onClick={onCancel}
            className="px-4 py-2 border border-bg-border rounded-lg text-ink-muted hover:text-ink hover:border-ink-faint transition-all text-sm font-body active:scale-[0.97]"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="px-4 py-2 btn-gold text-sm py-2 px-4 rounded-lg"
          >
            Confirm
          </button>
        </div>
      </div>
    </div>
  )
}
