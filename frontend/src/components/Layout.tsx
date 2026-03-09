import { NavLink, useNavigate } from 'react-router-dom'

const navItems = [
  { to: '/dashboard', label: 'Overview' },
  { to: '/bills', label: 'Bills' },
  { to: '/household', label: 'Household' },
]

export default function Layout({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate()

  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('householdId')
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-bg-base flex flex-col">
      <header className="border-b border-bg-border bg-bg-surface/80 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-4xl mx-auto px-6 h-14 flex items-center justify-between">
          <span className="font-display text-2xl text-ink">Roomly</span>
          <nav className="flex items-center gap-1">
            {navItems.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `px-3 py-1.5 rounded-lg text-sm font-body transition-colors ${
                    isActive
                      ? 'bg-bg-elevated text-ink'
                      : 'text-ink-muted hover:text-ink'
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
            <button
              onClick={logout}
              className="ml-3 px-3 py-1.5 text-sm font-body text-ink-muted hover:text-rose transition-colors"
            >
              Sign out
            </button>
          </nav>
        </div>
      </header>

      <main className="flex-1 max-w-4xl mx-auto w-full px-6 py-8">
        {children}
      </main>
    </div>
  )
}
