import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { login } from '../api/auth'
import { getMyHousehold } from '../api/households'
import { getMe } from '../api/user'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const { token } = await login({ email, password })
      localStorage.setItem('token', token)
      // Fetch real name from backend
      try {
        const me = await getMe()
        localStorage.setItem('userName', me.name)
      } catch {
        localStorage.setItem('userName', email.split('@')[0])
      }
      // Restore householdId from backend
      try {
        const household = await getMyHousehold()
        localStorage.setItem('householdId', household.id)
      } catch {
        // No household yet — user will be prompted on dashboard
        localStorage.removeItem('householdId')
      }
      navigate('/dashboard')
    } catch {
      setError('Invalid email or password.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-bg-base px-4">
      {/* Background grain */}
      <div className="fixed inset-0 opacity-[0.03] pointer-events-none"
        style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg viewBox=\'0 0 256 256\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'noise\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.9\' numOctaves=\'4\' stitchTiles=\'stitch\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23noise)\'/%3E%3C/svg%3E")' }} />

      <div className="w-full max-w-sm animate-fade-up">
        {/* Logo */}
        <div className="text-center mb-10">
          <h1 className="font-display text-5xl text-ink mb-1">Roomly</h1>
          <p className="text-ink-muted text-sm font-body">shared bills, zero drama</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-bg-surface border border-bg-border rounded-2xl p-8 shadow-surface space-y-5">
          <div>
            <label className="block text-xs font-body font-medium text-ink-muted uppercase tracking-widest mb-2">Email</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              placeholder="you@example.com"
              className="w-full bg-bg-elevated border border-bg-border rounded-lg px-4 py-3 text-ink font-body placeholder-ink-faint focus:border-gold transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-body font-medium text-ink-muted uppercase tracking-widest mb-2">Password</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
              placeholder="••••••••"
              className="w-full bg-bg-elevated border border-bg-border rounded-lg px-4 py-3 text-ink font-body placeholder-ink-faint focus:border-gold transition-colors"
            />
          </div>

          {error && (
            <p className="text-rose text-sm font-body bg-rose/10 border border-rose/20 rounded-lg px-4 py-2">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gold hover:bg-gold-glow text-bg-base font-body font-semibold rounded-lg py-3 transition-all duration-200 shadow-gold-sm hover:shadow-gold disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <p className="text-center text-sm text-ink-muted font-body mt-6">
          No account yet?{' '}
          <Link to="/register" className="text-gold hover:text-gold-glow transition-colors">
            Register
          </Link>
        </p>
      </div>
    </div>
  )
}
