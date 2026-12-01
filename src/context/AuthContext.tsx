import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { trackMemberSignIn } from '../services/adminApi'
import { AuthContext } from './authStore'
import type { Session } from './authStore'

const STORAGE_KEY = 'heritage-session'

function readSession(): Session | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Session
    if (parsed && typeof parsed.email === 'string' && parsed.email.trim() !== '') return parsed
  } catch {
    // ignore malformed stored sessions
  }
  return null
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(() => readSession())

  useEffect(() => {
    if (session) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session))
    } else {
      window.localStorage.removeItem(STORAGE_KEY)
    }
  }, [session])

  const signIn = useCallback((email: string) => {
    setSession({ email: email.trim(), signedInAt: Date.now() })
    void trackMemberSignIn(email.trim())
  }, [])

  const signOut = useCallback(() => setSession(null), [])

  const value = useMemo(() => ({ session, signIn, signOut }), [session, signIn, signOut])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
