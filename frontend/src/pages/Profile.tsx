import { useEffect, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getMe, updateMe } from '../api/user'
import Layout from '../components/Layout'
import { useAppToast } from '../App'

export default function Profile() {
  const queryClient = useQueryClient()
  const { toast } = useAppToast()

  const { data: profile, isLoading } = useQuery({
    queryKey: ['me'],
    queryFn: getMe,
  })

  const [name, setName] = useState('')
  const [income, setIncome] = useState('')

  // Populate form when profile loads
  useEffect(() => {
    if (profile) {
      setName(profile.name)
      setIncome(profile.monthlyIncome != null ? String(profile.monthlyIncome) : '')
    }
  }, [profile])

  const mutation = useMutation({
    mutationFn: () => updateMe({
      name: name.trim() || undefined,
      monthlyIncome: income !== '' ? parseFloat(income) : null,
    }),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ['me'] })
      localStorage.setItem('userName', updated.name)
      toast('Profile updated', 'success')
    },
    onError: () => toast('Failed to update profile', 'error'),
  })

  return (
    <Layout>
      <div className="max-w-md space-y-6 animate-fade-up">
        <h1 className="font-display text-3xl text-ink">Profile</h1>

        {isLoading ? (
          <div className="flex justify-center py-12">
            <div className="w-6 h-6 border-2 border-gold border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <div className="bg-bg-surface border border-bg-border rounded-2xl p-6 space-y-5 shadow-surface">

            {/* Email (read-only) */}
            <div>
              <label className="label-style">Email</label>
              <p className="text-ink font-body px-4 py-3 bg-bg-elevated border border-bg-border rounded-lg opacity-60 select-all">
                {profile?.email}
              </p>
            </div>

            {/* Name */}
            <div>
              <label className="label-style">Name</label>
              <input
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Your name"
                className="input-style"
              />
            </div>

            {/* Monthly income */}
            <div>
              <label className="label-style">
                Monthly income <span className="text-ink-faint normal-case">(optional)</span>
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-muted font-mono text-sm">R$</span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={income}
                  onChange={e => setIncome(e.target.value)}
                  placeholder="0.00"
                  className="input-style pl-10 font-mono"
                />
              </div>
              <p className="text-xs text-ink-faint font-body mt-1.5">
                Used to calculate income-ratio bill splits.
              </p>
            </div>

            <button
              onClick={() => mutation.mutate()}
              disabled={mutation.isPending || !name.trim()}
              className="w-full btn-gold py-3"
            >
              {mutation.isPending ? 'Saving…' : 'Save changes'}
            </button>
          </div>
        )}
      </div>
    </Layout>
  )
}
