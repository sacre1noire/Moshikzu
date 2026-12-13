"""Метрики для бинарных детекторов с учётом пропущенных оценок."""

from itertools import groupby

FPR_LIMIT = 0.05


def ranking(labels: list[bool], scores: list[float | None], k: int) -> dict:
    # При равных оценках используем общую точку PR и ожидаемую долю попаданий в топе.
    ranked = [(score, label) for score, label in zip(scores, labels, strict=True) if score is not None]
    ranked.sort(key=lambda pair: pair[0], reverse=True)
    seen = positives = 0
    hits = weighted = 0.0
    for _, group in groupby(ranked, key=lambda pair: pair[0]):
        batch = [label for _, label in group]
        count = sum(batch)
        hits += min(max(k - seen, 0), len(batch)) * count / len(batch)
        seen += len(batch)
        positives += count
        weighted += count * positives / seen
    return {
        "average_precision": weighted / sum(labels) if seen and any(labels) else None,
        f"precision_at_{k}": hits / k if seen >= k else None,
    }


def evaluate(labels: list[bool], scores: list[float | None], threshold: float) -> dict:
    # Отсутствие оценки означает отсутствие сигнала. Покрытие показываем отдельно.
    predicted = [score is not None and score >= threshold for score in scores]
    tp = sum(actual and flag for actual, flag in zip(labels, predicted, strict=True))
    fp = sum(predicted) - tp
    fn = sum(labels) - tp
    tn = len(labels) - tp - fp - fn
    return {
        "threshold": threshold, "tp": tp, "fp": fp, "fn": fn, "tn": tn,
        "coverage": sum(score is not None for score in scores) / len(labels),
        "precision": tp / (tp + fp) if tp + fp else None,
        "recall": tp / (tp + fn) if tp + fn else None,
        "f1": 2 * tp / (2 * tp + fp + fn) if tp + fp + fn else None,
        "fpr": fp / (fp + tn) if fp + tn else None,
        **ranking(labels, scores, 5),
    }


def calibrate(labels: list[bool], scores: list[float], *, max_score: int = 2) -> float:
    # Косинусное расстояние ограничено двумя, выход классификатора — единицей.
    candidates = [evaluate(labels, scores, i / 100) for i in range(1, max_score * 100 + 1)]
    allowed = [row for row in candidates if row["fpr"] <= FPR_LIMIT]
    if not allowed:
        raise ValueError("Нет порога с допустимой частотой ложных тревог на validation.")
    best = max(allowed, key=lambda row: (row["f1"], -row["fpr"], row["threshold"]))
    return best["threshold"]
