from collections import defaultdict
from dataclasses import dataclass
from datetime import timedelta
from hashlib import sha256
from pathlib import Path
from random import Random

from app.services.query_anomalies import Observation, assess_sample
from app.services.query_stats import normalize_query

SOURCE = Path(__file__).with_name("templates.txt")
SEED = 42


@dataclass(frozen=True)
class Template:
    split: str
    family: str
    label: str
    query: str
    key: str


def load_templates() -> list[Template]:
    return parse_templates(SOURCE.read_text(encoding="utf-8"), {"validation", "test"})


def parse_templates(text: str, splits: set[str]) -> list[Template]:
    rows = []
    hashes = set()
    groups = defaultdict(list)
    for line in text.splitlines():
        if not line or line.startswith("#"):
            continue
        split, family, label, sql = line.split("|", 3)
        query = normalize_query(sql)
        if not query or split not in splits or not family.strip() or label not in {"reference", "normal", "novel"}:
            raise ValueError(f"Некорректная запись в группе {family}")
        key = sha256(query.encode()).hexdigest()
        if key in hashes:
            raise ValueError(f"Повтор нормализованного шаблона в группе {family}")
        hashes.add(key)
        item = Template(split, family, label, query, key)
        groups[family].append(item)
        rows.append(item)
    if {item.split for item in rows} != splits:
        raise ValueError("Отсутствует обязательная часть набора SQL.")
    for family, group in groups.items():
        labels = [item.label for item in group]
        if len({item.split for item in group}) != 1 or labels.count("reference") != 1 or not {"novel", "normal"} <= set(labels):
            raise ValueError(f"Проверьте разделение и метки группы {family}")
    return rows


def workload(template: Template) -> list[dict]:
    """Десять прошлых нормальных окон и 24 независимые пробы на замороженной истории."""
    rng = Random(f"{SEED}:{template.key}")
    rate = rng.uniform(30, 180)
    latency = rng.uniform(0.4, 8)

    def observation(frequency: float, duration: float) -> Observation:
        seconds = rng.choice([45, 60, 75])
        calls = max(1, round(rate * frequency * seconds / 60))
        return Observation.from_counters(calls, calls * latency * duration, timedelta(seconds=seconds))

    history = [observation(rng.uniform(0.8, 1.2), rng.uniform(0.8, 1.2)) for _ in range(10)]
    rows = []
    for index, label in enumerate(["normal"] * 20 + ["frequency"] * 2 + ["latency"] * 2):
        frequency = rng.uniform(0.6, 1.6)
        duration = rng.uniform(0.6, 1.6)
        if index == 18:
            frequency = rng.uniform(2.2, 3.2)
        if index == 19:
            duration = rng.uniform(2.2, 3.2)
        if label == "frequency":
            frequency = rng.uniform(2.6, 3.8) if index == 20 else rng.uniform(5, 10)
        if label == "latency":
            duration = rng.uniform(2.6, 3.8) if index == 22 else rng.uniform(5, 10)
        current = observation(frequency, duration)
        stats = assess_sample(current, history)
        rows.append({
            "case": f"{template.family}-{index}", "label": label,
            "calls_per_minute": current.calls_per_minute, "mean_exec_ms": current.mean_exec_ms,
            "statistics": stats.score, "reasons": stats.reasons,
        })
    return rows
