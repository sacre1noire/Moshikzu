# Развёртывание Moshikzu

## Системные требования

Нужны Docker с поддержкой Linux-контейнеров, актуальный плагин Docker Compose v2,
браузер и свободный локальный порт 8080. Для первого запуска нужен доступ к реестрам
образов и пакетов. Команды рассчитаны на Bash или Zsh в Linux, macOS или WSL2.
Для создания настроек нужен Python 3, для проверки API — curl.
PostgreSQL, Node.js и зависимости приложения устанавливаются в контейнеры.

| Режим с демонстрационной БД | Ориентир по ресурсам | Возможности |
|---|---|---|
| Базовый | 2 ядра, 4 ГБ ОЗУ, 6 ГБ диска | Граф, анализ схемы, история, статистика SQL |
| CPU с MiniLM | 4 ядра, 8 ГБ ОЗУ, 15 ГБ диска | Дополнительно оценка новизны SQL без видеокарты |
| NVIDIA с Qwen | 4 ядра, 16 ГБ ОЗУ, 25 ГБ диска, 12 ГБ видеопамяти | Оценка новизны с увеличенным контекстом |

Это рекомендации для демонстрации. Минимальную конфигурацию не измеряли.
Место расходуют также кеш сборки, данные PostgreSQL и дополнительные модели.
В режиме CPU загружается тот же образ Ollama, а сами веса занимают 45 МБ
вместо 8 ГБ у Qwen. Для коротких запросов из демо-магазина достаточно MiniLM.

## 1. Подготовка

Откройте корень проекта, где находятся `compose.yaml` и `.env.example`.
Проверьте доступ к Docker.

```bash
docker version
docker compose version
```

## 2. Выбор режима

Выполните **одну** строку для нужного режима и повторяйте её в каждом новом терминале.
Порядок файлов важен. Если используете свою PostgreSQL, можно убрать `compose.demo.yaml`
из списка. Для лабораторной работы оставьте демо-магазин.

**Лёгкий режим на CPU** подходит для демонстрации без NVIDIA. Последний файл
отменяет запрос GPU и задаёт MiniLM. Плагин Compose должен поддерживать тег `!reset`.
При ошибке разбора обновите плагин. Проверено с Compose 2.40.3.

```bash
export COMPOSE_FILE=compose.yaml:compose.demo.yaml:compose.ml.yaml:compose.light.yaml
```

**Базовый режим** работает без Ollama и весов.

```bash
export COMPOSE_FILE=compose.yaml:compose.demo.yaml
```

**Режим NVIDIA** требует драйвер и [NVIDIA Container Toolkit](https://docs.nvidia.com/datacenter/cloud-native/container-toolkit/latest/install-guide.html)
с настроенным доступом Docker к GPU. Проверьте устройство командой `nvidia-smi`.

```bash
export COMPOSE_FILE=compose.yaml:compose.demo.yaml:compose.ml.yaml
```

## 3. Настройки первого запуска

На новой установке следующий блок создаёт корневой `.env` по образцу с пятью
независимыми случайными значениями. Существующий файл он не перезаписывает.

```bash
(
  umask 077
  python3 - <<'PY'
from pathlib import Path
from secrets import token_hex

keys = {"POSTGRES_PASSWORD", "JWT_SECRET", "CONNECTION_ENCRYPTION_KEY",
        "DEMO_ADMIN_PASSWORD", "DEMO_READER_PASSWORD"}
with Path(".env").open("x", encoding="utf-8") as output:
    for line in Path(".env.example").read_text(encoding="utf-8").splitlines():
        key = line.partition("=")[0]
        print(f"{key}={token_hex(32)}" if key in keys else line, file=output)
PY
)
```

Если файл уже есть, сверьте его с [образцом](../../.env.example). Для новых секретов
используйте отдельные результаты `openssl rand -hex 32`. Не меняйте ключ шифрования
существующей БД. Пароли ролей и скрипт магазина применяются при создании пустых томов.
Храните файл вне Git. Для Compose используется корневой `.env`, для запуска backend
на хосте предусмотрен отдельный `backend/.env`.

| Параметр | Начальное значение | Назначение |
|---|---|---|
| `WEB_PORT` | 8080 | Порт на 127.0.0.1 |
| `AUTH_COOKIE_SECURE` | false | Локальный HTTP |
| `QUERY_INTERVAL_SECONDS` | 60 | Пауза между опросами SQL, минимум 5 секунд |
| `TABLE_CHANGES_PER_MINUTE` | 1000 | Порог изменений строк между снимками схемы |
| `OLLAMA_MODEL` | `qwen3-embedding:8b-q8_0` | Модель в режиме NVIDIA |
| `ML_NOVELTY_THRESHOLD` | 0.19 | Порог Qwen |
| `LIGHT_MODEL` | `all-minilm:22m` | Модель в режиме CPU |
| `LIGHT_THRESHOLD` | 0.16 | Порог MiniLM |

## 4. Запуск сервисов

```bash
docker compose config --quiet
docker compose up -d --build
docker compose ps -a
curl --retry 5 --retry-connrefused -fsS http://127.0.0.1:8080/api/health/db
```

При первом запуске с моделью дождитесь завершения `ollama-init`.
Для просмотра загрузки выполните `docker compose logs -f ollama-init` в другом
терминале с тем же `COMPOSE_FILE`. Показать загруженные модели можно командой
`docker compose exec -T ollama ollama list`. В базовом режиме сервисы
`ollama`, `ollama-init` и `ml-worker` отсутствуют.

| Компонент | Ожидаемое состояние |
|---|---|
| `db`, `demo-db`, `api`, `ollama` | `healthy` |
| `migrate`, `ollama-init` | Завершены с кодом 0 |
| `web`, `worker`, `collector`, `ml-worker` | Запущены без циклических перезапусков |
| `/api/health/db` | `{"status":"ok","database":"reachable"}` |

Проверка API подтверждает доступ к служебной базе. Доступ к магазину и работу модели
проверяйте отдельно. Откройте [интерфейс](http://127.0.0.1:8080/) или
[Swagger](http://127.0.0.1:8080/api/docs). При изменении `WEB_PORT` замените порт в ссылках.
Nginx обслуживает React и перенаправляет `/api/` в FastAPI. PostgreSQL и Ollama
не публикуют свои порты на хосте.

## 5. Подключение магазина

Зарегистрируйтесь, войдите и выберите «Новое подключение». Укажите название
«Интернет-магазин», хост `demo-db`, порт `5432`, базу `shop`, пользователя
`demo_reader` и значение `DEMO_READER_PASSWORD` из корневого `.env`.
Сохраните и нажмите «Проверить подключение». Затем перейдите к
[проверке MVP](acceptance.md).

## Смена модели

Чтобы перейти с Qwen на MiniLM, включите лёгкий режим. Для возврата к Qwen
выберите строку NVIDIA из раздела 2 и повторите команду `up` ниже.
Перед переключением остановите сбор в журнале SQL и дождитесь обработки текущих окон.
Эти команды предназначены для стека, в котором уже включён ML. Для перехода
из базового режима выберите нужный список файлов и выполните раздел 4 целиком.

```bash
export COMPOSE_FILE=compose.yaml:compose.demo.yaml:compose.ml.yaml:compose.light.yaml
docker compose up -d --force-recreate ollama ollama-init ml-worker
docker compose exec -T ollama ollama list
```

Для другой модели эмбеддингов Ollama укажите её точный тег в корневом `.env`.
В режиме CPU измените `LIGHT_MODEL`, в режиме NVIDIA — `OLLAMA_MODEL`.
Повторите команду `up` выше с выбранным списком файлов. Сборка образов для этого
не нужна. Если модели нет в томе, `ollama-init` скачает её автоматически.
Модель должна поддерживать `/api/embed`. Для проверки выполните

```bash
docker compose exec -T ml-worker python -m app.evaluation --validation-only
docker compose exec -T ollama ollama ps
```

Сверьте поля `model`, `configured_threshold` и `selected_threshold` в JSON.
Запишите выбранный порог в `LIGHT_THRESHOLD` или `ML_NOVELTY_THRESHOLD`
для соответствующего режима и выполните `docker compose up -d --no-deps ml-worker`.
[Методика калибровки](evaluation.md) описывает ограничения тестового набора.

Включите сбор снова. Новая серия начнёт накапливать историю. Предыдущие окна
сохраняют свои оценки и пороги. Векторы разных моделей разделены по digest.
У MiniLM контекст 256 токенов. Если длинный запрос не помещается, окно получит
статус `failed`. Выберите модель с большим контекстом и повторите обработку.

В [выводе Ollama](https://docs.ollama.com/faq#how-can-i-tell-if-my-model-was-loaded-onto-the-gpu)
поле `PROCESSOR` показывает распределение модели. Значение `100% CPU` ожидается для MiniLM в лёгком режиме, а `100% GPU` означает полное
размещение на GPU. Пустой список возможен до первого запроса, после выгрузки
из памяти или при попадании всех шаблонов в кеш.

## 6. Диагностика и остановка

| Симптом | Что проверить |
|---|---|
| Docker не видит GPU | Сверьте `nvidia-smi`, установку Toolkit и настройку Docker из раздела 2 |
| API недоступен | Проверьте `docker compose logs --tail=80 db migrate api web`, порт и ключи в `.env` |
| Ошибка входа в магазин | Сверьте имя сервиса, роль и пароль с настройками при создании `demo_data` |
| Анализ схемы остаётся в очереди | Проверьте `docker compose logs --tail=80 worker` |
| Нет новых SQL | Проверьте статус сбора, время последнего отсчёта и `docker compose logs --tail=80 collector`. Нагрузку создаёт роль `demo_load` |
| ML остаётся в очереди | Проверьте код выхода `ollama-init` и `docker compose logs --tail=80 ml-worker ollama` |
| Сбой загрузки весов | Проверьте свободное место и доступ к реестру, затем повторите `docker compose up -d` |
| ML завершился ошибкой | После исправления причины выберите интервал и нажмите «Повторить ML-анализ» |

Для остановки всех сервисов с сохранением данных используйте тот же `COMPOSE_FILE`.

```bash
docker compose down
```

Тома `postgres_data`, `demo_data` и `ollama_data` сохранятся. Флаг `-v` удаляет
тома вместе с аккаунтами, историей, демо-магазином и загруженными весами.
Для повторного запуска используйте прежний каталог проекта, файл настроек и раздел 4.
