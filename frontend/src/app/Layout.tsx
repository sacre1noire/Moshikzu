import { Alert, Anchor, Button, Container, Group, Paper, Text } from '@mantine/core'
import { IconDatabaseSearch } from '@tabler/icons-react'
import { useState } from 'react'
import { Link, Outlet } from 'react-router-dom'
import { getAuthErrorMessage } from '../features/auth/api'
import { useAuth } from '../features/auth/context'
import ThemeToggle from '../features/toggle-theme/ThemeToggle'
import NavButton from '../shared/ui/NavButton'

function Layout() {
    const { user, signOut } = useAuth()
    const [signingOut, setSigningOut] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const handleSignOut = async () => {
        setSigningOut(true)
        setError(null)
        try {
            await signOut()
        } catch (err) {
            setError(getAuthErrorMessage(err))
        } finally {
            setSigningOut(false)
        }
    }

    return (
        <>
            <Paper shadow="sm" withBorder>
                <Container size="xl">
                    <Group justify="space-between" align="center" gap="sm" py="sm">
                        <Group gap="xs" style={user ? { flex: '1 1 42rem', minWidth: 0 } : undefined}>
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

                            {user && (
                                <>
                                    <NavButton to="/">Подключения</NavButton>
                                    <NavButton to="/connections/new">Новое подключение</NavButton>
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
                                </>
                            )}
                            {user === null && (
                                <>
                                    <NavButton to="/login">Войти</NavButton>
                                    <NavButton to="/register">Регистрация</NavButton>
                                </>
                            )}
                        </Group>

                        <Group gap="xs" wrap="nowrap" ml="auto">
                            {user && (
                                <>
                                    <Text size="sm" c="dimmed" maw={145} truncate title={user.email}>
                                        {user.email}
                                    </Text>
                                    <Button variant="subtle" size="xs" onClick={handleSignOut} loading={signingOut}>
                                        Выйти
                                    </Button>
                                </>
                            )}
                            <ThemeToggle />
                        </Group>
                    </Group>
                </Container>
            </Paper>

            {error && (
                <Container size="lg" mt="sm">
                    <Alert color="red" role="alert">{error}</Alert>
                </Container>
            )}
            <Outlet />
        </>
    )
}

export default Layout
