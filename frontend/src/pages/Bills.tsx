import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getBills, createBill } from '../api/bills'
import { getMembers } from '../api/households'
import BillCard from '../components/BillCard'
import { BillCardSkeleton } from '../components/Skeleton'
import SplitModeSelector from '../components/SplitModeSelector'
import PercentageEditor from '../components/PercentageEditor'
import Layout from '../components/Layout'
import { useAppToast } from '../App'

export default function Bills() {
  const householdId = localStorage.getItem('householdId') ?? ''
  const queryClient = useQueryClient()
  const { toast } = useAppToast()
  const [showForm, setShowForm] = useState(false)
  const [percentages, setPercentages] = useState<Record<string, number>>({})
  const [form, setForm] = useState({
    title: '',
    description: '',
    dueDate: '',
    recurrence: 'ONCE',
    totalAmount: '',
    splitMode: 'EQUAL',
  })

  const { data: bills = [], isLoading } = useQuery({
    queryKey: ['bills', householdId],
    queryFn: () => getBills(householdId),
    enabled: !!householdId,
  })

  const { data: members = [] } = useQuery({
    queryKey: ['members', householdId],
    queryFn: () => getMembers(householdId),
    enabled: !!householdId,
  })

  const percentageTotal = members.reduce((sum, m) => sum + (percentages[m.id] ?? 0), 0)
  const percentagesValid = form.splitMode !== 'PERCENTAGE' || Math.abs(percentageTotal - 100) < 0.01

  const mutation = useMutation({
    mutationFn: () => createBill(householdId, {
      ...form,
      totalAmount: parseFloat(form.totalAmount),
      description: form.description || undefined,
      percentages: form.splitMode === 'PERCENTAGE'
        ? Object.fromEntries(Object.entries(percentages).map(([k, v]) => [k, v]))
        : undefined,
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bills', householdId] })
      setShowForm(false)
      setForm({ title: '', description: '', dueDate: '', recurrence: 'ONCE', totalAmount: '', splitMode: 'EQUAL' })
      setPercentages({})
      toast('Bill created successfully', 'success')
    },
    onError: () => toast('Failed to create bill', 'error'),
  })

  const set = (field: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm(f => ({ ...f, [field]: e.target.value }))

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between animate-fade-up">
          <h1 className="font-display text-3xl text-ink">Bills</h1>
          {householdId && (
            <button
              onClick={() => setShowForm(v => !v)}
              className={`text-sm font-body font-semibold px-4 py-2 rounded-lg transition-all active:scale-[0.97] ${
                showForm
                  ? 'text-ink-muted border border-bg-border hover:border-ink-faint'
                  : 'btn-gold'
              }`}
            >
              {showForm ? 'Cancel' : '+ New bill'}
            </button>
          )}
        </div>

        {/* New bill form with slide animation */}
        <div className={`form-slide ${showForm ? 'form-slide-open' : 'form-slide-closed'}`}>
          <form
            onSubmit={e => { e.preventDefault(); mutation.mutate() }}
            className="bg-bg-surface border border-bg-border rounded-2xl p-6 space-y-5 shadow-surface mb-1"
          >
            <h2 className="font-body font-semibold text-ink">Create a bill</h2>

            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="label-style">Title</label>
                <input value={form.title} onChange={set('title')} required
                  placeholder="Rent, internet, water…" className="input-style" />
              </div>

              <div className="col-span-2">
                <label className="label-style">Description <span className="text-ink-faint normal-case">(optional)</span></label>
                <textarea value={form.description} onChange={set('description')} rows={2}
                  placeholder="Add any details…"
                  className="input-style resize-none" />
              </div>

              <div>
                <label className="label-style">Due date</label>
                <input type="date" value={form.dueDate} onChange={set('dueDate')} required className="input-style" />
              </div>

              <div>
                <label className="label-style">Amount (R$)</label>
                <input type="number" step="0.01" min="0.01" value={form.totalAmount} onChange={set('totalAmount')}
                  required placeholder="0.00" className="input-style font-mono" />
              </div>

              <div>
                <label className="label-style">Recurrence</label>
                <select value={form.recurrence} onChange={set('recurrence')} className="select-style">
                  <option value="ONCE">Once</option>
                  <option value="MONTHLY">Monthly</option>
                  <option value="WEEKLY">Weekly</option>
                </select>
              </div>
            </div>

            <div>
              <label className="label-style mb-3">Split mode</label>
              <SplitModeSelector value={form.splitMode} onChange={v => setForm(f => ({ ...f, splitMode: v }))} />
            </div>

            {form.splitMode === 'PERCENTAGE' && members.length > 0 && (
              <div>
                <label className="label-style mb-3">Assign percentages</label>
                <PercentageEditor
                  members={members}
                  value={percentages}
                  onChange={setPercentages}
                />
              </div>
            )}

            <button type="submit" disabled={mutation.isPending || !percentagesValid}
              className="w-full btn-gold py-3">
              {mutation.isPending ? 'Creating…' : 'Create bill'}
            </button>
          </form>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            <BillCardSkeleton />
            <BillCardSkeleton />
            <BillCardSkeleton />
          </div>
        ) : bills.length === 0 ? (
          <div className="bg-bg-surface border border-bg-border rounded-xl p-12 text-center animate-fade-up-delay-1">
            <p className="font-display text-2xl text-ink mb-2">No bills yet</p>
            <p className="text-ink-muted font-body text-sm">Create your first bill to get started.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {bills.map((bill, i) => <BillCard key={bill.id} bill={bill} index={i} />)}
          </div>
        )}
      </div>
    </Layout>
  )
}
