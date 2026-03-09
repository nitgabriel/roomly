import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { getBills, type Bill } from '../api/bills'
import { useHouseholdEvents } from '../hooks/useHouseholdEvents'
import BillCard from '../components/BillCard'
import Layout from '../components/Layout'
import { BillCardSkeleton, StatCardSkeleton } from '../components/Skeleton'

const householdId = localStorage.getItem('householdId') ?? ''

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2 }).format(amount)
}

export default function Dashboard() {
  useHouseholdEvents(householdId || undefined)

  const { data: bills = [], isLoading } = useQuery({
    queryKey: ['bills', householdId],
    queryFn: () => getBills(householdId),
    enabled: !!householdId,
  })

  if (!householdId) {
    return (
      <Layout>
        <div className="flex flex-col items-center justify-center py-24 text-center animate-fade-up">
          <p className="font-display text-4xl text-ink mb-3">Welcome to Roomly</p>
          <p className="text-ink-muted font-body mb-8">You're not part of a household yet.</p>
          <Link
            to="/household"
            className="btn-gold px-6 py-3"
          >
            Create or join a household
          </Link>
        </div>
      </Layout>
    )
  }

  const now = new Date()
  const thisMonth = bills.filter((b: Bill) => {
    const due = new Date(b.dueDate + 'T00:00:00')
    return due.getMonth() === now.getMonth() && due.getFullYear() === now.getFullYear()
  })
  const upcoming = bills.filter((b: Bill) => new Date(b.dueDate + 'T00:00:00') > now)

  const totalDue = thisMonth.reduce((sum: number, b: Bill) => sum + Number(b.totalAmount), 0)
  const paidTotal = thisMonth.reduce((sum: number, b: Bill) => {
    const splits = b.splits ?? []
    return sum + splits.filter(s => s.paidAt).reduce((s, sp) => s + Number(sp.amountOwed), 0)
  }, 0)

  return (
    <Layout>
      <div className="space-y-8">
        {/* Stats row */}
        <div className="grid grid-cols-3 gap-4 animate-fade-up">
          {isLoading ? (
            <>
              <StatCardSkeleton />
              <StatCardSkeleton />
              <StatCardSkeleton />
            </>
          ) : (
            <>
              <StatCard label="This month" value={`R$ ${formatCurrency(totalDue)}`} accent />
              <StatCard label="Paid so far" value={`R$ ${formatCurrency(paidTotal)}`} />
              <StatCard label="Upcoming bills" value={String(upcoming.length)} />
            </>
          )}
        </div>

        {/* This month's bills */}
        <section className="animate-fade-up-delay-1">
          <div className="flex items-baseline justify-between mb-4">
            <h2 className="font-display text-2xl text-ink">This month</h2>
            <Link to="/bills" className="text-sm text-ink-muted hover:text-gold transition-colors font-body">
              All bills →
            </Link>
          </div>

          {isLoading ? (
            <div className="space-y-3">
              <BillCardSkeleton />
              <BillCardSkeleton />
              <BillCardSkeleton />
            </div>
          ) : thisMonth.length === 0 ? (
            <div className="bg-bg-surface border border-bg-border rounded-xl p-8 text-center">
              <p className="text-ink-muted font-body">No bills due this month.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {thisMonth.map((bill: Bill, i: number) => (
                <BillCard key={bill.id} bill={bill} index={i} />
              ))}
            </div>
          )}
        </section>
      </div>
    </Layout>
  )
}

function StatCard({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="bg-bg-surface border border-bg-border rounded-xl p-4 hover:border-bg-border/80 transition-colors">
      <p className="text-xs font-body text-ink-muted uppercase tracking-widest mb-1">{label}</p>
      <p className={`font-mono font-semibold text-xl ${accent ? 'text-gold' : 'text-ink'}`}>{value}</p>
    </div>
  )
}
