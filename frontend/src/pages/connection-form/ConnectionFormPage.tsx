import { Card } from '@mantine/core'
import { useNavigate } from 'react-router-dom'
import CreateConnectionForm from '../../features/create-connection/CreateConnectionForm'
import Page from '../../shared/ui/Page'

function ConnectionFormPage() {
    const navigate = useNavigate()

    return (
        <Page
            title="Новое подключение"
            description="Параметры базы PostgreSQL, которую нужно анализировать"
            size="xs"
        >
            <Card withBorder padding="xl">
                <CreateConnectionForm
                    onCreated={(connection) => navigate(`/connections/${connection.id}`)}
                />
            </Card>
        </Page>
    )
}

export default ConnectionFormPage
