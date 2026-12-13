import { Alert, Anchor, Button, Paper, PasswordInput, Stack, TextInput } from '@mantine/core'
import { useForm } from '@mantine/form'
import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { getAuthErrorMessage, register, type Credentials } from '../../features/auth/api'
import { useAuth } from '../../features/auth/context'
import { ApiError } from '../../shared/api/client'
import Page from '../../shared/ui/Page'

function AuthPage({ mode }: { mode: 'login' | 'register' }) {
    const isRegistration = mode === 'register'
    const { user, sessionError, signIn } = useAuth()
    const navigate = useNavigate()
    const { state } = useLocation()
    const from = typeof state?.from === 'string' && /^\/(?![/\\])/.test(state.from) ? state.from : '/'
    const [error, setError] = useState<string | null>(null)
    const form = useForm<Credentials>({
        initialValues: { email: state?.registeredEmail ?? '', password: '' },
        validate: {
            email: (email) => /^\S+@\S+\.\S+$/.test(email.trim()) ? null : 'Введите корректный email',
            password: (password) => {
                if (!password) return 'Введите пароль'
                if (Array.from(password).length > 128) return 'Максимум 128 символов'
                if (isRegistration && Array.from(password).length < 15) return 'Минимум 15 символов'
                return null
            },
        },
    })

    if (user) return <Navigate to={from} replace />

    const submit = async ({ email, password }: Credentials) => {
        setError(null)
        const credentials = { email: email.trim(), password }
        try {
            if (isRegistration) {
                await register(credentials)
                navigate('/login', { replace: true, state: { from, registeredEmail: credentials.email } })
            } else {
                await signIn(credentials)
            }
        } catch (err) {
            if (err instanceof ApiError && err.status === 422) form.setErrors(err.fields)
            setError(getAuthErrorMessage(err))
        }
    }

    return (
        <Page title={isRegistration ? 'Регистрация' : 'Вход в Moshikzu'} size="xs">
            <Paper withBorder p="lg">
                <form onSubmit={form.onSubmit(submit)}>
                    <Stack>
                        {error || sessionError ? <Alert color="red" role="alert">{error ?? sessionError}</Alert> : null}
                        {!error && state?.registeredEmail && <Alert color="green">Аккаунт создан. Войдите в систему.</Alert>}
                        <TextInput
                            label="Email" type="email" autoComplete="username" maxLength={254}
                            {...form.getInputProps('email')}
                        />
                        <PasswordInput
                            label="Пароль"
                            description={isRegistration ? 'От 15 до 128 символов' : undefined}
                            autoComplete={isRegistration ? 'new-password' : 'current-password'}
                            {...form.getInputProps('password')}
                        />
                        <Button type="submit" loading={form.submitting} disabled={user === undefined}>
                            {isRegistration ? 'Создать аккаунт' : 'Войти'}
                        </Button>
                        <Anchor component={Link} to={isRegistration ? '/login' : '/register'} state={{ from }} size="sm">
                            {isRegistration ? 'Уже есть аккаунт? Войти' : 'Создать аккаунт'}
                        </Anchor>
                    </Stack>
                </form>
            </Paper>
        </Page>
    )
}

export default AuthPage
