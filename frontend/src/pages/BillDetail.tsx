import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  getBills, getBillSplits, markSplitPaid, markAllPaid,
  getBillNotes, addNote, updateBill, type BillSplit
} from '../api/bills'
import ConfirmModal from '../components/ConfirmModal'
import Layout from '../components/Layout'
import { useAppToast } from '../App'

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2 }).format(amount)
}

function relativeTime(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })
  const minutes = Math.round(diff / 60000)
  const hours = Math.round(diff / 3600000)
  const days = Math.round(diff / 86400000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return rtf.format(-minutes, 'minute')
  if (hours < 24) return rtf.format(-hours, 'hour')
  return rtf.format(-days, 'day')
}

export default function BillDetail() {
  const householdId = localStorage.getItem('householdId') ?? ''
  const { id: billId } = useParams<{ id: string }>()
  const queryClient = useQueryClient()
  const { toast } = useAppToast()
  const [showConfirm, setShowConfirm] = useState(false)
  const [noteContent, setNoteContent] = useState('')
  const [editing, setEditing] = useState(false)
  const [editForm, setEditForm] = useState({ title: '', description: '', dueDate: '', totalAmount: '' })

  const { data: bills = [] } = useQuery({
    queryKey: ['bills', householdId],
    queryFn: () => getBills(householdId),
    enabled: !!householdId,
  })
  const bill = bills.find(b => b.id === billId)

  // F3: fetch splits from dedicated endpoint
  const { data: splits = [], isLoading: splitsLoading } = useQuery({
    queryKey: ['splits', billId],
    queryFn: () => getBillSplits(householdId, billId!),
    enabled: !!billId && !!householdId,
  })

  const { data: notes = [] } = useQuery({
    queryKey: ['notes', billId],
    queryFn: () => getBillNotes(householdId, billId!),
    enabled: !!billId,
  })

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['bills', householdId] })
    queryClient.invalidateQueries({ queryKey: ['splits', billId] })
    queryClient.invalidateQueries({ queryKey: ['notes', billId] })
  }

  const payMutation = useMutation({
    mutationFn: (splitId: string) => markSplitPaid(householdId, billId!, splitId),
    onSuccess: () => { invalidate(); toast('Split marked as paid', 'success') },
    onError: () => toast('Failed to mark as paid', 'error'),
  })
  const payAllMutation = useMutation({
    mutationFn: () => markAllPaid(householdId, billId!),
    onSuccess: () => { invalidate(); toast('All splits marked as paid', 'success') },
    onError: () => toast('Failed to mark all as paid', 'error'),
  })
  const noteMutation = useMutation({
    mutationFn: () => addNote(householdId, billId!, noteContent),
    onSuccess: () => { invalidate(); setNoteContent(''); toast('Note posted', 'info') },
    onError: () => toast('Failed to post note', 'error'),
  })
  const editMutation = useMutation({
    mutationFn: () => updateBill(householdId, billId!, {
      title: editForm.title || undefined,
      description: editForm.description || undefined,
      dueDate: editForm.dueDate || undefined,
      totalAmount: editForm.totalAmount ? parseFloat(editForm.totalAmount) : undefined,
    }),
    onSuccess: () => { invalidate(); setEditing(false); toast('Bill updated', 'success') },
    onError: () => toast('Failed to update bill', 'error'),
  })

  const openEdit = () => {
    if (!bill) return
    setEditForm({
      title: bill.title,
      description: bill.description ?? '',
      dueDate: bill.dueDate,
      totalAmount: String(bill.totalAmount),
    })
    setEditing(true)
  }

  if (!bill) {
    return (
      <Layout>
        <div className="flex justify-center py-12">
          <div className="w-6 h-6 border-2 border-gold border-t-transparent rounded-full animate-spin" />
        </div>
      </Layout>
    )
  }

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
        <Link to="/bills" className="text-sm text-ink-muted hover:text-gold transition-colors font-body animate-fade-up inline-block">
          ← Back to bills
        </Link>

        {/* Header */}
        <div className="animate-fade-up-delay-1">
          {editing ? (
            <div className="bg-bg-surface border border-gold/30 rounded-2xl p-5 space-y-4 shadow-gold">
              <p className="text-sm font-body font-semibold text-ink">Edit bill</p>
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="label-style">Title</label>
                  <input value={editForm.title} onChange={e => setEditForm(f => ({ ...f, title: e.target.value }))}
                    className="input-style" />
                </div>
                <div className="col-span-2">
                  <label className="label-style">Description</label>
                  <input value={editForm.description} onChange={e => setEditForm(f => ({ ...f, description: e.target.value }))}
                    className="input-style" />
                </div>
                <div>
                  <label className="label-style">Due date</label>
                  <input type="date" value={editForm.dueDate} onChange={e => setEditForm(f => ({ ...f, dueDate: e.target.value }))}
                    className="input-style" />
                </div>
                <div>
                  <label className="label-style">Amount (R$)</label>
                  <input type="number" step="0.01" min="0.01" value={editForm.totalAmount}
                    onChange={e => setEditForm(f => ({ ...f, totalAmount: e.target.value }))}
                    className="input-style font-mono" />
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => editMutation.mutate()} disabled={editMutation.isPending}
                  className="btn-gold px-5 py-2 text-sm">
                  {editMutation.isPending ? 'Saving…' : 'Save'}
                </button>
                <button onClick={() => setEditing(false)}
                  className="px-5 py-2 text-sm border border-bg-border rounded-lg text-ink-muted hover:text-ink transition-colors font-body">
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-start justify-between gap-4">
              <div>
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
              <button onClick={openEdit}
                className="shrink-0 px-3 py-1.5 text-xs border border-bg-border rounded-lg text-ink-muted hover:border-gold/40 hover:text-gold transition-all font-body">
                Edit
              </button>
            </div>
          )}
        </div>

        {/* Progress bar */}
        {splits.length > 0 && (
          <div className="animate-fade-up-delay-2">
            <div className="h-1.5 bg-bg-elevated rounded-full overflow-hidden">
              <div
                key={paidCount}
                className={`h-full rounded-full transition-all duration-700 ${allPaid ? 'bg-jade' : 'bg-gold'}`}
                style={{ width: `${(paidCount / splits.length) * 100}%` }}
              />
            </div>
            <p className="text-xs text-ink-muted font-body mt-1.5">
              {paidCount}/{splits.length} splits paid
              {allPaid && <span className="text-jade ml-2">✓ fully settled</span>}
            </p>
          </div>
        )}

        {/* Splits */}
        <div className="bg-bg-surface border border-bg-border rounded-2xl overflow-hidden animate-fade-up-delay-3">
          <div className="flex items-center justify-between px-5 py-4 border-b border-bg-border">
            <h2 className="font-body font-semibold text-ink">Splits</h2>
            {!allPaid && splits.length > 0 && (
              <button onClick={() => setShowConfirm(true)}
                className="text-xs font-body text-ink-muted hover:text-gold transition-colors">
                Mark all paid
              </button>
            )}
          </div>

          {splitsLoading ? (
            <div className="flex justify-center py-6">
              <div className="w-5 h-5 border-2 border-gold border-t-transparent rounded-full animate-spin" />
            </div>
          ) : splits.length === 0 ? (
            <p className="text-ink-muted font-body text-sm p-5">No splits available.</p>
          ) : (
            splits.map((split: BillSplit) => (
              <div key={split.id}
                className={`flex items-center justify-between px-5 py-3.5 border-b border-bg-border last:border-0 transition-opacity duration-300 ${split.paidAt ? 'opacity-60' : ''}`}>
                <div>
                  <p className="text-xs text-ink-muted font-mono">{split.userId.slice(0, 8)}…</p>
                  {split.paidAt && (
                    <p className="text-xs text-jade font-body mt-0.5">Paid {relativeTime(split.paidAt)}</p>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <span className={`font-mono font-semibold text-ink transition-all duration-300 ${split.paidAt ? 'line-through text-ink-muted' : ''}`}>
                    R$ {formatCurrency(Number(split.amountOwed))}
                  </span>
                  {split.paidAt ? (
                    <span className="text-xs bg-jade/10 text-jade border border-jade/20 px-2.5 py-1 rounded-full font-body">Paid</span>
                  ) : (
                    <button onClick={() => payMutation.mutate(split.id)} disabled={payMutation.isPending}
                      className="text-xs bg-bg-elevated hover:bg-gold/10 hover:text-gold hover:border-gold/40 border border-bg-border text-ink-muted px-3 py-1.5 rounded-lg transition-all font-body active:scale-[0.97] disabled:opacity-50">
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
                <div key={note.id} className="px-5 py-3.5 animate-fade-up">
                  <p className="text-ink font-body text-sm">{note.content}</p>
                  <p className="text-ink-faint text-xs font-body mt-1" title={new Date(note.createdAt).toLocaleString()}>
                    {relativeTime(note.createdAt)}
                  </p>
                </div>
              ))
            )}
          </div>
          <div className="flex gap-2 p-4 border-t border-bg-border">
            <input value={noteContent} onChange={e => setNoteContent(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && noteContent.trim()) noteMutation.mutate() }}
              placeholder="Add a note… (Enter to post)"
              className="flex-1 bg-bg-elevated border border-bg-border rounded-lg px-4 py-2.5 text-sm text-ink font-body placeholder-ink-faint focus:border-gold transition-all duration-150" />
            <button onClick={() => noteMutation.mutate()} disabled={!noteContent.trim() || noteMutation.isPending}
              className="btn-gold px-4 py-2.5 text-sm">
              Post
            </button>
          </div>
        </div>
      </div>
    </Layout>
  )
}
