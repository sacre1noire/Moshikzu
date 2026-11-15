import { Container, Group, Paper, Text } from '@mantine/core'
import { Outlet } from 'react-router-dom'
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
                            <Text fw={700} mr="sm">
                                Moshikzu
                            </Text>

                            <NavButton to="/">Подключения</NavButton>
                            <NavButton to="/connections/new">Новое подключение</NavButton>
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
