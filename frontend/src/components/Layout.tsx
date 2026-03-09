import { useEffect, useRef, useState } from 'react'
import { NavLink, useNavigate, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { getHousehold } from '../api/households'

const navItems = [
  { to: '/dashboard', label: 'Overview' },
  { to: '/bills', label: 'Bills' },
  { to: '/household', label: 'Household' },
]

function getUserInitial() {
  const name = localStorage.getItem('userName')
  return name ? name[0].toUpperCase() : 'U'
}

function getUserName() {
  return localStorage.getItem('userName') ?? 'User'
}

export default function Layout({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  const householdId = localStorage.getItem('householdId')
  const { data: household } = useQuery({
    queryKey: ['household', householdId],
    queryFn: () => getHousehold(householdId!),
    retry: false,
    enabled: !!householdId,
  })

  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('householdId')
    localStorage.removeItem('userName')
    navigate('/login')
  }

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  return (
    <div className="min-h-screen bg-bg-base flex flex-col">
      <header className="border-b border-bg-border bg-bg-surface/80 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-4xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-baseline gap-3">
            <span className="font-display text-2xl text-ink">Roomly</span>
            {household && (
              <span className="text-sm text-ink-muted font-body hidden sm:block">
                {household.name}
              </span>
            )}
          </div>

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

            {/* Avatar with dropdown */}
            <div ref={dropdownRef} className="relative ml-3">
              <button
                onClick={() => setOpen(v => !v)}
                className="w-8 h-8 rounded-full bg-bg-elevated border border-bg-border text-ink-muted hover:border-gold/40 hover:text-ink transition-all flex items-center justify-center text-sm font-body font-medium"
              >
                {getUserInitial()}
              </button>

              {open && (
                <div className="absolute right-0 top-10 w-48 bg-bg-surface border border-bg-border rounded-xl shadow-surface py-1 animate-fade-up z-50">
                  <div className="px-4 py-2.5 border-b border-bg-border">
                    <p className="text-xs text-ink-muted font-body">Signed in as</p>
                    <p className="text-sm text-ink font-body font-medium truncate">{getUserName()}</p>
                  </div>
                  <Link
                    to="/profile"
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2 px-4 py-2.5 text-sm font-body text-ink-muted hover:text-ink hover:bg-bg-elevated transition-colors"
                  >
                    Edit profile
                  </Link>
                  <button
                    onClick={logout}
                    className="w-full text-left px-4 py-2.5 text-sm font-body text-rose/80 hover:text-rose hover:bg-rose/5 transition-colors"
                  >
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </nav>
        </div>
      </header>

      <main className="flex-1 max-w-4xl mx-auto w-full px-6 py-8">
        {children}
      </main>
    </div>
  )
}
