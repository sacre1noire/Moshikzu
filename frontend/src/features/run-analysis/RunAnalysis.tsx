import { Alert, Button, Group, Loader, Stack, Text } from '@mantine/core'
import { useEffect, useRef, useState } from 'react'
import { getRun, startAnalysis } from '../../entities/run/api'
import { RUN_STATUS_LABELS, type AnalysisRun } from '../../entities/run/model'
import { ApiError } from '../../shared/api/client'
import { getErrorMessage } from '../../shared/lib/getErrorMessage'

interface RunAnalysisProps {
    connectionId: number
    runs: AnalysisRun[]
    reload: () => void
}

function RunAnalysis({ connectionId, runs, reload }: RunAnalysisProps) {
    const active = runs.find((run) => run.automatic && (run.status === 'pending' || run.status === 'running'))
    const [starting, setStarting] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const submission = useRef<AbortController | null>(null)

    useEffect(() => () => submission.current?.abort(), [])

    useEffect(() => {
        if (!active) return
        const controller = new AbortController()
        const { signal } = controller
        let timer: number

        async function poll(run: AnalysisRun) {
            try {
                const current = await getRun(run.id, signal)
                if (signal.aborted) return
                if (current.status !== run.status) {
                    reload()
                    return
                }
                timer = window.setTimeout(() => poll(run), 2000)
            } catch (err) {
                if (!signal.aborted) setError(getErrorMessage(err))
            }
        }

        timer = window.setTimeout(() => poll(active), 2000)
        return () => {
            window.clearTimeout(timer)
            controller.abort()
        }
    }, [active, reload])

    const start = async () => {
        if (submission.current || active) return
        const controller = new AbortController()
        submission.current = controller
        setStarting(true)
        setError(null)
        try {
            await startAnalysis(connectionId, controller.signal)
            if (!controller.signal.aborted) reload()
        } catch (err) {
            if (controller.signal.aborted) return
            // В другой вкладке уже могли запустить анализ этого подключения.
            if (err instanceof ApiError && err.status === 409) reload()
            else setError(getErrorMessage(err))
        } finally {
            submission.current = null
            if (!controller.signal.aborted) setStarting(false)
        }
    }

    return (
        <Stack gap="sm">
            <Group>
                <Button onClick={start} loading={starting} disabled={Boolean(active) || Boolean(error)}>
                    Запустить анализ
                </Button>
                {active && !error && (
                    <Group gap="xs" role="status">
                        <Loader size="xs" />
                        <Text size="sm">Анализ #{active.id} · {RUN_STATUS_LABELS[active.status]}</Text>
                    </Group>
                )}
            </Group>
            {error && (
                <Alert color="red" role="alert" title={active ? 'Не удалось обновить статус' : 'Не удалось подтвердить запуск'}>
                    <Stack gap="xs" align="flex-start">
                        {error}
                        <Button variant="light" size="xs" onClick={reload}>Обновить историю</Button>
                    </Stack>
                </Alert>
            )}
        </Stack>
    )
}

export default RunAnalysis
