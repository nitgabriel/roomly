import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getBills, createBill } from '../api/bills'
import BillCard from '../components/BillCard'
import SplitModeSelector from '../components/SplitModeSelector'
import Layout from '../components/Layout'

const householdId = localStorage.getItem('householdId') ?? ''

export default function Bills() {
  const queryClient = useQueryClient()
  const [showForm, setShowForm] = useState(false)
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

  const mutation = useMutation({
    mutationFn: () => createBill(householdId, {
      ...form,
      totalAmount: parseFloat(form.totalAmount),
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bills', householdId] })
      setShowForm(false)
      setForm({ title: '', description: '', dueDate: '', recurrence: 'ONCE', totalAmount: '', splitMode: 'EQUAL' })
    },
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
              className="bg-gold hover:bg-gold-glow text-bg-base font-body font-semibold px-4 py-2 rounded-lg text-sm transition-all shadow-gold-sm hover:shadow-gold"
            >
              {showForm ? 'Cancel' : '+ New bill'}
            </button>
          )}
        </div>

        {/* New bill form */}
        {showForm && (
          <form
            onSubmit={e => { e.preventDefault(); mutation.mutate() }}
            className="bg-bg-surface border border-bg-border rounded-2xl p-6 space-y-5 animate-fade-up shadow-surface"
          >
            <h2 className="font-body font-semibold text-ink">Create a bill</h2>

            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="label-style">Title</label>
                <input value={form.title} onChange={set('title')} required placeholder="Rent, internet, water…"
                  className="input-style" />
              </div>
              <div>
                <label className="label-style">Due date</label>
                <input type="date" value={form.dueDate} onChange={set('dueDate')} required className="input-style" />
              </div>
              <div>
                <label className="label-style">Amount (R$)</label>
                <input type="number" step="0.01" min="0.01" value={form.totalAmount} onChange={set('totalAmount')} required
                  placeholder="0.00" className="input-style font-mono" />
              </div>
              <div>
                <label className="label-style">Recurrence</label>
                <select value={form.recurrence} onChange={set('recurrence')} className="input-style">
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

            <button type="submit" disabled={mutation.isPending}
              className="w-full bg-gold hover:bg-gold-glow text-bg-base font-body font-semibold py-3 rounded-lg transition-all shadow-gold-sm hover:shadow-gold disabled:opacity-50">
              {mutation.isPending ? 'Creating…' : 'Create bill'}
            </button>
          </form>
        )}

        {isLoading ? (
          <div className="flex justify-center py-12">
            <div className="w-6 h-6 border-2 border-gold border-t-transparent rounded-full animate-spin" />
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
