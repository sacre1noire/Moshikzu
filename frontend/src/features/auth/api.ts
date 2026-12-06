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

export class AuthError extends Error {
    readonly status: number

    constructor(status: number) {
        super(`Auth API returned ${status}`)
        this.status = status
    }
}

async function request(path: string, init?: RequestInit): Promise<Response> {
    const response = await fetch(`/api/auth${path}`, init)
    if (!response.ok) {
        throw new AuthError(response.status)
    }
    return response
}

function sendCredentials(path: string, credentials: Credentials): Promise<Response> {
    return request(path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credentials),
    })
}

export async function register(credentials: Credentials): Promise<void> {
    await sendCredentials('/register', credentials)
}

export async function login(credentials: Credentials): Promise<AccessToken> {
    const response = await sendCredentials('/login', credentials)
    return response.json()
}

export async function refresh(signal: AbortSignal): Promise<AccessToken> {
    const response = await request('/refresh', { method: 'POST', signal })
    return response.json()
}

export async function getCurrentUser(token: string, signal?: AbortSignal): Promise<User> {
    const response = await request('/me', {
        headers: { Authorization: `Bearer ${token}` },
        signal,
    })
    return response.json()
}

export async function logout(): Promise<void> {
    await request('/logout', { method: 'POST' })
}

export function getAuthErrorMessage(error: unknown): string {
    if (error instanceof AuthError) {
        if (error.status === 401) return 'Проверьте email и пароль.'
        if (error.status === 409) return 'Аккаунт с таким email уже существует.'
        if (error.status === 422) return 'Проверьте значения полей формы.'
    }
    return 'Не удалось выполнить запрос. Попробуйте ещё раз.'
}
