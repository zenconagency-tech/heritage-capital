import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { adminEnabled, adminLogin, adminLogout, fetchAdminSession } from '../services/adminApi'
import type { AdminSession } from '../services/adminApi'
import { AdminAuthContext } from './adminStore'

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AdminSession | null>(null)
  const [loading, setLoading] = useState(adminEnabled)

  useEffect(() => {
    if (!adminEnabled) return
    let active = true
    fetchAdminSession().then(({ data }) => {
      if (!active) return
      setSession(data && data.isAdmin ? data : null)
      setLoading(false)
    })
    return () => {
      active = false
    }
  }, [])

  const signIn = useCallback(async (email: string, password: string) => {
    const { data, error } = await adminLogin(email, password)
    if (error) return { ok: false, error: error.message }
    setSession(data && data.isAdmin ? data : null)
    return { ok: true }
  }, [])

  const signOut = useCallback(async () => {
    await adminLogout()
    setSession(null)
  }, [])

  const value = useMemo(() => ({ session, loading, signIn, signOut }), [session, loading, signIn, signOut])

  return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>
}
