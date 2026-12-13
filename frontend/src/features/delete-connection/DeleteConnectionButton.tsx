import { Alert, Button, Group, Modal, Stack, Text } from '@mantine/core'
import { useDisclosure } from '@mantine/hooks'
import { IconTrash } from '@tabler/icons-react'
import { useState } from 'react'
import { deleteConnection } from '../../entities/connection/api'
import { forgetLastConnection } from '../../entities/connection/lastConnection'
import type { Connection } from '../../entities/connection/model'
import { getErrorMessage } from '../../shared/lib/getErrorMessage'

interface DeleteConnectionButtonProps {
    connection: Connection
    onDeleted: () => void
}

function DeleteConnectionButton({ connection, onDeleted }: DeleteConnectionButtonProps) {
    const [opened, { open, close }] = useDisclosure(false)
    const [deleting, setDeleting] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const handleOpen = () => {
        setError(null)
        open()
    }

    const handleDelete = async () => {
        setDeleting(true)
        setError(null)

        try {
            await deleteConnection(connection.id)
            forgetLastConnection(connection.id)
            close()
            onDeleted()
        } catch (err) {
            setError(getErrorMessage(err))
        } finally {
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

            <Modal opened={opened} onClose={() => { if (!deleting) close() }} title="Удалить подключение?" centered>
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
