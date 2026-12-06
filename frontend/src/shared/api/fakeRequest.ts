const DELAY_MS = 700

export function fakeRequest<T>(getData: () => T): Promise<T> {
    return new Promise((resolve, reject) => {
        setTimeout(() => {
            if (new URLSearchParams(window.location.search).has('fail')) {
                reject(new Error('Сервер не отвечает. Попробуйте ещё раз.'))
                return
            }

            try {
                resolve(structuredClone(getData()))
            } catch (error) {
                reject(error)
            }
        }, DELAY_MS)
    })
}
