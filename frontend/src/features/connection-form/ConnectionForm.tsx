import { Alert, Button, Group, NumberInput, PasswordInput, Stack, TextInput } from '@mantine/core'
import { useForm } from '@mantine/form'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { createConnection, updateConnection } from '../../entities/connection/api'
import type { Connection, ConnectionCreate } from '../../entities/connection/model'
import { ApiError } from '../../shared/api/client'
import { getErrorMessage } from '../../shared/lib/getErrorMessage'
import classes from '../../shared/ui/animations.module.css'

interface FormValues {
    name: string
    host: string
    port: number | string
    database: string
    username: string
    password: string
}

interface ConnectionFormProps {
    connection?: Connection
    onSaved: (connection: Connection) => void
}

function required(message: string) {
    return (value: string) => (value.trim() ? null : message)
}

function ConnectionForm({ connection, onSaved }: ConnectionFormProps) {
    const [submitError, setSubmitError] = useState<string | null>(null)

    const form = useForm<FormValues>({
        initialValues: {
            name: connection?.name ?? '',
            host: connection?.host ?? '',
            port: connection?.port ?? 5432,
            database: connection?.database ?? '',
            username: connection?.username ?? '',
            password: '',
        },

        validateInputOnBlur: true,

        validate: {
            name: required('Введите название подключения'),
            host: (value) => {
                if (!value.trim()) return 'Введите хост'
                if (/\s/.test(value.trim())) return 'Хост не может содержать пробелы'
                return null
            },
            port: (value) =>
                typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 65535
                    ? null
                    : 'Порт — целое число от 1 до 65535',
            database: required('Введите название базы данных'),
            username: required('Введите пользователя'),
            password: (value) => {
                if (connection && value === '') return null
                return value.trim() ? null : 'Введите пароль'
            },
        },
    })

    const handleSubmit = async (values: FormValues) => {
        setSubmitError(null)

        try {
            const data: ConnectionCreate = {
                name: values.name.trim(),
                host: values.host.trim(),
                port: Number(values.port),
                database: values.database.trim(),
                username: values.username.trim(),
                password: values.password,
            }
            if (!connection) {
                onSaved(await createConnection(data))
                return
            }

            const changes: Partial<ConnectionCreate> = {}
            for (const field of ['name', 'host', 'database', 'username'] as const) {
                if (data[field] !== connection[field]) changes[field] = data[field]
            }
            if (data.port !== connection.port) changes.port = data.port
            if (data.password) changes.password = data.password
            onSaved(Object.keys(changes).length ? await updateConnection(connection.id, changes) : connection)
        } catch (error) {
            if (error instanceof ApiError && error.status === 422) form.setErrors(error.fields)
            setSubmitError(getErrorMessage(error))
        }
    }

    return (
        <form onSubmit={form.onSubmit(handleSubmit)}>
            <Stack>
                <TextInput
                    label="Название"
                    description="Как подключение будет называться в списке"
                    placeholder="Интернет-магазин"
                    withAsterisk
                    {...form.getInputProps('name')}
                />

                <Group grow align="flex-start">
                    <TextInput
                        label="Хост"
                        placeholder="localhost"
                        withAsterisk
                        {...form.getInputProps('host')}
                    />

                    <NumberInput
                        label="Порт"
                        placeholder="5432"
                        withAsterisk
                        allowDecimal={false}
                        allowNegative={false}
                        {...form.getInputProps('port')}
                    />
                </Group>

                <TextInput
                    label="База данных"
                    placeholder="my_database"
                    withAsterisk
                    {...form.getInputProps('database')}
                />

                <TextInput
                    label="Пользователь"
                    placeholder="postgres"
                    withAsterisk
                    {...form.getInputProps('username')}
                />

                <PasswordInput
                    label={connection ? 'Новый пароль' : 'Пароль'}
                    description={connection ? 'Оставьте поле пустым, чтобы сохранить текущий пароль' : undefined}
                    autoComplete="new-password"
                    withAsterisk={!connection}
                    {...form.getInputProps('password')}
                />

                {submitError && (
                    <Alert color="red" title="Не удалось сохранить подключение" className={classes.fadeIn}>
                        {submitError}
                    </Alert>
                )}

                <Button type="submit" loading={form.submitting}>
                    {connection ? 'Сохранить изменения' : 'Сохранить подключение'}
                </Button>
                <Button component={Link} to={connection ? `/connections/${connection.id}` : '/'} variant="default">
                    Отмена
                </Button>
            </Stack>
        </form>
    )
}

export default ConnectionForm
