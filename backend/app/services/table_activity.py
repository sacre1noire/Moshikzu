from collections.abc import Iterator

from pydantic import BaseModel

from app.core.config import settings
from app.models.finding import Finding
from app.schemas.schema_snapshot import TableActivity, TableInfo

MIN_INTERVAL_SECONDS = 10


class WriteSample(BaseModel):
    source: str
    sampled_at: float
    inserted: int
    updated: int
    deleted: int


class CollectedTable(TableInfo):
    # Накопительные счётчики храним в JSONB. В ответ API попадает только TableInfo.
    write_sample: WriteSample | None = None


def measure(previous: WriteSample, current: WriteSample) -> TableActivity | None:
    seconds = current.sampled_at - previous.sampled_at
    if previous.source != current.source or seconds < MIN_INTERVAL_SECONDS:
        return None
    inserted = current.inserted - previous.inserted
    updated = current.updated - previous.updated
    deleted = current.deleted - previous.deleted
    if min(inserted, updated, deleted) < 0:
        return None
    return TableActivity(
        interval_seconds=seconds,
        inserted=inserted,
        updated=updated,
        deleted=deleted,
        changes_per_minute=(inserted + updated + deleted) * 60 / seconds,
    )


def analyze_activity(
    run_id: int, tables: list[CollectedTable], previous_tables: list[dict]
) -> Iterator[Finding]:
    samples = {
        (item["schema_name"], item["name"]): item["write_sample"]
        for item in previous_tables if item.get("write_sample") is not None
    }
    threshold = settings.table_changes_per_minute
    for table in tables:
        previous = samples.get((table.schema_name, table.name))
        if previous is None or table.write_sample is None:
            continue
        activity = measure(WriteSample.model_validate(previous), table.write_sample)
        table.activity = activity
        if activity is None or activity.changes_per_minute < threshold:
            continue
        yield Finding(
            run_id=run_id,
            schema_name=table.schema_name,
            table_name=table.name,
            rule_code="high_table_write_rate",
            affected_columns=[],
            severity="medium",
            title="Высокая частота изменений таблицы",
            description=(
                f"За {activity.interval_seconds:.1f} с вставлено строк — {activity.inserted}, "
                f"обновлено — {activity.updated}, удалено — {activity.deleted}. "
                f"В среднем {activity.changes_per_minute:.1f} изменений в минуту "
                f"при пороге {threshold}. Проверьте, ожидаема ли такая нагрузка."
            ),
        )
