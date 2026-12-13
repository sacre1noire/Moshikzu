from itertools import batched

import httpx

from app.core.config import settings
from app.evaluation.dataset import Template
from app.services import sql_embeddings


def encode_templates(client: httpx.Client, model: str, digest: str, items: list[Template]):
    """Общая подготовка признаков. В каждом разделе свой набор эталонов."""
    references = sorted(item.key for item in items if item.label == "reference")
    if len(references) < sql_embeddings.MIN_REFERENCES:
        raise ValueError("Недостаточно эталонных запросов.")
    vectors = {}
    for batch in batched(items, sql_embeddings.BATCH_SIZE):
        encoded = sql_embeddings.embed(client, model, [item.query for item in batch])
        if sql_embeddings.get_digest(client, model) != digest:
            raise ValueError("Версия модели изменилась во время оценки.")
        vectors.update(zip((item.key for item in batch), encoded, strict=True))
    results = sql_embeddings.score_templates(
        list(vectors), references, vectors, model, digest, settings.ml_novelty_threshold,
    )
    return references, vectors, results
