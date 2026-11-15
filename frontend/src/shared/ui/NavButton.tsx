import { Button } from '@mantine/core'
import type { ReactNode } from 'react'
import { Link, useMatch } from 'react-router-dom'

interface NavButtonProps {
    to: string
    // Ещё один адрес, на котором кнопка тоже подсвечивается.
    // Пример: пункт меню «Находки» ведёт на /findings, а подсвечиваться должен
    // и на вкладке /connections/1/findings — для этого match="/connections/:connectionId/findings"
    match?: string
    children: ReactNode
}

// Кнопка-ссылка для меню и вкладок. Подсвечивается, если её адрес совпадает с текущим.
function NavButton({ to, match, children }: NavButtonProps) {
    // useMatch вернёт объект, если текущий адрес совпадает с шаблоном, иначе null.
    // Хуки нельзя вызывать внутри условий, поэтому оба вызова — всегда
    const matchesTo = useMatch(to)
    const matchesExtra = useMatch(match ?? to)
    const isActive = matchesTo !== null || matchesExtra !== null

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
