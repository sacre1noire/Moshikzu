import { Button } from '@mantine/core'
import type { ReactNode } from 'react'
import { Link, useMatch } from 'react-router-dom'

interface NavButtonProps {
    to: string
    children: ReactNode
}

// Кнопка-ссылка для меню и вкладок. Подсвечивается, если её адрес совпадает с текущим.
function NavButton({ to, children }: NavButtonProps) {
    // useMatch вернёт объект, если текущий адрес совпадает с to, иначе null
    const isActive = useMatch(to) !== null

    return (
        <Button
            component={Link}
            to={to}
            variant={isActive ? 'light' : 'subtle'}
            size="compact-md"
        >
            {children}
        </Button>
    )
}

export default NavButton
