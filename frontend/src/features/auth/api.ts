import { ApiError, request } from '../../shared/api/client'
import { getErrorMessage } from '../../shared/lib/getErrorMessage'

export interface Credentials {
    email: string
    password: string
}

export interface User {
    id: number
    email: string
    created_at: string
}

export interface AccessToken {
    access_token: string
    expires_in: number
}

export async function register(credentials: Credentials): Promise<void> {
    await request<User>('/auth/register', { method: 'POST', body: credentials })
}

export function login(credentials: Credentials): Promise<AccessToken> {
    return request('/auth/login', { method: 'POST', body: credentials })
}

export function refresh(signal: AbortSignal): Promise<AccessToken> {
    return request('/auth/refresh', { method: 'POST', signal })
}

export function getCurrentUser(token: string, signal?: AbortSignal): Promise<User> {
    return request('/auth/me', { signal }, token)
}

export function logout(): Promise<void> {
    return request('/auth/logout', { method: 'POST' })
}

export function getAuthErrorMessage(error: unknown): string {
    if (error instanceof ApiError) {
        if (error.status === 401) return 'Проверьте email и пароль.'
        if (error.status === 409) return 'Аккаунт с таким email уже существует.'
    }
    return getErrorMessage(error)
}
