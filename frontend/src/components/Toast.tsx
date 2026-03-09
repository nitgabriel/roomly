import { useEffect, useState } from 'react'
import type { Toast, ToastType } from '../hooks/useToast'

const icons: Record<ToastType, string> = {
  success: '✓',
  error: '✕',
  info: '◆',
}

const styles: Record<ToastType, string> = {
  success: 'border-jade/30 bg-jade/10 text-jade',
  error: 'border-rose/30 bg-rose/10 text-rose',
  info: 'border-gold/30 bg-gold/10 text-gold',
}

function ToastItem({ toast, onDismiss }: { toast: Toast; onDismiss: (id: number) => void }) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    // Trigger enter animation
    const t = setTimeout(() => setVisible(true), 10)
    // Trigger exit animation before removal
    const exit = setTimeout(() => setVisible(false), 3000)
    return () => { clearTimeout(t); clearTimeout(exit) }
  }, [])

  return (
    <div
      className={`flex items-center gap-3 px-4 py-3 rounded-xl border shadow-surface font-body text-sm
        transition-all duration-300 ease-out cursor-pointer
        ${styles[toast.type]}
        ${visible ? 'translate-x-0 opacity-100' : 'translate-x-8 opacity-0'}`}
      onClick={() => onDismiss(toast.id)}
    >
      <span className="font-mono font-bold shrink-0">{icons[toast.type]}</span>
      <span className="text-ink">{toast.message}</span>
    </div>
  )
}

interface Props {
  toasts: Toast[]
  dismiss: (id: number) => void
}

export default function ToastContainer({ toasts, dismiss }: Props) {
  return (
    <div className="fixed top-4 right-4 z-[100] flex flex-col gap-2 pointer-events-none">
      {toasts.map(t => (
        <div key={t.id} className="pointer-events-auto">
          <ToastItem toast={t} onDismiss={dismiss} />
        </div>
      ))}
    </div>
  )
}
