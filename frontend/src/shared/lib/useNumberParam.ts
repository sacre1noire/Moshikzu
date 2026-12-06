import { useParams } from 'react-router-dom'

export function useNumberParam(name: string): number {
    const params = useParams()
    return Number(params[name])
}
