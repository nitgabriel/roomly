interface Props {
  message: string
  onConfirm: () => void
  onCancel: () => void
}

export default function ConfirmModal({ message, onConfirm, onCancel }: Props) {
  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-up">
      <div className="bg-bg-surface border border-bg-border rounded-2xl p-6 max-w-sm w-full mx-4 shadow-surface">
        <p className="text-ink font-body mb-6">{message}</p>
        <div className="flex gap-3 justify-end">
          <button
            onClick={onCancel}
            className="px-4 py-2 border border-bg-border rounded-lg text-ink-muted hover:text-ink hover:border-ink-faint transition-colors text-sm font-body"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="px-4 py-2 bg-gold hover:bg-gold-glow text-bg-base rounded-lg text-sm font-body font-semibold transition-colors shadow-gold-sm hover:shadow-gold"
          >
            Confirm
          </button>
        </div>
      </div>
    </div>
  )
}
