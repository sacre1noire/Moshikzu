import { useCallback, useEffect, useState } from 'react'
import { getErrorMessage } from './getErrorMessage'

export interface RequestState<T> {
    data: T | null
    loading: boolean
    error: string | null
    reload: () => void
}

interface Result<T> {
    request: (signal: AbortSignal) => Promise<T>
    attempt: number
    data: T | null
    error: string | null
}

export function useRequest<T>(request: (signal: AbortSignal) => Promise<T>): RequestState<T> {
    const [attempt, setAttempt] = useState(0)
    const reload = useCallback(() => setAttempt((value) => value + 1), [])
    const [result, setResult] = useState<Result<T> | null>(null)

    useEffect(() => {
        const controller = new AbortController()
        const { signal } = controller

        request(signal)
            .then((data) => {
                if (!signal.aborted) setResult({ request, attempt, data, error: null })
            })
            .catch((err: unknown) => {
                if (!signal.aborted) setResult({ request, attempt, data: null, error: getErrorMessage(err) })
            })

        return () => controller.abort()
    }, [request, attempt])

    const isFresh = result !== null && result.request === request && result.attempt === attempt

    return {
        data: isFresh ? result.data : null,
        error: isFresh ? result.error : null,
        loading: !isFresh,
        reload,
    }
}
