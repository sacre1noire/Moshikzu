import { Anchor, Button, Card, Collapse, Group, Text } from '@mantine/core'
import { IconChevronDown } from '@tabler/icons-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { findingTableName, type Finding } from './model'
import SeverityBadge from './SeverityBadge'

interface FindingCardProps {
    finding: Finding
    tableHref?: string
}

function FindingCard({ finding, tableHref }: FindingCardProps) {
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
                            {findingTableName(finding)}
                        </Anchor>
                    ) : (
                        findingTableName(finding)
                    )}
                </Text>

                <Button
                    variant="subtle"
                    size="compact-sm"
                    onClick={() => setOpened((value) => !value)}
                    aria-expanded={opened}
                    rightSection={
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

            <Collapse expanded={opened}>
                <Text size="sm" pt="sm">
                    {finding.description}
                </Text>
            </Collapse>
        </Card>
    )
}

export default FindingCard
