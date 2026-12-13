"""Подготовка кандидата без изменения рабочего ML-обработчика."""

import argparse
import json
import sys
from hashlib import sha256
from itertools import product
from pathlib import Path

import httpx

from app.core.config import settings
from app.evaluation.dataset import SOURCE, Template, load_templates, parse_templates
from app.services.query_stats import NORMALIZER_VERSION
from app.services.sql_embeddings import VERSION, EmbeddingError, get_digest
from app.training.classifier import Candidate, extract, train_candidate

TRAIN = Path(__file__).with_name("templates.txt")


def training_data(source: str, evaluation: list[Template]) -> list[Template]:
    items = parse_templates(source, {"train"})
    if {item.family for item in items} & {item.family for item in evaluation}:
        raise ValueError("Группа train уже используется в validation или test.")
    if {item.key for item in items} & {item.key for item in evaluation}:
        raise ValueError("Нормализованный SQL из train уже встречается в validation или test.")
    return items


def triplets(items: list[Template]):
    for family in sorted({item.family for item in items}):
        group = [item for item in items if item.family == family]
        anchor = next(item.query for item in group if item.label == "reference")
        positives = [item.query for item in group if item.label == "normal"]
        negatives = [item.query for item in group if item.label == "novel"]
        for positive, negative in product(positives, negatives):
            yield {"anchor": anchor, "positive": positive, "negative": negative}


def run(args: argparse.Namespace) -> None:
    evaluation = load_templates()
    protocol = dict(
        evaluation_sha256=sha256(SOURCE.read_bytes()).hexdigest(),
        normalizer=NORMALIZER_VERSION, detector=VERSION,
    )
    if args.command == "test":
        artifact = sys.stdin.buffer.read()
        candidate = Candidate.model_validate_json(artifact)
        if any(getattr(candidate, key) != value for key, value in protocol.items()):
            raise ValueError("Изменились данные оценки, нормализатор или алгоритм поиска эталона.")
        model = candidate.model
    else:
        source = sys.stdin.read() if args.stdin else TRAIN.read_text(encoding="utf-8")
        items = training_data(source, evaluation)
        if args.command == "triplets":
            for row in triplets(items):
                print(json.dumps(row, ensure_ascii=False))
            return
        model = args.model

    with httpx.Client(base_url=settings.ollama_url, timeout=180, trust_env=False) as client:
        digest = get_digest(client, model)
        if args.command == "test":
            if digest != candidate.model_digest:
                raise ValueError("Веса Ollama изменились с момента обучения.")
            test = extract(client, model, digest, [x for x in evaluation if x.split == "test"])
            report = {
                **candidate.model_dump(exclude={"weights", "bias"}),
                "candidate_sha256": sha256(artifact).hexdigest(),
                "test": candidate.compare(test),
            }
        else:
            train = extract(client, model, digest, items)
            validation = extract(client, model, digest, [x for x in evaluation if x.split == "validation"])
            candidate = train_candidate(
                train, validation, model=model, model_digest=digest,
                train_sha256=sha256(source.encode()).hexdigest(), **protocol,
            )
            report = {**candidate.model_dump(), "validation": candidate.compare(validation)}
    print(json.dumps(report, ensure_ascii=False, indent=2, allow_nan=False))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    fit = commands.add_parser("fit", help="Обучить классификатор и подобрать пороги по validation")
    fit.add_argument("--model", default=settings.ollama_model, help="Установленная модель Ollama")
    export = commands.add_parser("triplets", help="Выгрузить обучающие тройки в JSONL")
    for command in (fit, export):
        command.add_argument("--stdin", action="store_true", help="Читать полный набор train из stdin")
    commands.add_parser("test", help="Прочитать сохранённого кандидата из stdin и оценить на test")
    try:
        run(parser.parse_args())
    except (httpx.HTTPError, EmbeddingError, ValueError, OSError) as error:
        parser.exit(1, f"Операция не завершена: {error}\n")
