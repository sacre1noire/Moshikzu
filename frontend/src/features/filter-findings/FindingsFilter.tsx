import { Group, SegmentedControl, TextInput } from '@mantine/core'
import { IconSearch } from '@tabler/icons-react'
import { SEVERITY_LABELS } from '../../entities/finding/model'
import type { FindingsFilterValue, SeverityFilter } from './model'

const SEVERITY_OPTIONS: { value: SeverityFilter; label: string }[] = [
    { value: 'all', label: 'Все' },
    { value: 'high', label: SEVERITY_LABELS.high },
    { value: 'medium', label: SEVERITY_LABELS.medium },
    { value: 'low', label: SEVERITY_LABELS.low },
]

interface FindingsFilterProps {
    value: FindingsFilterValue
    onChange: (value: FindingsFilterValue) => void
}

// «Управляемый» компонент: сам ничего не хранит.
// Текущее значение приходит в value, а при изменении он сообщает новое через onChange.
// Состояние фильтра живёт на странице — она же по нему и фильтрует список.
function FindingsFilter({ value, onChange }: FindingsFilterProps) {
    return (
        <Group align="flex-end">
            <SegmentedControl
                data={SEVERITY_OPTIONS}
                value={value.severity}
                // { ...value, severity } — копия объекта, в которой заменено одно поле.
                // Состояние в React не меняют напрямую, а заменяют новым объектом
                onChange={(severity) => onChange({ ...value, severity })}
            />

            <TextInput
                placeholder="Таблица или название проблемы"
                aria-label="Поиск по находкам"
                leftSection={<IconSearch size={16} />}
                value={value.search}
                onChange={(event) => onChange({ ...value, search: event.currentTarget.value })}
                style={{ flexGrow: 1 }}
            />
        </Group>
    )
}

export default FindingsFilter
