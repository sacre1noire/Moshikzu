import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { ApiError, setApiSession } from '../../shared/api/client'
import { getCurrentUser, login, logout, refresh, type AccessToken, type Credentials, type User } from './api'
import { AuthContext } from './context'

function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>()
    const [sessionError, setSessionError] = useState<string | null>(null)
    const current = useRef<AbortController | null>(null)

    const clearSession = useCallback((message: string | null) => {
        current.current?.abort()
        current.current = null
        setApiSession(null)
        setUser(null)
        setSessionError(message)
    }, [])

    const startSession = useCallback(async (credentials?: Credentials) => {
        current.current?.abort()
        const controller = new AbortController()
        current.current = controller
        const { signal } = controller
        const initial = credentials ? await login(credentials) : await refresh(signal)
        const account = await getCurrentUser(initial.access_token, signal)
        signal.throwIfAborted()

        let timer: number
        let pending: Promise<void> | null = null
        const session = {
            token: initial.access_token,
            signal,
            renew() {
                pending ??= renewToken().finally(() => {
                    pending = null
                })
                return pending
            },
            expire() {
                if (!signal.aborted) clearSession('Сессия истекла. Войдите снова.')
            },
        }

        function schedule(token: AccessToken) {
            window.clearTimeout(timer)
            const lifetime = token.expires_in * 1000
            timer = window.setTimeout(() => {
                // Ошибку фонового обновления показывает форма входа.
                void session.renew().catch(() => {})
            }, lifetime - Math.min(5000, lifetime / 2))
        }

        async function renewToken() {
            try {
                const token = await refresh(signal)
                const renewedAccount = await getCurrentUser(token.access_token, signal)
                signal.throwIfAborted()
                // В другой вкладке могли войти под другим аккаунтом.
                if (renewedAccount.id !== account.id) throw new ApiError(401)
                session.token = token.access_token
                schedule(token)
            } catch (error) {
                if (!signal.aborted) {
                    if (error instanceof ApiError && error.status === 401) session.expire()
                    else clearSession('Не удалось обновить сессию. Попробуйте войти снова.')
                }
                throw error
            }
        }

        signal.addEventListener('abort', () => window.clearTimeout(timer), { once: true })
        setApiSession(session)
        schedule(initial)
        setSessionError(null)
        setUser(account)
    }, [clearSession])

    useEffect(() => {
        let disposed = false
        // В StrictMode первая проверочная подписка снимается до начала запроса.
        void Promise.resolve().then(() => {
            if (!disposed) return startSession()
        }).catch((error: unknown) => {
            if (disposed) return
            const missing = error instanceof ApiError && error.status === 401
            clearSession(missing ? null : 'Не удалось восстановить сессию. Попробуйте войти снова.')
        })
        return () => {
            disposed = true
            current.current?.abort()
            setApiSession(null)
        }
    }, [startSession, clearSession])

    const signOut = async () => {
        const previous = current.current
        await logout()
        if (previous === current.current) clearSession(null)
    }

    return (
        <AuthContext.Provider value={{ user, sessionError, signIn: startSession, signOut }}>
            {children}
        </AuthContext.Provider>
    )
}

export default AuthProvider
