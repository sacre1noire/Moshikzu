import { apiRequest } from '../../shared/api/client'
import type { Connection, ConnectionCreate } from './model'

export function getConnections(signal?: AbortSignal): Promise<Connection[]> {
    return apiRequest('/connections', { signal })
}

export function getConnection(id: number, signal?: AbortSignal): Promise<Connection> {
    return apiRequest(`/connections/${id}`, { signal })
}

export function createConnection(data: ConnectionCreate): Promise<Connection> {
    return apiRequest('/connections', { method: 'POST', body: data })
}

export function updateConnection(id: number, changes: Partial<ConnectionCreate>): Promise<Connection> {
    return apiRequest(`/connections/${id}`, { method: 'PATCH', body: changes })
}

export function deleteConnection(id: number): Promise<void> {
    return apiRequest(`/connections/${id}`, { method: 'DELETE' })
}
