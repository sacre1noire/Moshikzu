import { Card, Text } from '@mantine/core'
import type { ReactNode } from 'react'

interface StatCardProps {
    value: ReactNode
    label: string
}

function StatCard({ value, label }: StatCardProps) {
    return (
        <Card withBorder>
            <Text size="xl" fw={700}>
                {value}
            </Text>

            <Text size="sm" c="dimmed">
                {label}
            </Text>
        </Card>
    )
}

export default StatCard
