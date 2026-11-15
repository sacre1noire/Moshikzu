import { Container, Group, Stack, Text, Title, type ContainerProps } from '@mantine/core'
import type { ReactNode } from 'react'

interface PageProps {
    title: ReactNode
    description?: ReactNode
    actions?: ReactNode // кнопки справа от заголовка
    size?: ContainerProps['size']
    children: ReactNode
}

// Общая обёртка для всех страниц: отступы, ширина, заголовок и подзаголовок
function Page({ title, description, actions, size = 'md', children }: PageProps) {
    return (
        <Container size={size} py="xl">
            <Stack>
                <Group justify="space-between" align="flex-start">
                    <div>
                        <Title order={2}>{title}</Title>
                        {description && <Text c="dimmed">{description}</Text>}
                    </div>

                    {actions}
                </Group>

                {children}
            </Stack>
        </Container>
    )
}

export default Page
