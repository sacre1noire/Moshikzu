# Развёртывание Moshikzu на Ubuntu с RTX 5080

Инструкция рассчитана на локальную демонстрацию с демо-магазином и Qwen3-Embedding.
Целевая машина — Ryzen 7 9800X3D, RTX 5080 и 32 ГБ ОЗУ. Для работы без GPU достаточно
[базового Compose](../../README.md#запуск-через-docker-compose) и при необходимости
[демо-БД](../../README.md#демонстрационная-postgresql).

## 1. Перенос проекта

Сначала сохраните последний шаг в Git. На исходном ПК запишите результат
`git rev-parse HEAD`. Перенесите именно эту ревизию. Локальные коммиты могут
отсутствовать в удалённом репозитории. Для переноса без публикации можно создать
Git bundle за пределами проекта.

```bash
git status --short --branch
git rev-parse HEAD
git bundle create ../Moshikzu.bundle main
```

На Ubuntu скопируйте bundle и из каталога с ним выполните команды для новой рабочей копии.

```bash
git clone -b main ./Moshikzu.bundle Moshikzu
cd Moshikzu
git rev-parse HEAD
```

Сверьте хеши. Дальнейшие команды выполняются из корня проекта. Bundle содержит
историю Git. Локальные файлы окружения и данные Docker в него не входят.
Если нужны старые подключения, перенесите резервную копию служебной БД и исходный
ключ шифрования отдельно. Ниже описана установка с пустыми томами.

## 2. Подготовка Ubuntu

Понадобятся Git, Python 3 для создания файла настроек, curl, драйвер NVIDIA,
[Docker Engine с плагином Compose](https://docs.docker.com/engine/install/ubuntu/)
и [NVIDIA Container Toolkit](https://docs.nvidia.com/datacenter/cloud-native/container-toolkit/latest/install-guide.html).
Python для backend, Node.js, PostgreSQL и Ollama поставляются в контейнерах.
Команды предполагают обычный Docker Engine с доступом из текущей учётной записи.

```bash
nvidia-smi
docker version
docker compose version
nvidia-ctk --version
```

В списке GPU должна быть RTX 5080. Если после установки Toolkit Docker ещё не настроен
для NVIDIA, выполните команды из [инструкции NVIDIA](https://docs.nvidia.com/datacenter/cloud-native/container-toolkit/latest/install-guide.html#configuring-docker).
Перезапуск Docker затронет запущенные контейнеры.

```bash
sudo nvidia-ctk runtime configure --runtime=docker
sudo systemctl restart docker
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
| `OLLAMA_MODEL` | `qwen3-embedding:8b-q8_0` | Модель для оценки новизны |
| `ML_NOVELTY_THRESHOLD` | 0.19 | Порог для `qwen3-embedding:8b-q8_0` по результатам [калибровки](evaluation.md) на `shop-synthetic-v1` |

## 4. Запуск сервисов

В Ubuntu переменная `COMPOSE_FILE` позволяет указать все три файла для текущего терминала.
Повторяйте строку `export` в новых терминалах. В командах с явными флагами `-f` перечисляйте
все три файла. Проверка `config --quiet` не печатает итоговый YAML с паролями.

```bash
export COMPOSE_FILE=compose.yaml:compose.demo.yaml:compose.ml.yaml
docker compose config --quiet
docker compose up -d --build
docker compose ps -a
docker compose logs --tail=80 migrate ollama-init
curl -fsS http://127.0.0.1:8080/api/health/db
docker compose exec -T ollama ollama list
```

При первом старте нужны интернет и место под образы, тома и [8 ГБ весов модели](https://ollama.com/library/qwen3-embedding:8b-q8_0).
Команда `up` может ожидать загрузки модели. За прогрессом можно следить из второго терминала
через `docker compose logs -f ollama-init` после задания `COMPOSE_FILE`.

| Компонент | Ожидаемое состояние |
|---|---|
| `db`, `demo-db`, `api`, `ollama` | `healthy` |
| `migrate`, `ollama-init` | Завершены с кодом 0 |
| `web`, `worker`, `collector`, `ml-worker` | Запущены без циклических перезапусков |
| `/api/health/db` | `{"status":"ok","database":"reachable"}` |

Проверка API подтверждает доступ к служебной базе. Доступ к магазину и работу GPU
проверяйте отдельно. Откройте [интерфейс](http://127.0.0.1:8080/) или
[Swagger](http://127.0.0.1:8080/api/docs). При изменении `WEB_PORT` замените порт в ссылках.
Nginx обслуживает React и перенаправляет `/api/` в FastAPI. PostgreSQL и Ollama
не публикуют свои порты на хосте.

## 5. Подключение магазина и GPU

Зарегистрируйтесь, войдите и выберите «Новое подключение». Укажите название
«Интернет-магазин», хост `demo-db`, порт `5432`, базу `shop`, пользователя
`demo_reader` и значение `DEMO_READER_PASSWORD` из корневого `.env`.
Сохраните и нажмите «Проверить подключение». Затем перейдите к
[проверке MVP](acceptance.md).

Сразу после обработки первого нового SQL или во время оценки модели выполните

```bash
docker compose exec -T ollama ollama ps
nvidia-smi
```

В [выводе Ollama](https://docs.ollama.com/faq#how-can-i-tell-if-my-model-was-loaded-onto-the-gpu)
поле `PROCESSOR` показывает распределение модели. Значение `100% GPU` означает полное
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

Для остановки всех сервисов с сохранением данных используйте

```bash
export COMPOSE_FILE=compose.yaml:compose.demo.yaml:compose.ml.yaml
docker compose down
```

Тома `postgres_data`, `demo_data` и `ollama_data` сохранятся. Флаг `-v` удаляет
тома вместе с аккаунтами, историей, демо-магазином и загруженными весами.
Для повторного запуска используйте прежний каталог проекта, файл настроек и раздел 4.
