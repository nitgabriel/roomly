import { NavLink, useNavigate } from 'react-router-dom'

const navItems = [
  { to: '/dashboard', label: 'Overview' },
  { to: '/bills', label: 'Bills' },
  { to: '/household', label: 'Household' },
]

function getUserInitial() {
  const name = localStorage.getItem('userName')
  return name ? name[0].toUpperCase() : 'U'
}

export default function Layout({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate()

  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('householdId')
    localStorage.removeItem('userName')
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
                  `relative px-3 py-1.5 rounded-lg text-sm font-body transition-colors ${
                    isActive ? 'text-ink' : 'text-ink-muted hover:text-ink'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {label}
                    {isActive && (
                      <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-4 h-0.5 bg-gold rounded-full" />
                    )}
                  </>
                )}
              </NavLink>
            ))}

            {/* User avatar + sign out */}
            <button
              onClick={logout}
              title="Sign out"
              className="ml-3 w-8 h-8 rounded-full bg-bg-elevated border border-bg-border text-ink-muted hover:border-rose/40 hover:text-rose transition-all flex items-center justify-center text-sm font-body font-medium"
            >
              {getUserInitial()}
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
