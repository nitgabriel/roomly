import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getBills, markSplitPaid, markAllPaid, getBillNotes, addNote, type BillSplit } from '../api/bills'
import ConfirmModal from '../components/ConfirmModal'
import Layout from '../components/Layout'

const householdId = localStorage.getItem('householdId') ?? ''

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2 }).format(amount)
}

export default function BillDetail() {
  const { id: billId } = useParams<{ id: string }>()
  const queryClient = useQueryClient()
  const [showConfirm, setShowConfirm] = useState(false)
  const [noteContent, setNoteContent] = useState('')

  const { data: bills = [] } = useQuery({
    queryKey: ['bills', householdId],
    queryFn: () => getBills(householdId),
    enabled: !!householdId,
  })
  const bill = bills.find(b => b.id === billId)

  const { data: notes = [] } = useQuery({
    queryKey: ['notes', billId],
    queryFn: () => getBillNotes(householdId, billId!),
    enabled: !!billId,
  })

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['bills', householdId] })
    queryClient.invalidateQueries({ queryKey: ['notes', billId] })
  }

  const payMutation = useMutation({
    mutationFn: (splitId: string) => markSplitPaid(householdId, billId!, splitId),
    onSuccess: invalidate,
  })
  const payAllMutation = useMutation({
    mutationFn: () => markAllPaid(householdId, billId!),
    onSuccess: invalidate,
  })
  const noteMutation = useMutation({
    mutationFn: () => addNote(householdId, billId!, noteContent),
    onSuccess: () => { invalidate(); setNoteContent('') },
  })

  if (!bill) {
    return (
      <Layout>
        <div className="flex justify-center py-12">
          <div className="w-6 h-6 border-2 border-gold border-t-transparent rounded-full animate-spin" />
        </div>
      </Layout>
    )
  }

  const splits = bill.splits ?? []
  const paidCount = splits.filter((s: BillSplit) => s.paidAt).length
  const allPaid = splits.length > 0 && paidCount === splits.length

  return (
    <Layout>
      {showConfirm && (
        <ConfirmModal
          message="Mark everyone as paid? This will record all splits as paid now."
          onConfirm={() => { payAllMutation.mutate(); setShowConfirm(false) }}
          onCancel={() => setShowConfirm(false)}
        />
      )}

      <div className="space-y-6 max-w-2xl">
        {/* Back */}
        <Link to="/bills" className="text-sm text-ink-muted hover:text-gold transition-colors font-body animate-fade-up inline-block">
          ← Back to bills
        </Link>

        {/* Header */}
        <div className="animate-fade-up-delay-1">
          <h1 className="font-display text-4xl text-ink leading-tight">{bill.title}</h1>
          {bill.description && <p className="text-ink-muted font-body mt-1">{bill.description}</p>}
          <div className="flex items-center gap-4 mt-3">
            <span className="font-mono text-3xl text-gold">R$ {formatCurrency(Number(bill.totalAmount))}</span>
            <div>
              <p className="text-ink-muted text-sm font-body">
                Due {new Date(bill.dueDate + 'T00:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
              </p>
              <p className="text-ink-faint text-xs font-body">{bill.recurrence} · {bill.splitMode.replace('_', ' ').toLowerCase()}</p>
            </div>
          </div>
        </div>

        {/* Progress */}
        {splits.length > 0 && (
          <div className="animate-fade-up-delay-2">
            <div className="h-1.5 bg-bg-elevated rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-700 ${allPaid ? 'bg-jade' : 'bg-gold'}`}
                style={{ width: `${(paidCount / splits.length) * 100}%` }}
              />
            </div>
            <p className="text-xs text-ink-muted font-body mt-1.5">
              {paidCount}/{splits.length} splits paid
            </p>
          </div>
        )}

        {/* Splits */}
        <div className="bg-bg-surface border border-bg-border rounded-2xl overflow-hidden animate-fade-up-delay-3">
          <div className="flex items-center justify-between px-5 py-4 border-b border-bg-border">
            <h2 className="font-body font-semibold text-ink">Splits</h2>
            {!allPaid && (
              <button
                onClick={() => setShowConfirm(true)}
                className="text-xs font-body text-ink-muted hover:text-gold transition-colors"
              >
                Mark all paid
              </button>
            )}
          </div>

          {splits.length === 0 ? (
            <p className="text-ink-muted font-body text-sm p-5">No splits available.</p>
          ) : (
            splits.map((split: BillSplit) => (
              <div key={split.id} className="flex items-center justify-between px-5 py-3.5 border-b border-bg-border last:border-0">
                <div>
                  <p className="text-xs text-ink-muted font-mono">{split.userId.slice(0, 8)}…</p>
                  {split.paidAt && (
                    <p className="text-xs text-ink-faint font-body mt-0.5">
                      Paid {new Date(split.paidAt).toLocaleDateString()}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono font-semibold text-ink">R$ {formatCurrency(Number(split.amountOwed))}</span>
                  {split.paidAt ? (
                    <span className="text-xs bg-jade/10 text-jade border border-jade/20 px-2.5 py-1 rounded-full font-body">Paid</span>
                  ) : (
                    <button
                      onClick={() => payMutation.mutate(split.id)}
                      disabled={payMutation.isPending}
                      className="text-xs bg-bg-elevated hover:bg-gold/10 hover:text-gold hover:border-gold/40 border border-bg-border text-ink-muted px-3 py-1.5 rounded-lg transition-all font-body disabled:opacity-50"
                    >
                      Mark paid
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Notes */}
        <div className="bg-bg-surface border border-bg-border rounded-2xl overflow-hidden animate-fade-up-delay-4">
          <div className="px-5 py-4 border-b border-bg-border">
            <h2 className="font-body font-semibold text-ink">Notes</h2>
          </div>

          <div className="divide-y divide-bg-border">
            {notes.length === 0 ? (
              <p className="text-ink-muted font-body text-sm px-5 py-4">No notes yet.</p>
            ) : (
              notes.map(note => (
                <div key={note.id} className="px-5 py-3.5">
                  <p className="text-ink font-body text-sm">{note.content}</p>
                  <p className="text-ink-faint text-xs font-body mt-1">
                    {new Date(note.createdAt).toLocaleString()}
                  </p>
                </div>
              ))
            )}
          </div>

          <div className="flex gap-2 p-4 border-t border-bg-border">
            <input
              value={noteContent}
              onChange={e => setNoteContent(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && noteContent.trim()) noteMutation.mutate() }}
              placeholder="Add a note… (Enter to post)"
              className="flex-1 bg-bg-elevated border border-bg-border rounded-lg px-4 py-2.5 text-sm text-ink font-body placeholder-ink-faint focus:border-gold transition-colors"
            />
            <button
              onClick={() => noteMutation.mutate()}
              disabled={!noteContent.trim() || noteMutation.isPending}
              className="bg-gold hover:bg-gold-glow text-bg-base px-4 py-2.5 rounded-lg text-sm font-body font-semibold transition-all disabled:opacity-40 shadow-gold-sm"
            >
              Post
            </button>
          </div>
        </div>
      </div>
    </Layout>
  )
}
