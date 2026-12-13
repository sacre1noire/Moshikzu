from collections.abc import Iterator, Sequence

from app.models.finding import Finding
from app.schemas.schema_snapshot import IndexInfo, TableInfo


def covers_foreign_key(index: IndexInfo, columns: frozenset[str]) -> bool:
    if not index.is_valid or index.is_partial:
        return False
    if index.access_method not in {"btree", "hash"}:
        return False
    # При сравнении всех столбцов по равенству их порядок в начале индекса произволен.
    prefix = index.columns[:len(columns)]
    return frozenset(prefix) == columns


def analyze_schema(run_id: int, tables: Sequence[TableInfo]) -> Iterator[Finding]:
    for table in tables:
        if not table.primary_key:
            yield Finding(
                run_id=run_id,
                schema_name=table.schema_name,
                table_name=table.name,
                rule_code="missing_primary_key",
                affected_columns=[],
                severity="high",
                title="Отсутствует первичный ключ",
                description=(
                    "У таблицы нет PRIMARY KEY. Проверьте, какие столбцы однозначно определяют "
                    "строку, и рассмотрите их для первичного ключа."
                ),
            )

        checked: set[frozenset[str]] = set()
        for key in table.foreign_keys:
            columns = frozenset(key.columns)
            if columns in checked:
                continue
            checked.add(columns)
            if any(covers_foreign_key(index, columns) for index in table.indexes):
                continue
            names = ", ".join(key.columns)
            yield Finding(
                run_id=run_id,
                schema_name=table.schema_name,
                table_name=table.name,
                rule_code="missing_foreign_key_index",
                affected_columns=sorted(columns),
                severity="medium",
                title=f"Нет подходящего индекса для внешнего ключа «{key.name}»",
                description=(
                    f"При обновлении или удалении связанной строки PostgreSQL может искать "
                    f"зависимые записи по столбцам ({names}) полным просмотром таблицы. "
                    "Проверьте нагрузку и рассмотрите B-tree индекс с этими столбцами в начале."
                ),
            )
