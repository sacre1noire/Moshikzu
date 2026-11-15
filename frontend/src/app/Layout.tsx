import { Anchor, Container, Group, Paper } from '@mantine/core'
import { IconDatabaseSearch } from '@tabler/icons-react'
import { Link, Outlet } from 'react-router-dom'
import ThemeToggle from '../features/toggle-theme/ThemeToggle'
import NavButton from '../shared/ui/NavButton'

// Общий каркас: шапка с меню сверху, ниже — текущая страница (<Outlet/>)
function Layout() {
    return (
        <>
            <Paper shadow="sm" withBorder>
                <Container size="xl">
                    {/* nowrap снаружи: кнопка темы всегда справа; ссылки внутри переносятся на узком экране */}
                    <Group justify="space-between" align="flex-start" wrap="nowrap" py="sm">
                        <Group gap="xs">
                            {/* Название приложения — ссылка на главную, как принято на сайтах */}
                            <Anchor
                                component={Link}
                                to="/"
                                underline="never"
                                c="inherit"
                                fw={700}
                                mr="sm"
                                aria-label="Moshikzu — на главную"
                            >
                                <Group gap={6} wrap="nowrap">
                                    <IconDatabaseSearch size={20} />
                                    Moshikzu
                                </Group>
                            </Anchor>

                            <NavButton to="/">Подключения</NavButton>
                            <NavButton to="/connections/new">Новое подключение</NavButton>

                            {/* Пункты из лабы 1. Ведут на вкладку последнего открытого подключения
                                (см. ConnectionRedirectPage) и подсвечиваются, когда эта вкладка открыта */}
                            <NavButton to="/schema-graph" match="/connections/:connectionId/schema">
                                Граф схемы
                            </NavButton>
                            <NavButton to="/findings" match="/connections/:connectionId/findings">
                                Находки
                            </NavButton>
                            <NavButton to="/query-log" match="/connections/:connectionId/query-log">
                                Журнал запросов
                            </NavButton>

                            <NavButton to="/compare">Сравнение</NavButton>
                        </Group>

                        <ThemeToggle />
                    </Group>
                </Container>
            </Paper>

            <Outlet />
        </>
    )
}

export default Layout
