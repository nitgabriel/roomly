import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { register } from '../api/auth'

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '', monthlyIncome: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const set = (field: string) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(f => ({ ...f, [field]: e.target.value }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await register({
        ...form,
        monthlyIncome: form.monthlyIncome ? parseFloat(form.monthlyIncome) : undefined
      })
      navigate('/login')
    } catch (err: any) {
      const detail = err?.response?.data?.detail
      setError(detail ?? 'Registration failed. Email may already be in use.')
    } finally {
      setLoading(false)
    }
  }

  const fields = [
    { key: 'name', label: 'Full name', type: 'text', placeholder: 'Gabriel Costa' },
    { key: 'email', label: 'Email', type: 'email', placeholder: 'you@example.com' },
    { key: 'password', label: 'Password', type: 'password', placeholder: '••••••••' },
  ]

  return (
    <div className="min-h-screen flex items-center justify-center bg-bg-base px-4 py-12">
      <div className="fixed inset-0 opacity-[0.03] pointer-events-none"
        style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg viewBox=\'0 0 256 256\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cfilter id=\'noise\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.9\' numOctaves=\'4\' stitchTiles=\'stitch\'/%3E%3C/filter%3E%3Crect width=\'100%25\' height=\'100%25\' filter=\'url(%23noise)\'/%3E%3C/svg%3E")' }} />

      <div className="w-full max-w-sm animate-fade-up">
        <div className="text-center mb-10">
          <h1 className="font-display text-5xl text-ink mb-1">Roomly</h1>
          <p className="text-ink-muted text-sm font-body">create your account</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-bg-surface border border-bg-border rounded-2xl p-8 shadow-surface space-y-5">
          {fields.map(({ key, label, type, placeholder }, i) => (
            <div key={key} className={`animate-fade-up-delay-${i + 1}`}>
              <label className="block text-xs font-body font-medium text-ink-muted uppercase tracking-widest mb-2">{label}</label>
              <input
                type={type}
                value={form[key as keyof typeof form]}
                onChange={set(key)}
                required
                placeholder={placeholder}
                className="w-full bg-bg-elevated border border-bg-border rounded-lg px-4 py-3 text-ink font-body placeholder-ink-faint focus:border-gold transition-colors"
              />
            </div>
          ))}

          <div className="animate-fade-up-delay-4">
            <label className="block text-xs font-body font-medium text-ink-muted uppercase tracking-widest mb-2">
              Monthly income <span className="text-ink-faint normal-case">(optional)</span>
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-muted font-mono text-sm">R$</span>
              <input
                type="number"
                step="0.01"
                min="0"
                value={form.monthlyIncome}
                onChange={set('monthlyIncome')}
                placeholder="0.00"
                className="w-full bg-bg-elevated border border-bg-border rounded-lg pl-10 pr-4 py-3 text-ink font-mono placeholder-ink-faint focus:border-gold transition-colors"
              />
            </div>
            <p className="text-ink-faint text-xs font-body mt-1.5">Used for income-ratio bill splits.</p>
          </div>

          {error && (
            <p className="text-rose text-sm font-body bg-rose/10 border border-rose/20 rounded-lg px-4 py-2">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gold hover:bg-gold-glow text-bg-base font-body font-semibold rounded-lg py-3 transition-all duration-200 shadow-gold-sm hover:shadow-gold disabled:opacity-50 disabled:cursor-not-allowed animate-fade-up-delay-5"
          >
            {loading ? 'Creating account…' : 'Create account'}
          </button>
        </form>

        <p className="text-center text-sm text-ink-muted font-body mt-6">
          Already have an account?{' '}
          <Link to="/login" className="text-gold hover:text-gold-glow transition-colors">Sign in</Link>
        </p>
      </div>
    </div>
  )
}
