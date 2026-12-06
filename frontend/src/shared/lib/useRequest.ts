import { useEffect, useState } from 'react'
import { getErrorMessage } from './getErrorMessage'

export interface RequestState<T> {
    data: T | null
    loading: boolean
    error: string | null
    reload: () => void
}

interface Result<T> {
    request: () => Promise<T>
    attempt: number
    data: T | null
    error: string | null
}

export function useRequest<T>(request: () => Promise<T>): RequestState<T> {
    const [attempt, setAttempt] = useState(0)
    const [result, setResult] = useState<Result<T> | null>(null)

    useEffect(() => {
        let cancelled = false

        request()
            .then((data) => {
                if (!cancelled) setResult({ request, attempt, data, error: null })
            })
            .catch((err: unknown) => {
                if (!cancelled) setResult({ request, attempt, data: null, error: getErrorMessage(err) })
            })

        return () => {
            cancelled = true
        }
    }, [request, attempt])

    const isFresh = result !== null && result.request === request && result.attempt === attempt

    return {
        data: isFresh ? result.data : null,
        error: isFresh ? result.error : null,
        loading: !isFresh,
        reload: () => setAttempt((value) => value + 1),
    }
}
