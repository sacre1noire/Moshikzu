import { createContext, useContext } from 'react'
import type { Credentials, User } from './api'

interface AuthContextValue {
    user: User | null | undefined
    sessionError: string | null
    signIn: (credentials: Credentials) => Promise<void>
    signOut: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
    const context = useContext(AuthContext)
    if (context === null) {
        throw new Error('useAuth requires AuthProvider')
    }
    return context
}
