import { Center, Loader } from '@mantine/core'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from './context'

function RequireAuth() {
    const { user } = useAuth()
    const { pathname, search, hash } = useLocation()

    if (user === undefined) {
        return (
            <Center py="xl">
                <Loader aria-label="Восстановление сессии" />
            </Center>
        )
    }
    if (user === null) {
        return <Navigate to="/login" replace state={{ from: pathname + search + hash }} />
    }
    return <Outlet />
}

export default RequireAuth
