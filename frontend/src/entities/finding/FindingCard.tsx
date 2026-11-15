import { Anchor, Button, Card, Collapse, Group, Text } from '@mantine/core'
import { IconChevronDown } from '@tabler/icons-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { Finding } from './model'
import SeverityBadge from './SeverityBadge'

interface FindingCardProps {
    finding: Finding
    // Куда ведёт имя таблицы. Адрес передаёт страница: сущность не знает устройства маршрутов
    tableHref?: string
}

// Карточка находки. Описание скрыто, чтобы список был коротким и легко просматривался;
// по кнопке «Подробнее» оно плавно раскрывается
function FindingCard({ finding, tableHref }: FindingCardProps) {
    // Своё состояние у каждой карточки: раскрыта одна — остальные не меняются
    const [opened, setOpened] = useState(false)

    return (
        <Card withBorder padding="lg">
            <Group justify="space-between" mb="xs" wrap="nowrap">
                <Text fw={500}>{finding.title}</Text>
                <SeverityBadge severity={finding.severity} />
            </Group>

            <Group justify="space-between" wrap="nowrap">
                <Text size="sm" c="dimmed">
                    Таблица:{' '}
                    {tableHref ? (
                        <Anchor component={Link} to={tableHref} size="sm">
                            {finding.table_name}
                        </Anchor>
                    ) : (
                        finding.table_name
                    )}
                </Text>

                <Button
                    variant="subtle"
                    size="compact-sm"
                    // (value) => !value: берём предыдущее значение и переворачиваем его
                    onClick={() => setOpened((value) => !value)}
                    aria-expanded={opened}
                    rightSection={
                        // Стрелка поворачивается на 180° — видно, что блок раскрыт.
                        // transition делает поворот плавным
                        <IconChevronDown
                            size={16}
                            style={{
                                transform: opened ? 'rotate(180deg)' : 'none',
                                transition: 'transform 200ms ease',
                            }}
                        />
                    }
                >
                    {opened ? 'Скрыть' : 'Подробнее'}
                </Button>
            </Group>

            {/* Collapse плавно меняет высоту блока от 0 до полной и обратно */}
            <Collapse expanded={opened}>
                <Text size="sm" pt="sm">
                    {finding.description}
                </Text>
            </Collapse>
        </Card>
    )
}

export default FindingCard
