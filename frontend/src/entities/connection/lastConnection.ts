const STORAGE_KEY = 'moshikzu:last-connection-id'

export function forgetLastConnection(id: number): void {
    try {
        if (getLastConnectionId() === id) localStorage.removeItem(STORAGE_KEY)
    } catch {
    }
}

export function rememberLastConnection(id: number): void {
    try {
        localStorage.setItem(STORAGE_KEY, String(id))
    } catch {
    }
}

export function getLastConnectionId(): number | null {
    try {
        const value = localStorage.getItem(STORAGE_KEY)
        return value === null ? null : Number(value)
    } catch {
        return null
    }
}
