import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { createHousehold, joinHousehold, getHousehold, regenerateInviteCode } from '../api/households'
import Layout from '../components/Layout'
import ConfirmModal from '../components/ConfirmModal'
import { useAppToast } from '../App'

export default function Household() {
  const navigate = useNavigate()
  const { toast } = useAppToast()
  const queryClient = useQueryClient()
  const [name, setName] = useState('')
  const [inviteCode, setInviteCode] = useState('')
  const [createLoading, setCreateLoading] = useState(false)
  const [joinLoading, setJoinLoading] = useState(false)
  const [joinError, setJoinError] = useState('')
  const [copied, setCopied] = useState(false)
  const [showReplaceConfirm, setShowReplaceConfirm] = useState(false)
  const [pendingName, setPendingName] = useState('')
  // Reactive: query key tracks localStorage householdId so it updates instantly after create/join
  const [activeId, setActiveId] = useState<string | null>(localStorage.getItem('householdId'))

  const { data: current, isLoading: loadingCurrent } = useQuery({
    queryKey: ['household', activeId],
    queryFn: () => getHousehold(activeId!),
    enabled: !!activeId,
    retry: false,
  })

  const regenMutation = useMutation({
    mutationFn: () => regenerateInviteCode(current!.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['household', activeId] })
      queryClient.invalidateQueries({ queryKey: ['myHousehold'] })
      toast('New invite code generated', 'success')
    },
    onError: () => toast('Failed to regenerate code', 'error'),
  })

  const doCreate = async (householdName: string) => {
    setCreateLoading(true)
    try {
      const data = await createHousehold(householdName)
      localStorage.setItem('householdId', data.id)
      setActiveId(data.id)
      queryClient.invalidateQueries({ queryKey: ['myHousehold'] })
      setName('')
      toast('Household created!', 'success')
    } catch {
      toast('Failed to create household', 'error')
    } finally {
      setCreateLoading(false)
    }
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (current) {
      // Already in a household — confirm before replacing
      setPendingName(name)
      setShowReplaceConfirm(true)
      return
    }
    await doCreate(name)
  }

  const confirmCreate = async () => {
    setShowReplaceConfirm(false)
    await doCreate(pendingName)
  }

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault()
    setJoinError('')
    setJoinLoading(true)
    try {
      const data = await joinHousehold(inviteCode.trim().toUpperCase())
      localStorage.setItem('householdId', data.id)
      setActiveId(data.id)  // triggers query key change → instant refetch
      queryClient.invalidateQueries({ queryKey: ['myHousehold'] })
      toast(`Joined "${data.name}"!`, 'success')
      navigate('/dashboard')
    } catch {
      setJoinError('Invalid invite code. Please check and try again.')
    } finally {
      setJoinLoading(false)
    }
  }

  const copyCode = async (code: string) => {
    await navigator.clipboard.writeText(code)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <Layout>
      {showReplaceConfirm && (
        <ConfirmModal
          message={`You're already in "${current?.name}". Creating a new household will switch you to it — you'll lose access to the current one unless you rejoin. Continue?`}
          onConfirm={confirmCreate}
          onCancel={() => setShowReplaceConfirm(false)}
        />
      )}

      <div className="space-y-6">
        <h1 className="font-display text-3xl text-ink animate-fade-up">Household</h1>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">

          {/* LEFT — Create + Join */}
          <div className="space-y-4 animate-fade-up-delay-1">

            {/* Create */}
            <div className="bg-bg-surface border border-bg-border rounded-2xl p-6 space-y-4 shadow-surface">
              <div>
                <h2 className="font-body font-semibold text-ink">Create a household</h2>
                <p className="text-ink-muted text-sm font-body mt-1">
                  Start fresh and invite your roommates with a code.
                </p>
              </div>
              <form onSubmit={handleCreate} className="space-y-3">
                <input
                  value={name}
                  onChange={e => setName(e.target.value)}
                  required
                  placeholder="Apartment 4B, Casa dos Devs…"
                  className="input-style"
                />
                <button type="submit" disabled={createLoading} className="w-full btn-gold py-2.5">
                  {createLoading ? 'Creating…' : 'Create household'}
                </button>
              </form>
            </div>

            {/* Join */}
            <div className="bg-bg-surface border border-bg-border rounded-2xl p-6 space-y-4 shadow-surface">
              <div>
                <h2 className="font-body font-semibold text-ink">Join a household</h2>
                <p className="text-ink-muted text-sm font-body mt-1">
                  Enter the invite code from your roommate.
                </p>
              </div>
              <form onSubmit={handleJoin} className="space-y-3">
                <input
                  value={inviteCode}
                  onChange={e => setInviteCode(e.target.value)}
                  required
                  placeholder="XXXXXXXX"
                  className="input-style font-mono text-center text-lg tracking-[0.15em] uppercase"
                  maxLength={8}
                />
                {joinError && (
                  <p className="text-rose text-sm font-body bg-rose/10 border border-rose/20 rounded-lg px-4 py-2">{joinError}</p>
                )}
                <button type="submit" disabled={joinLoading}
                  className="w-full bg-bg-elevated hover:bg-bg-border border border-bg-border text-ink font-body font-medium py-2.5 rounded-lg transition-all active:scale-[0.97] disabled:opacity-50">
                  {joinLoading ? 'Joining…' : 'Join household'}
                </button>
              </form>
            </div>
          </div>

          {/* RIGHT — Current household */}
          <div className="animate-fade-up-delay-2">
            {loadingCurrent ? (
              <div className="bg-bg-surface border border-bg-border rounded-2xl p-6 space-y-3">
                <div className="h-4 w-24 rounded skeleton" />
                <div className="h-7 w-40 rounded skeleton" />
                <div className="h-14 w-full rounded skeleton mt-2" />
              </div>
            ) : current ? (
              <div className="bg-bg-surface border border-gold/20 rounded-2xl p-6 space-y-5 shadow-gold sticky top-24">
                <div>
                  <p className="text-xs text-ink-muted font-body uppercase tracking-widest mb-1">Your household</p>
                  <p className="font-display text-2xl text-ink">{current.name}</p>
                </div>

                {/* Invite code block */}
                <div className="space-y-2">
                  <p className="text-xs text-ink-muted font-body uppercase tracking-widest">Invite code</p>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 bg-bg-elevated border border-bg-border rounded-xl px-4 py-3 text-center">
                      <p className="font-mono text-2xl font-semibold tracking-[0.2em] text-gold">
                        {current.inviteCode}
                      </p>
                    </div>
                    <button
                      onClick={() => copyCode(current.inviteCode)}
                      className={`px-4 py-3 rounded-xl border text-sm font-body transition-all active:scale-[0.97] shrink-0 ${
                        copied
                          ? 'border-jade/40 bg-jade/10 text-jade'
                          : 'border-bg-border text-ink-muted hover:border-gold/40 hover:text-gold'
                      }`}
                    >
                      {copied ? '✓' : 'Copy'}
                    </button>
                  </div>
                  <p className="text-xs text-ink-faint font-body">
                    Share this code so roommates can join.
                  </p>
                </div>

                {/* Regenerate */}
                <button
                  onClick={() => regenMutation.mutate()}
                  disabled={regenMutation.isPending}
                  className="w-full text-sm font-body text-ink-faint hover:text-rose border border-bg-border hover:border-rose/30 rounded-xl py-2.5 transition-all disabled:opacity-50"
                >
                  {regenMutation.isPending ? 'Regenerating…' : '↻ Generate new code'}
                </button>
              </div>
            ) : (
              <div className="bg-bg-surface border border-bg-border rounded-2xl p-6 text-center space-y-2 opacity-50">
                <p className="font-body text-ink-muted text-sm">No household yet</p>
                <p className="font-body text-ink-faint text-xs">Create or join one to get started.</p>
              </div>
            )}
          </div>

        </div>
      </div>
    </Layout>
  )
}
