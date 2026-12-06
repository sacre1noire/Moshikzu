const formatter = new Intl.DateTimeFormat('ru-RU', {
    dateStyle: 'medium',
    timeStyle: 'short',
})

export function formatDate(isoDate: string): string {
    return formatter.format(new Date(isoDate))
}
