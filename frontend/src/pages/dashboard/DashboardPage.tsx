import { Card, SimpleGrid, Text } from '@mantine/core'
import Page from '../../shared/ui/Page'

interface DashboardStats {
    totalTables: number
    findingsBySeverity: {
        high: number
        medium: number
        low: number
    }
    lastAnalyzedAt: string
}

const stats: DashboardStats = {
    totalTables: 12,

    findingsBySeverity: {
        high: 2,
        medium: 4,
        low: 3,
    },

    lastAnalyzedAt: 'Сегодня, 18:30',
}

function DashboardPage() {
    return (
        <Page title="Главная" description="Сводка по состоянию базы данных" size="lg">
            <SimpleGrid cols={{ base: 1, sm: 3 }}>
                <Card withBorder>
                    <Text size="xl" fw={700}>
                        {stats.totalTables}
                    </Text>

                    <Text size="sm" c="dimmed">
                        Всего таблиц
                    </Text>
                </Card>

                <Card withBorder>
                    <Text size="xl" fw={700}>
                        {
                            stats.findingsBySeverity.high +
                            stats.findingsBySeverity.medium +
                            stats.findingsBySeverity.low
                        }
                    </Text>

                    <Text size="sm" c="dimmed">
                        Найдено проблем
                    </Text>
                </Card>

                <Card withBorder>
                    <Text size="xl" fw={700}>
                        {stats.lastAnalyzedAt}
                    </Text>

                    <Text size="sm" c="dimmed">
                        Последний анализ
                    </Text>
                </Card>
            </SimpleGrid>
        </Page>
    )
}

export default DashboardPage
