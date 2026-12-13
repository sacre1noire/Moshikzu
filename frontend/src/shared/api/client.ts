interface RequestOptions {
    method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
    body?: unknown
    signal?: AbortSignal
}

const messages: Record<number, string> = {
    401: 'Сессия истекла. Войдите снова.',
    403: 'Доступ запрещён.',
    404: 'Запись не найдена или недоступна.',
    409: 'Действие недоступно в текущем состоянии.',
    422: 'Проверьте значения полей формы.',
    503: 'Сервис временно недоступен. Попробуйте позже.',
}

export class ApiError extends Error {
    readonly status: number
    readonly fields: Record<string, string> = {}

    constructor(status: number, detail?: unknown) {
        super(messages[status] ?? 'Не удалось выполнить запрос. Попробуйте ещё раз.')
        this.status = status
        if (status === 422 && Array.isArray(detail)) {
            for (const issue of detail) {
                if (issue?.loc?.[0] !== 'body' || typeof issue.loc[1] !== 'string') continue
                const field = issue.loc[1]
                this.fields[field] = field === 'email' ? 'Проверьте адрес электронной почты' : 'Проверьте значение поля'
            }
        }
    }
}

// Вход и восстановление сессии используют этот транспорт напрямую, без повтора при 401.
export async function request<T>(path: string, options: RequestOptions = {}, token?: string): Promise<T> {
    const headers = new Headers()
    if (token) headers.set('Authorization', `Bearer ${token}`)
    if (options.body !== undefined) headers.set('Content-Type', 'application/json')

    let response: Response
    try {
        response = await fetch(`/api${path}`, {
            method: options.method,
            headers,
            body: JSON.stringify(options.body),
            signal: options.signal,
        })
    } catch {
        options.signal?.throwIfAborted()
        throw new Error('Нет связи с сервером. Проверьте подключение и повторите запрос.')
    }
    if (!response.ok) {
        const error = response.status === 422 ? await response.json().catch(() => null) : null
        throw new ApiError(response.status, error?.detail)
    }
    if (response.status === 204) return undefined as T
    try {
        return await response.json()
    } catch {
        options.signal?.throwIfAborted()
        throw new Error('Сервер вернул некорректный ответ.')
    }
}

interface ApiSession {
    token: string
    signal: AbortSignal
    renew: () => Promise<void>
    expire: () => void
}

let activeSession: ApiSession | null = null

export function setApiSession(session: ApiSession | null): void {
    activeSession = session
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const session = activeSession
    if (!session) throw new ApiError(401)
    const signal = options.signal ? AbortSignal.any([options.signal, session.signal]) : session.signal
    const send = (token: string) => request<T>(path, { ...options, signal }, token)
    const initialToken = session.token
    try {
        return await send(initialToken)
    } catch (error) {
        if (!(error instanceof ApiError && error.status === 401)) throw error
    }

    // Запоздалый 401 может относиться к токену, который уже обновил другой запрос.
    signal.throwIfAborted()
    if (session.token === initialToken) await session.renew()
    signal.throwIfAborted()
    const retryToken = session.token
    try {
        return await send(retryToken)
    } catch (error) {
        if (error instanceof ApiError && error.status === 401 && session.token === retryToken) session.expire()
        throw error
    }
}
