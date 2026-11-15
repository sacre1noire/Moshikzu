import { useParams } from 'react-router-dom'

// Достаёт числовой параметр из адреса.
// Маршрут 'connections/:connectionId', адрес /connections/5 → useNumberParam('connectionId') вернёт 5.
// Если в адресе не число (/connections/abc), вернёт NaN — и API ответит «не найдено».
export function useNumberParam(name: string): number {
    const params = useParams()
    return Number(params[name])
}
