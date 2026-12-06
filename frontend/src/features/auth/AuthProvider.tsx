import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AuthError, getCurrentUser, login, logout, refresh, type AccessToken, type Credentials, type User } from './api'
import { AuthContext } from './context'

interface Session {
    user: User
    token: AccessToken
}

function AuthProvider({ children }: { children: ReactNode }) {
    const [session, setSession] = useState<Session | null>()
    const [sessionError, setSessionError] = useState<string | null>(null)
    const refreshRequest = useRef<AbortController | null>(null)

    useEffect(() => {
        if (session === null) return

        const controller = new AbortController()
        refreshRequest.current = controller
        const renewSession = async () => {
            try {
                const token = await refresh(controller.signal)
                const user = await getCurrentUser(token.access_token, controller.signal)
                if (!controller.signal.aborted) setSession({ user, token })
            } catch (error) {
                if (controller.signal.aborted) return
                if (!(error instanceof AuthError && error.status === 401)) {
                    setSessionError('Не удалось восстановить сессию. Попробуйте войти снова.')
                }
                setSession(null)
            }
        }

        // При открытии страницы восстанавливаем сессию сразу. Затем обновляем JWT до истечения.
        const lifetime = session ? session.token.expires_in * 1000 : 0
        const delay = lifetime - Math.min(5000, lifetime / 2)
        const timer = window.setTimeout(renewSession, delay)
        return () => {
            window.clearTimeout(timer)
            controller.abort()
        }
    }, [session])

    const signIn = async (credentials: Credentials) => {
        const token = await login(credentials)
        const user = await getCurrentUser(token.access_token)
        setSessionError(null)
        setSession({ user, token })
    }

    const signOut = async () => {
        await logout()
        refreshRequest.current?.abort()
        setSessionError(null)
        setSession(null)
    }

    return (
        <AuthContext.Provider value={{ user: session && session.user, sessionError, signIn, signOut }}>
            {children}
        </AuthContext.Provider>
    )
}

export default AuthProvider
