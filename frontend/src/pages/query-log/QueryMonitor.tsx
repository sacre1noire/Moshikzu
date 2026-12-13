import { Alert, Badge, Button, Center, EmptyState, Group, Loader, Select, Stack, Text } from '@mantine/core'
import { useEffect, useRef, useState } from 'react'
import { getMonitoring, queueML, setMonitoring } from '../../entities/query-log/api'
import type { QueryWindow } from '../../entities/query-log/model'
import { getErrorMessage } from '../../shared/lib/getErrorMessage'
import WindowSamples from './WindowSamples'

const timestamp = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'short', timeStyle: 'medium' })

const mlStates = {
    disabled: { label: 'ML не запускался', color: 'gray' },
    pending: { label: 'ML в очереди', color: 'blue' },
    running: { label: 'ML выполняется', color: 'blue' },
    done: { label: 'ML завершён', color: 'teal' },
    failed: { label: 'Ошибка ML', color: 'red' },
}

function formatWindow(item: QueryWindow): string {
    return `#${item.id} · ${timestamp.format(new Date(item.started_at))} — ${timestamp.format(new Date(item.ended_at))}`
}

function QueryMonitor({ connectionId }: { connectionId: number }) {
    const [data, setData] = useState<Awaited<ReturnType<typeof getMonitoring>> | null>(null)
    const [error, setError] = useState<string | null>(null)
    const [changeError, setChangeError] = useState<string | null>(null)
    const [selected, setSelected] = useState<number | null>(null)
    const [refresh, setRefresh] = useState(0)
    const [changing, setChanging] = useState<'monitor' | 'ml' | null>(null)
    const mutation = useRef<AbortController | null>(null)

    useEffect(() => () => mutation.current?.abort(), [])

    useEffect(() => {
        if (changing) return
        const controller = new AbortController()
        const { signal } = controller
        let timer: number

        async function poll() {
            try {
                const result = await getMonitoring(connectionId, signal, selected ?? undefined)
                if (signal.aborted) return
                setData(result)
                setError(null)
                const processing = result.status.ml_enabled && result.windows.some(
                    (item) => item.ml_status === 'pending' || item.ml_status === 'running',
                )
                if (result.status.enabled || processing) timer = window.setTimeout(poll, 5000)
            } catch (err) {
                if (!signal.aborted) {
                    setError(getErrorMessage(err))
                    timer = window.setTimeout(poll, 10000)
                }
            }
        }

        void poll()
        return () => {
            controller.abort()
            window.clearTimeout(timer)
        }
    }, [connectionId, refresh, changing, selected])

    const change = async (target?: QueryWindow) => {
        if (!data || mutation.current) return
        const controller = new AbortController()
        mutation.current = controller
        setChanging(target ? 'ml' : 'monitor')
        setChangeError(null)
        try {
            if (target) {
                const updated = await queueML(connectionId, target.id, controller.signal)
                if (controller.signal.aborted) return
                setSelected(updated.id)
                setData({ ...data, windows: data.windows.map((item) => item.id === updated.id ? updated : item) })
            } else {
                await setMonitoring(connectionId, !data.status.enabled, controller.signal)
                if (controller.signal.aborted) return
                setSelected(null)
                setData(null)
            }
        } catch (err) {
            if (!controller.signal.aborted) setChangeError(getErrorMessage(err))
        } finally {
            mutation.current = null
            if (!controller.signal.aborted) setChanging(null)
        }
    }

    const status = data?.status
    const windows = data?.windows ?? []
    const latest = status?.enabled ? windows.find((item) => item.stream_id === status.stream_id) : windows[0]
    const current = selected === null ? latest : windows.find((item) => item.id === selected)
    const options = windows.map((item) => ({
        value: String(item.id),
        label: `${formatWindow(item)} · ${mlStates[item.ml_status].label}`,
    }))

    return (
        <Stack>
            <Group justify="space-between">
                <Group gap="xs">
                    {status && (
                        <Badge color={!status.enabled ? 'gray' : status.error_message ? 'red' : 'teal'} variant="light">
                            {!status.enabled ? 'Сбор выключен' : status.error_message ? 'Ошибка сбора' : 'Сбор включён'}
                        </Badge>
                    )}
                    {status?.sampled_at && (
                        <Text size="sm" c="dimmed">Последний отсчёт · {timestamp.format(new Date(status.sampled_at))}</Text>
                    )}
                </Group>
                <Group gap="xs">
                    <Button variant="default" disabled={!!changing} onClick={() => setRefresh((value) => value + 1)}>
                        Обновить
                    </Button>
                    {status && (
                        <Button variant={status.enabled ? 'light' : 'filled'} loading={changing === 'monitor'} disabled={!!changing} onClick={() => change()}>
                            {status.enabled ? 'Остановить сбор' : 'Включить сбор'}
                        </Button>
                    )}
                </Group>
            </Group>
            {error && <Alert color="red" title="Не удалось обновить статистику">{error}</Alert>}
            {changeError && <Alert color="red" onClose={() => setChangeError(null)} withCloseButton>{changeError}</Alert>}
            {status?.error_message && <Alert color="red" title="Сборщик повторит попытку">{status.error_message}</Alert>}
            {!data && !error && <Center py="xl"><Loader /></Center>}
            {windows.length > 0 && (
                <Select
                    label="Интервал наблюдения"
                    searchable
                    allowDeselect={false}
                    data={[{ value: 'latest', label: 'Последний интервал' }, ...options]}
                    disabled={!!changing}
                    value={selected ? String(selected) : 'latest'}
                    onChange={(value) => setSelected(value && value !== 'latest' ? Number(value) : null)}
                />
            )}
            {current ? (
                <>
                    <Group gap="xs">
                        <Text size="sm" c="dimmed">{formatWindow(current)}</Text>
                        <Badge color={mlStates[current.ml_status].color} variant="light">
                            {mlStates[current.ml_status].label}
                        </Badge>
                        {status?.ml_enabled && (current.ml_status === 'failed' || current.ml_status === 'disabled') && (
                            <Button size="xs" variant="light" disabled={!!changing} loading={changing === 'ml'}
                                onClick={() => change(current)}>
                                {current.ml_status === 'failed' ? 'Повторить ML-анализ' : 'Запустить ML-анализ'}
                            </Button>
                        )}
                    </Group>
                    {!status?.ml_enabled && (
                        <Text size="sm" c="dimmed">Для новых оценок ML запустите проект с compose.ml.yaml.</Text>
                    )}
                    {current.ml_error && <Alert color="red" title="Не удалось оценить новизну SQL">{current.ml_error}</Alert>}
                    {status?.enabled && current.stream_id !== status.stream_id && <Text>Архив предыдущего сбора</Text>}
                    {current.skipped > 0 && (
                        <Alert color="yellow">Пропущено записей с неполными счётчиками или неподдерживаемым SQL: {current.skipped}</Alert>
                    )}
                    <WindowSamples connectionId={connectionId} windowId={current.id} mlDone={current.ml_status === 'done'} />
                </>
            ) : status && !status.error_message && (
                <EmptyState
                    title={!status.enabled ? 'Статистики пока нет' : status.sampled_at ? 'Ожидаем второй отсчёт' : 'Ожидаем первый отсчёт'}
                    description={status.enabled ? 'Для расчёта интервала нужны два последовательных отсчёта.' : 'Включите сбор для этой базы данных.'}
                    py="xl"
                />
            )}
        </Stack>
    )
}

export default QueryMonitor
