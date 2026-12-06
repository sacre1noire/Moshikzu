import { Container, Group, Stack, Text, Title, type ContainerProps } from '@mantine/core'
import type { ReactNode } from 'react'
import classes from './animations.module.css'

interface PageProps {
    title: ReactNode
    description?: ReactNode
    actions?: ReactNode
    size?: ContainerProps['size']
    children: ReactNode
}

function Page({ title, description, actions, size = 'md', children }: PageProps) {
    return (
        <Container size={size} py="xl" className={classes.fadeIn}>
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
