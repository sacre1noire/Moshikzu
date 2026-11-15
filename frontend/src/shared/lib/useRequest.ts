import { useEffect, useState } from 'react'

// То, что хук отдаёт странице
export interface RequestState<T> {
    data: T | null // данные; null — пока не загрузились или была ошибка
    loading: boolean // идёт загрузка
    error: string | null // текст ошибки; null — ошибки нет
    reload: () => void // загрузить заново (кнопка «Повторить», обновление после удаления)
}

// Ответ сервера + «для какого запроса он получен»
interface Result<T> {
    request: () => Promise<T>
    attempt: number
    data: T | null
    error: string | null
}

// Загружает данные функцией request и отдаёт три состояния: загрузка, ошибка, данные.
// ВАЖНО: request должен быть «стабильным» — функцией из api.ts или обёрнутым в useCallback.
// Иначе на каждой отрисовке будет новая функция, эффект запустится снова — и так бесконечно.
export function useRequest<T>(request: () => Promise<T>): RequestState<T> {
    // Номер попытки: увеличиваем его, чтобы загрузить данные ещё раз
    const [attempt, setAttempt] = useState(0)
    // Последний полученный ответ (null — ещё ни одного)
    const [result, setResult] = useState<Result<T> | null>(null)

    useEffect(() => {
        // Если пользователь ушёл со страницы (или параметры сменились) до ответа,
        // старый ответ нужно выбросить, а не записывать в состояние
        let cancelled = false

        request()
            .then((data) => {
                if (!cancelled) setResult({ request, attempt, data, error: null })
            })
            .catch((err: unknown) => {
                const message = err instanceof Error ? err.message : 'Неизвестная ошибка'
                if (!cancelled) setResult({ request, attempt, data: null, error: message })
            })

        // Функция очистки: React вызывает её перед следующим запуском эффекта и при уходе со страницы
        return () => {
            cancelled = true
        }
    }, [request, attempt])

    // «Загрузка» не хранится отдельно, а вычисляется:
    // если последний ответ получен не для текущего запроса (или ответа ещё нет) — значит, ждём новый.
    const isFresh = result !== null && result.request === request && result.attempt === attempt

    return {
        data: isFresh ? result.data : null,
        error: isFresh ? result.error : null,
        loading: !isFresh,
        reload: () => setAttempt((value) => value + 1),
    }
}
