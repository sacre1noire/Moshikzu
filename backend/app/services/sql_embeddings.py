"""Локальные эмбеддинги нормализованных SQL и косинусная новизна."""

from itertools import batched

import httpx
import numpy as np
from pydantic import BaseModel, Field

from app.schemas.query_stats import MLAnalysis

VERSION = "cosine-1nn-v1"
MIN_REFERENCES = 3
BATCH_SIZE = 8


class EmbeddingError(Exception):
    """Сообщение без SQL, адресов и содержимого ответа Ollama."""


class ModelInfo(BaseModel):
    name: str
    digest: str = Field(min_length=1)


class Tags(BaseModel):
    models: list[ModelInfo]


class Embeddings(BaseModel):
    embeddings: list[list[float]]


def get_digest(client: httpx.Client, model: str) -> str:
    response = client.get("/api/tags")
    response.raise_for_status()
    name = model if ":" in model.split("/")[-1] else f"{model}:latest"
    for item in Tags.model_validate_json(response.content).models:
        if item.name == name:
            return item.digest
    raise EmbeddingError("Модель отсутствует в Ollama. Проверьте OLLAMA_MODEL и логи ollama-init.")


def embed(client: httpx.Client, model: str, texts: list[str]) -> list[bytes]:
    response = client.post("/api/embed", json={"model": model, "input": texts, "truncate": False})
    if response.status_code == 400:
        raise EmbeddingError("Ollama отклонила запрос. Проверьте модель и длину контекста.")
    response.raise_for_status()
    vectors = Embeddings.model_validate_json(response.content).embeddings
    matrix = np.asarray(vectors, dtype=np.float64)
    if matrix.ndim != 2 or matrix.shape[0] != len(texts):
        raise EmbeddingError("Получено неверное количество эмбеддингов.")
    norms = np.linalg.norm(matrix, axis=1)
    if not np.all(np.isfinite(norms) & (norms > 0)):
        raise EmbeddingError("Ollama вернула некорректный эмбеддинг.")
    # Формат кеша — единичные векторы float32 с фиксированным порядком байтов.
    return [row.tobytes() for row in (matrix / norms[:, None]).astype("<f4")]


def score_templates(
    templates: list[str],
    references: list[str],
    vectors: dict[str, bytes],
    model: str,
    digest: str,
    threshold: float,
) -> dict[str, MLAnalysis]:
    results = {
        key: MLAnalysis(
            version=VERSION, model=model, model_digest=digest, status="cold_start",
            reference_size=len(references), required_references=MIN_REFERENCES, threshold=threshold,
        )
        for key in templates
    }
    if len(references) < MIN_REFERENCES:
        return results

    def matrix(keys):
        return np.stack([np.frombuffer(vectors[key], dtype="<f4") for key in keys])

    baseline = matrix(references)
    for batch in batched(templates, 128):
        similarities = matrix(batch) @ baseline.T
        for key, row in zip(batch, similarities, strict=True):
            best = int(row.argmax())
            similarity = float(np.clip(row[best], -1, 1))
            if key == references[best]:
                similarity = 1.0
            result = results[key]
            result.status = "scored"
            result.nearest_template_hash = references[best]
            result.similarity = similarity
            result.score = 1 - similarity
            result.is_anomaly = result.score >= threshold
            if result.is_anomaly:
                result.reason = "novel_sql_template"
    return results
