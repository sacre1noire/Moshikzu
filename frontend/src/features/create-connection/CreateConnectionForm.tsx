import { Alert, Button, Group, NumberInput, PasswordInput, Stack, TextInput } from '@mantine/core'
import { useForm } from '@mantine/form'
import { useState } from 'react'
import { createConnection } from '../../entities/connection/api'
import type { Connection } from '../../entities/connection/model'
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

interface CreateConnectionFormProps {
    onCreated: (connection: Connection) => void
}

function required(message: string) {
    return (value: string) => (value.trim() ? null : message)
}

function CreateConnectionForm({ onCreated }: CreateConnectionFormProps) {
    const [submitError, setSubmitError] = useState<string | null>(null)

    const form = useForm<FormValues>({
        initialValues: {
            name: '',
            host: '',
            port: 5432,
            database: '',
            username: '',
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
            password: (value) => (value ? null : 'Введите пароль'),
        },
    })

    const handleSubmit = async (values: FormValues) => {
        setSubmitError(null)

        try {
            const connection = await createConnection({
                name: values.name.trim(),
                host: values.host.trim(),
                port: Number(values.port),
                database: values.database.trim(),
                username: values.username.trim(),
                password: values.password,
            })
            onCreated(connection)
        } catch (error) {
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
                    label="Пароль"
                    placeholder="Введите пароль"
                    withAsterisk
                    {...form.getInputProps('password')}
                />

                {submitError && (
                    <Alert color="red" title="Не удалось сохранить подключение" className={classes.fadeIn}>
                        {submitError}
                    </Alert>
                )}

                <Button type="submit" loading={form.submitting}>
                    Сохранить подключение
                </Button>
            </Stack>
        </form>
    )
}

export default CreateConnectionForm
