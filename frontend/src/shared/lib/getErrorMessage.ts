// В catch может прилететь что угодно (тип unknown), не обязательно Error.
// Достаём понятный текст, чтобы показать его пользователю.
export function getErrorMessage(error: unknown): string {
    return error instanceof Error ? error.message : 'Неизвестная ошибка'
}
