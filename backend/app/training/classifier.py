"""Логистическая регрессия на разнице замороженных эмбеддингов."""

from dataclasses import dataclass
from typing import Literal

import httpx
import numpy as np
from pydantic import BaseModel, Field, FiniteFloat

from app.evaluation.dataset import Template
from app.evaluation.features import encode_templates
from app.evaluation.metrics import calibrate, evaluate

STEPS = 1000
L2 = 0.01


@dataclass
class Features:
    keys: list[str]
    labels: list[bool]
    distances: list[float]
    matrix: np.ndarray


def extract(client: httpx.Client, model: str, digest: str, items: list[Template]) -> Features:
    _, vectors, results = encode_templates(client, model, digest, items)
    cases = [item for item in items if item.label != "reference"]
    features = []
    distances = []
    for item in cases:
        nearest = results[item.key]
        if nearest.nearest_template_hash is None or nearest.score is None:
            raise ValueError("Не удалось определить ближайший эталон.")
        current = np.frombuffer(vectors[item.key], dtype="<f4")
        reference = np.frombuffer(vectors[nearest.nearest_template_hash], dtype="<f4")
        features.append(np.append(np.abs(current - reference), nearest.score))
        distances.append(nearest.score)
    return Features(
        [item.key for item in cases], [item.label == "novel" for item in cases],
        distances, np.stack(features),
    )


def sigmoid(values: np.ndarray) -> np.ndarray:
    return 1 / (1 + np.exp(-np.clip(values, -50, 50)))


def fit(train: Features) -> tuple[np.ndarray, float]:
    # Оба класса получают одинаковый суммарный вес. Свободный член не регуляризуем.
    labels = np.asarray(train.labels, dtype=np.float64)
    importance = np.where(labels == 1, 0.5 / labels.sum(), 0.5 / (len(labels) - labels.sum()))
    weights = np.zeros(train.matrix.shape[1])
    bias = 0.0
    for _ in range(STEPS):
        residuals = importance * (sigmoid(train.matrix @ weights + bias) - labels)
        weights -= 0.25 * (train.matrix.T @ residuals + L2 * weights)
        bias -= 0.25 * float(residuals.sum())
    return weights, bias


class Candidate(BaseModel):
    version: Literal["embedding-difference-v1"] = "embedding-difference-v1"
    model: str
    model_digest: str
    normalizer: str
    detector: str
    train_sha256: str
    evaluation_sha256: str
    train_size: int
    weights: list[FiniteFloat] = Field(min_length=2)
    bias: FiniteFloat
    threshold: float = Field(gt=0, le=1)
    baseline_threshold: float = Field(gt=0, le=2)

    def compare(self, data: Features) -> dict:
        if data.matrix.shape[1] != len(self.weights):
            raise ValueError("Изменилась размерность признаков.")
        scores = sigmoid(data.matrix @ np.asarray(self.weights) + self.bias).tolist()
        return {
            "baseline": evaluate(data.labels, data.distances, self.baseline_threshold),
            "classifier": evaluate(data.labels, scores, self.threshold),
            "cases": [
                {"template_hash": key, "novel": label, "distance": distance, "classifier_score": score}
                for key, label, distance, score in zip(
                    data.keys, data.labels, data.distances, scores, strict=True,
                )
            ],
        }


def train_candidate(train: Features, validation: Features, **metadata) -> Candidate:
    weights, bias = fit(train)
    scores = sigmoid(validation.matrix @ weights + bias).tolist()
    return Candidate(
        **metadata, train_size=len(train.keys), weights=weights.tolist(), bias=bias,
        threshold=calibrate(validation.labels, scores, max_score=1),
        baseline_threshold=calibrate(validation.labels, validation.distances),
    )
