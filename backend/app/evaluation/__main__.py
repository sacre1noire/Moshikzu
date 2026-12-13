"""python -m app.evaluation — результаты в JSON, без обращения к PostgreSQL."""

import argparse
import json
from hashlib import sha256
from itertools import batched
from time import perf_counter

import httpx
import numpy as np

from app.core.config import settings
from app.evaluation.dataset import SEED, SOURCE, Template, load_templates, workload
from app.evaluation.metrics import FPR_LIMIT, calibrate, evaluate
from app.services import query_anomalies, sql_embeddings
from app.services.query_stats import NORMALIZER_VERSION


def collect_cases(client: httpx.Client, model: str, digest: str, items: list[Template]) -> list[dict]:
    references = sorted(item.key for item in items if item.label == "reference")
    if len(references) < sql_embeddings.MIN_REFERENCES:
        raise ValueError("Недостаточно эталонных запросов.")
    vectors = {}
    for batch in batched(items, sql_embeddings.BATCH_SIZE):
        encoded = sql_embeddings.embed(client, model, [item.query for item in batch])
        if sql_embeddings.get_digest(client, model) != digest:
            raise ValueError("Версия модели изменилась во время оценки.")
        vectors.update(zip((item.key for item in batch), encoded, strict=True))
    # Здесь нужен только непрерывный score. Порог выбирается после обработки validation.
    results = sql_embeddings.score_templates(
        list(vectors), references, vectors, model, digest, settings.ml_novelty_threshold,
    )
    cases = []
    for item in items:
        result = results[item.key]
        common = {
            "family": item.family, "template_hash": item.key, "query": item.query,
            "unseen": item.key not in references,
            "ml": result.score, "nearest_template_hash": result.nearest_template_hash,
        }
        if item.label == "reference":
            cases.extend(dict(common, task="workload", **row) for row in workload(item))
        else:
            # Новый шаблон ещё не имеет собственной статистической истории.
            cases.append(dict(
                common, task="structure", label=item.label, statistics=None,
                case=f"{item.family}-{item.key[:12]}",
            ))
    return cases


def summarize(cases: list[dict], threshold: float) -> dict:
    groups = {}
    for task in ("structure", "workload", "all"):
        rows = [row for row in cases if task == "all" or row["task"] == task]
        labels = [row["label"] != "normal" for row in rows]
        novelty = [row["ml"] for row in rows]
        stats = [row["statistics"] for row in rows]
        # Оценка >= 1 означает срабатывание хотя бы одного детектора.
        combined = [max(row["ml"] / threshold, row["statistics"] or 0) for row in rows]
        groups[task] = {
            "size": len(rows),
            "positive": sum(labels),
            "exact_match_baseline": evaluate(labels, [float(row["unseen"]) for row in rows], 1),
            "statistics": evaluate(labels, stats, 1),
            "ml_configured": evaluate(labels, novelty, settings.ml_novelty_threshold),
            "ml_calibrated": evaluate(labels, novelty, threshold),
            "combined": evaluate(labels, combined, 1),
        }
    for row in cases:
        row["ml_alert"] = row["ml"] >= threshold
        row["stats_alert"] = row["statistics"] is not None and row["statistics"] >= 1
        row["combined_alert"] = row["ml_alert"] or row["stats_alert"]
    breakdown = {}
    for label in sorted({row["label"] for row in cases}):
        rows = [row for row in cases if row["label"] == label]
        breakdown[label] = {
            "size": len(rows),
            "ml_alerts": sum(row["ml_alert"] for row in rows),
            "stats_alerts": sum(row["stats_alert"] for row in rows),
            "combined_alerts": sum(row["combined_alert"] for row in rows),
        }
    return {"metrics": groups, "by_label": breakdown, "cases": cases}


def run(model: str, validation_only: bool) -> dict:
    templates = load_templates()
    started = perf_counter()
    with httpx.Client(base_url=settings.ollama_url, timeout=180, trust_env=False) as client:
        digest = sql_embeddings.get_digest(client, model)
        validation = collect_cases(client, model, digest, [x for x in templates if x.split == "validation"])
        structure = [row for row in validation if row["task"] == "structure"]
        threshold = calibrate([row["label"] == "novel" for row in structure], [row["ml"] for row in structure])
        report = {
            "protocol": "shop-synthetic-v1",
            "source_sha256": sha256(SOURCE.read_bytes()).hexdigest(),
            "seed": SEED, "model": model, "model_digest": digest, "numpy": np.__version__,
            "normalizer": NORMALIZER_VERSION, "ml_version": sql_embeddings.VERSION,
            "stats_version": query_anomalies.VERSION, "fpr_limit": FPR_LIMIT,
            "configured_threshold": settings.ml_novelty_threshold,
            "selected_threshold": threshold,
            "validation": summarize(validation, threshold),
        }
        if not validation_only:
            test = collect_cases(client, model, digest, [x for x in templates if x.split == "test"])
            report["test"] = summarize(test, threshold)
    report["elapsed_seconds"] = perf_counter() - started
    return report


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--model", default=settings.ollama_model, help="Тег уже установленной модели Ollama")
    parser.add_argument("--validation-only", action="store_true", help="Не оценивать контрольные группы")
    args = parser.parse_args()
    try:
        print(json.dumps(run(args.model, args.validation_only), ensure_ascii=False, indent=2, allow_nan=False))
    except (httpx.HTTPError, sql_embeddings.EmbeddingError, ValueError) as error:
        parser.exit(1, f"Не удалось завершить оценку: {error}\n")
