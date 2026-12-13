import { Alert, Button, Stack } from '@mantine/core'
import { useEffect, useRef, useState } from 'react'
import { checkConnection } from '../../entities/connection/api'
import type { ConnectionCheck } from '../../entities/connection/model'
import { getErrorMessage } from '../../shared/lib/getErrorMessage'

function CheckConnection({ id }: { id: number }) {
    const [result, setResult] = useState<ConnectionCheck | null>(null)
    const [checking, setChecking] = useState(false)
    const pending = useRef<AbortController | null>(null)

    useEffect(() => () => pending.current?.abort(), [])

    const check = async () => {
        const controller = new AbortController()
        pending.current = controller
        setChecking(true)
        setResult(null)
        try {
            const response = await checkConnection(id, controller.signal)
            if (!controller.signal.aborted) setResult(response)
        } catch (error) {
            if (!controller.signal.aborted) setResult({ reachable: false, message: getErrorMessage(error) })
        } finally {
            if (!controller.signal.aborted) setChecking(false)
        }
    }

    return (
        <Stack gap="xs" align="flex-start">
            <Button variant="light" onClick={check} loading={checking}>Проверить подключение</Button>
            {result && (
                <Alert color={result.reachable ? 'green' : 'red'} role="status" onClose={() => setResult(null)} withCloseButton>
                    {result.message}
                </Alert>
            )}
        </Stack>
    )
}

export default CheckConnection
