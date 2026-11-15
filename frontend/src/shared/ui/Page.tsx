import { Container, Stack, Text, Title, type ContainerProps } from '@mantine/core'
import type { ReactNode } from 'react'

interface PageProps {
    title: ReactNode
    description?: ReactNode
    size?: ContainerProps['size']
    children: ReactNode
}

// Общая обёртка для всех страниц: отступы, ширина, заголовок и подзаголовок
function Page({ title, description, size = 'md', children }: PageProps) {
    return (
        <Container size={size} py="xl">
            <Stack>
                <div>
                    <Title order={2}>{title}</Title>
                    {description && <Text c="dimmed">{description}</Text>}
                </div>

                {children}
            </Stack>
        </Container>
    )
}

export default Page
