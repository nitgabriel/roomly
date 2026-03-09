import { Link } from 'react-router-dom'
import type { Bill } from '../api/bills'

interface Props {
  bill: Bill
  index?: number
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2 }).format(amount)
}

function isPastDue(dueDate: string) {
  return new Date(dueDate) < new Date()
}

export default function BillCard({ bill, index = 0 }: Props) {
  const splits = bill.splits ?? []
  const paidCount = splits.filter(s => s.paidAt).length
  const totalCount = splits.length
  const allPaid = totalCount > 0 && paidCount === totalCount
  const pastDue = !allPaid && isPastDue(bill.dueDate)

  const delayClass = `animate-fade-up-delay-${Math.min(index + 1, 5)}`

  return (
    <Link
      to={`/bills/${bill.id}`}
      className={`group block bg-bg-surface border border-bg-border rounded-xl p-5 hover:border-gold/40 hover:shadow-gold transition-all duration-200 ${delayClass}`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <p className="font-body font-medium text-ink truncate group-hover:text-gold transition-colors">
            {bill.title}
          </p>
          <p className={`text-xs font-body mt-0.5 ${pastDue ? 'text-rose' : 'text-ink-muted'}`}>
            {pastDue ? '⚠ ' : ''}Due {new Date(bill.dueDate + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
            {bill.recurrence !== 'ONCE' && <span className="ml-2 text-ink-faint">· {bill.recurrence.toLowerCase()}</span>}
          </p>
        </div>

        <div className="text-right shrink-0">
          <p className="font-mono font-semibold text-lg text-gold leading-none">
            R$ {formatCurrency(bill.totalAmount)}
          </p>
          {totalCount > 0 && (
            <span className={`text-xs font-body mt-1 inline-block ${allPaid ? 'text-jade' : 'text-ink-muted'}`}>
              {allPaid ? '✓ all paid' : `${paidCount}/${totalCount} paid`}
            </span>
          )}
        </div>
      </div>

      {totalCount > 0 && (
        <div className="mt-3 h-1 bg-bg-elevated rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${allPaid ? 'bg-jade' : 'bg-gold'}`}
            style={{ width: `${totalCount ? (paidCount / totalCount) * 100 : 0}%` }}
          />
        </div>
      )}
    </Link>
  )
}
