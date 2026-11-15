// Какое подключение пользователь открывал последним.
// Нужно пунктам меню «Граф схемы», «Находки», «Журнал запросов»: они ведут
// на вкладку именно этого подключения.
// Храним в localStorage — значение переживает перезагрузку страницы.
const STORAGE_KEY = 'moshikzu:last-connection-id'

export function rememberLastConnection(id: number): void {
    try {
        localStorage.setItem(STORAGE_KEY, String(id))
    } catch {
        // localStorage может быть недоступен (например, запрещён в настройках браузера) —
        // тогда просто не запоминаем, приложение работает дальше
    }
}

// null — ещё ничего не запоминали (или хранилище недоступно)
export function getLastConnectionId(): number | null {
    try {
        const value = localStorage.getItem(STORAGE_KEY)
        return value === null ? null : Number(value)
    } catch {
        return null
    }
}
