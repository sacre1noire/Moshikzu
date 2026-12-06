import { Button } from '@mantine/core'
import type { ReactNode } from 'react'
import { Link, useMatch } from 'react-router-dom'

interface NavButtonProps {
    to: string
    match?: string
    children: ReactNode
}

function NavButton({ to, match, children }: NavButtonProps) {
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
