import { Alert, Box, Button, Center, EmptyState, Loader, Stack, Text } from '@mantine/core'
import type { ReactNode } from 'react'
import type { RequestState } from '../lib/useRequest'
import classes from './animations.module.css'

interface DataStateProps<T> {
    request: RequestState<T>
    isEmpty?: (data: NonNullable<T>) => boolean
    emptyTitle?: string
    emptyDescription?: ReactNode
    emptyAction?: ReactNode
    children: (data: NonNullable<T>) => ReactNode
}

function isEmptyList(data: unknown): boolean {
    return Array.isArray(data) && data.length === 0
}

function DataState<T>({
    request,
    isEmpty = isEmptyList,
    emptyTitle = 'Данных пока нет',
    emptyDescription,
    emptyAction,
    children,
}: DataStateProps<T>) {
    const { data, loading, error, reload } = request

    if (loading) {
        return (
            <Center py="xl">
                <Loader />
            </Center>
        )
    }

    if (error !== null) {
        return (
            <Alert color="red" title="Не удалось загрузить данные" className={classes.fadeIn}>
                <Stack gap="sm" align="flex-start">
                    <Text size="sm">{error}</Text>
                    <Button size="xs" color="red" onClick={reload}>
                        Повторить
                    </Button>
                </Stack>
            </Alert>
        )
    }

    if (data === null || data === undefined || isEmpty(data)) {
        return (
            <EmptyState title={emptyTitle} description={emptyDescription} py="xl" className={classes.fadeIn}>
                {emptyAction}
            </EmptyState>
        )
    }

    return <Box className={classes.fadeIn}>{children(data)}</Box>
}

export default DataState
