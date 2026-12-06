const STORAGE_KEY = 'moshikzu:last-connection-id'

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
