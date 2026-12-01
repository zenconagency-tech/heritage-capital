import { createContext, useContext } from 'react'

export type Session = {
  email: string
  signedInAt: number
}

export type AuthContextValue = {
  session: Session | null
  signIn: (email: string) => void
  signOut: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}
