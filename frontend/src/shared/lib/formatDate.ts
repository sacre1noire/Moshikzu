// API отдаёт даты строкой ISO в UTC ('2026-11-14T15:30:00Z').
// Intl.DateTimeFormat переводит её в местное время пользователя и русский формат:
// '14 нояб. 2026 г., 18:30'
const formatter = new Intl.DateTimeFormat('ru-RU', {
    dateStyle: 'medium',
    timeStyle: 'short',
})

export function formatDate(isoDate: string): string {
    return formatter.format(new Date(isoDate))
}
