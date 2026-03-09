import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { createHousehold, joinHousehold, getMyHousehold, regenerateInviteCode } from '../api/households'
import Layout from '../components/Layout'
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

  const { data: current, isLoading: loadingCurrent } = useQuery({
    queryKey: ['myHousehold'],
    queryFn: getMyHousehold,
    retry: false,
  })

  const regenMutation = useMutation({
    mutationFn: () => regenerateInviteCode(current!.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['myHousehold'] })
      toast('New invite code generated', 'success')
    },
    onError: () => toast('Failed to regenerate code', 'error'),
  })

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setCreateLoading(true)
    try {
      const data = await createHousehold(name)
      localStorage.setItem('householdId', data.id)
      queryClient.invalidateQueries({ queryKey: ['myHousehold'] })
      setName('')
      toast('Household created!', 'success')
    } catch {
      toast('Failed to create household', 'error')
    } finally {
      setCreateLoading(false)
    }
  }

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault()
    setJoinError('')
    setJoinLoading(true)
    try {
      const data = await joinHousehold(inviteCode.trim().toUpperCase())
      localStorage.setItem('householdId', data.id)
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
      <div className="max-w-lg space-y-6">
        <h1 className="font-display text-3xl text-ink animate-fade-up">Household</h1>

        {/* Current household card */}
        {!loadingCurrent && current && (
          <div className="bg-bg-surface border border-gold/20 rounded-2xl p-6 animate-fade-up shadow-gold">
            <p className="text-xs text-ink-muted font-body uppercase tracking-widest mb-3">Your household</p>
            <p className="font-display text-2xl text-ink mb-4">{current.name}</p>
            <div className="flex items-center gap-3">
              <div className="flex-1 bg-bg-elevated border border-bg-border rounded-lg px-4 py-3 text-center">
                <p className="font-mono text-2xl font-semibold tracking-[0.2em] text-gold">{current.inviteCode}</p>
              </div>
              <button
                onClick={() => copyCode(current.inviteCode)}
                className={`px-4 py-3 rounded-lg border text-sm font-body transition-all active:scale-[0.97] ${
                  copied
                    ? 'border-jade/40 bg-jade/10 text-jade'
                    : 'border-bg-border text-ink-muted hover:border-gold/40 hover:text-gold'
                }`}
              >
                {copied ? 'Copied!' : 'Copy code'}
              </button>
            </div>
            <div className="flex items-center justify-between mt-3">
              <p className="text-xs text-ink-faint font-body">Share this code with your roommates so they can join.</p>
              <button
                onClick={() => regenMutation.mutate()}
                disabled={regenMutation.isPending}
                className="text-xs text-ink-faint hover:text-rose transition-colors font-body disabled:opacity-50 shrink-0 ml-3"
                title="Generate a new code (invalidates the current one)"
              >
                {regenMutation.isPending ? 'Regenerating…' : '↻ New code'}
              </button>
            </div>
          </div>
        )}

        {/* Create */}
        <div className="bg-bg-surface border border-bg-border rounded-2xl p-6 space-y-4 animate-fade-up-delay-1 shadow-surface">
          <h2 className="font-body font-semibold text-ink">
            {current ? 'Create a new household' : 'Create a household'}
          </h2>
          <p className="text-ink-muted text-sm font-body">
            {current
              ? 'This will replace your current household membership.'
              : "Start fresh. You'll get an invite code to share with roommates."}
          </p>

          <form onSubmit={handleCreate} className="space-y-3">
            <input
              value={name}
              onChange={e => setName(e.target.value)}
              required
              placeholder="Apartment 4B, Casa dos Devs…"
              className="input-style"
            />
            <button type="submit" disabled={createLoading} className="w-full btn-gold py-3">
              {createLoading ? 'Creating…' : 'Create household'}
            </button>
          </form>
        </div>

        {/* Join */}
        {!current && (
          <div className="bg-bg-surface border border-bg-border rounded-2xl p-6 space-y-4 animate-fade-up-delay-2 shadow-surface">
            <h2 className="font-body font-semibold text-ink">Join a household</h2>
            <p className="text-ink-muted text-sm font-body">Enter the invite code your roommate shared with you.</p>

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
                className="w-full bg-bg-elevated hover:bg-bg-border border border-bg-border text-ink font-body font-medium py-3 rounded-lg transition-all active:scale-[0.97] disabled:opacity-50">
                {joinLoading ? 'Joining…' : 'Join household'}
              </button>
            </form>
          </div>
        )}
      </div>
    </Layout>
  )
}
