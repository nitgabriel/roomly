export function BillCardSkeleton() {
  return (
    <div className="bg-bg-surface border border-bg-border rounded-xl p-5 space-y-3">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 space-y-2">
          <div className="h-4 w-2/3 rounded skeleton" />
          <div className="h-3 w-1/3 rounded skeleton" />
        </div>
        <div className="space-y-2 text-right">
          <div className="h-5 w-24 rounded skeleton" />
          <div className="h-3 w-16 rounded skeleton ml-auto" />
        </div>
      </div>
      <div className="h-1 w-full rounded skeleton" />
    </div>
  )
}

export function StatCardSkeleton() {
  return (
    <div className="bg-bg-surface border border-bg-border rounded-xl p-4 space-y-2">
      <div className="h-3 w-20 rounded skeleton" />
      <div className="h-6 w-28 rounded skeleton" />
    </div>
  )
}
