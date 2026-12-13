export interface Connection {
    id: number
    name: string
    host: string
    port: number
    database: string
    username: string
    created_at: string
}

export interface ConnectionCheck {
    reachable: boolean
    message: string
}

export interface ConnectionCreate {
    name: string
    host: string
    port: number
    database: string
    username: string
    password: string
}

export function getConnectionAddress(connection: Connection): string {
    return `${connection.username}@${connection.host}:${connection.port}/${connection.database}`
}
