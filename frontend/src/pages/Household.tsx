import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { createHousehold, joinHousehold } from '../api/households'
import Layout from '../components/Layout'

export default function Household() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [inviteCode, setInviteCode] = useState('')
  const [generatedCode, setGeneratedCode] = useState('')
  const [createLoading, setCreateLoading] = useState(false)
  const [joinLoading, setJoinLoading] = useState(false)
  const [joinError, setJoinError] = useState('')

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setCreateLoading(true)
    try {
      const data = await createHousehold(name)
      localStorage.setItem('householdId', data.id)
      setGeneratedCode(data.inviteCode)
      setName('')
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
      navigate('/dashboard')
    } catch {
      setJoinError('Invalid invite code. Please check and try again.')
    } finally {
      setJoinLoading(false)
    }
  }

  const currentHouseholdId = localStorage.getItem('householdId')

  return (
    <Layout>
      <div className="max-w-lg space-y-6">
        <div className="animate-fade-up">
          <h1 className="font-display text-3xl text-ink">Household</h1>
          {currentHouseholdId && (
            <p className="text-ink-muted text-sm font-body mt-1">
              Current ID: <span className="font-mono text-ink-faint">{currentHouseholdId.slice(0, 8)}…</span>
            </p>
          )}
        </div>

        {/* Create */}
        <div className="bg-bg-surface border border-bg-border rounded-2xl p-6 space-y-4 animate-fade-up-delay-1 shadow-surface">
          <h2 className="font-body font-semibold text-ink">Create a household</h2>
          <p className="text-ink-muted text-sm font-body">Start fresh. You'll get an invite code to share with roommates.</p>

          <form onSubmit={handleCreate} className="space-y-3">
            <input
              value={name}
              onChange={e => setName(e.target.value)}
              required
              placeholder="Apartment 4B, Casa dos Devs…"
              className="w-full bg-bg-elevated border border-bg-border rounded-lg px-4 py-3 text-ink font-body placeholder-ink-faint focus:border-gold transition-colors"
            />
            <button
              type="submit"
              disabled={createLoading}
              className="w-full bg-gold hover:bg-gold-glow text-bg-base font-body font-semibold py-3 rounded-lg transition-all shadow-gold-sm hover:shadow-gold disabled:opacity-50"
            >
              {createLoading ? 'Creating…' : 'Create household'}
            </button>
          </form>

          {generatedCode && (
            <div className="bg-bg-elevated border border-gold/30 rounded-xl p-5 text-center shadow-gold">
              <p className="text-xs text-ink-muted font-body uppercase tracking-widest mb-2">Share this invite code</p>
              <p className="font-mono text-4xl font-semibold tracking-[0.2em] text-gold">{generatedCode}</p>
              <p className="text-xs text-ink-muted font-body mt-2">Roommates can use this to join your household.</p>
            </div>
          )}
        </div>

        {/* Join */}
        <div className="bg-bg-surface border border-bg-border rounded-2xl p-6 space-y-4 animate-fade-up-delay-2 shadow-surface">
          <h2 className="font-body font-semibold text-ink">Join a household</h2>
          <p className="text-ink-muted text-sm font-body">Enter the invite code your roommate shared with you.</p>

          <form onSubmit={handleJoin} className="space-y-3">
            <input
              value={inviteCode}
              onChange={e => setInviteCode(e.target.value)}
              required
              placeholder="XXXXXXXX"
              className="w-full bg-bg-elevated border border-bg-border rounded-lg px-4 py-3 text-ink font-mono text-center text-lg tracking-[0.15em] uppercase placeholder-ink-faint focus:border-gold transition-colors"
              maxLength={8}
            />
            {joinError && (
              <p className="text-rose text-sm font-body bg-rose/10 border border-rose/20 rounded-lg px-4 py-2">{joinError}</p>
            )}
            <button
              type="submit"
              disabled={joinLoading}
              className="w-full bg-bg-elevated hover:bg-bg-border border border-bg-border text-ink font-body font-medium py-3 rounded-lg transition-all disabled:opacity-50"
            >
              {joinLoading ? 'Joining…' : 'Join household'}
            </button>
          </form>
        </div>
      </div>
    </Layout>
  )
}
