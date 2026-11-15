import { Alert, Box, Button, Center, EmptyState, Loader, Stack, Text } from '@mantine/core'
import type { ReactNode } from 'react'
import type { RequestState } from '../lib/useRequest'
import classes from './animations.module.css'

interface DataStateProps<T> {
    request: RequestState<T>
    // Как понять, что данных нет. По умолчанию — пустой список
    isEmpty?: (data: NonNullable<T>) => boolean
    emptyTitle?: string
    emptyDescription?: ReactNode
    emptyAction?: ReactNode // например, кнопка «Добавить»
    // Что рисовать, когда данные есть. Это функция, а не обычные children:
    // так данные точно не null, и страница не упадёт, обращаясь к ним во время загрузки.
    // NonNullable<T> — тот же тип T, но без null
    children: (data: NonNullable<T>) => ReactNode
}

function isEmptyList(data: unknown): boolean {
    return Array.isArray(data) && data.length === 0
}

// Показывает одно из четырёх: загрузку, ошибку, «пусто» или сами данные.
// Порядок проверок важен: сначала загрузка, потом ошибка, потом пустота.
// Всё, что приходит на смену индикатору загрузки, появляется плавно (fadeIn),
// чтобы содержимое не «выпрыгивало» резко.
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

    // После этой проверки TypeScript знает, что дальше data — не null и не undefined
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
