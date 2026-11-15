import { Alert, Button, Group, Modal, Stack, Text } from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import { IconTrash } from '@tabler/icons-react'
import { useState } from 'react'
import { deleteConnection } from '../../entities/connection/api'
import type { Connection } from '../../entities/connection/model'
import { getErrorMessage } from '../../shared/lib/getErrorMessage'

interface DeleteConnectionButtonProps {
    connection: Connection
    // Что делать после удаления — решает страница (обновить список или уйти на главную)
    onDeleted: () => void
}

// Кнопка «Удалить» + окно подтверждения. Удаление необратимо, поэтому сначала спрашиваем.
function DeleteConnectionButton({ connection, onDeleted }: DeleteConnectionButtonProps) {
    // useDisclosure из Mantine — это useState(false) с готовыми функциями open и close
    const [opened, { open, close }] = useDisclosure(false)
    const [deleting, setDeleting] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const handleOpen = () => {
        setError(null) // старую ошибку при повторном открытии не показываем
        open()
    }

    const handleDelete = async () => {
        setDeleting(true)
        setError(null)

        try {
            await deleteConnection(connection.id)
            close()
            onDeleted()
        } catch (err) {
            setError(getErrorMessage(err))
        } finally {
            // finally выполняется и после успеха, и после ошибки
            setDeleting(false)
        }
    }

    return (
        <>
            <Button
                variant="subtle"
                color="red"
                leftSection={<IconTrash size={16} />}
                onClick={handleOpen}
            >
                Удалить
            </Button>

            {/* Modal открывается и закрывается с анимацией (встроена в Mantine) */}
            <Modal opened={opened} onClose={close} title="Удалить подключение?" centered>
                <Stack>
                    <Text size="sm">
                        Подключение «{connection.name}» будет удалено вместе с историей анализов,
                        находками и журналом запросов. Это действие нельзя отменить.
                    </Text>

                    {error && (
                        <Alert color="red" title="Не удалось удалить">
                            {error}
                        </Alert>
                    )}

                    <Group justify="flex-end">
                        <Button variant="default" onClick={close} disabled={deleting}>
                            Отмена
                        </Button>

                        <Button color="red" onClick={handleDelete} loading={deleting}>
                            Удалить
                        </Button>
                    </Group>
                </Stack>
            </Modal>
        </>
    )
}

export default DeleteConnectionButton
