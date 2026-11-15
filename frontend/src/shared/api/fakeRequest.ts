// Демо-«сервер» до подключения настоящего backend (лаба 5).
// Каждый запрос отвечает с задержкой, чтобы было видно состояние загрузки.
const DELAY_MS = 700

// Выполняет getData() через DELAY_MS миллисекунд и возвращает результат как Promise.
// Если в адресе страницы есть ?fail (например /?fail или /connections/1/findings?fail), запрос завершается ошибкой:
// так можно проверить, как интерфейс показывает ошибку.
export function fakeRequest<T>(getData: () => T): Promise<T> {
    return new Promise((resolve, reject) => {
        setTimeout(() => {
            if (new URLSearchParams(window.location.search).has('fail')) {
                reject(new Error('Сервер не отвечает. Попробуйте ещё раз.'))
                return
            }

            try {
                // structuredClone делает копию данных, как будто они пришли по сети:
                // если компонент изменит объект, «база» не изменится
                resolve(structuredClone(getData()))
            } catch (error) {
                // getData может сам бросить ошибку (например, «не найдено»)
                reject(error)
            }
        }, DELAY_MS)
    })
}
