import { Button } from '@mantine/core'
import { Link } from 'react-router-dom'
import Page from '../../shared/ui/Page'

// Показывается для любого адреса, которого нет в списке маршрутов (path="*")
function NotFoundPage() {
    return (
        <Page title="Страница не найдена" description="Такого адреса нет в приложении">
            <div>
                <Button component={Link} to="/">
                    К списку подключений
                </Button>
            </div>
        </Page>
    )
}

export default NotFoundPage
