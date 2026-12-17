"""Ingest law texts into pgvector (stub for MVP — corpus served via keyword retriever)."""

from pathlib import Path

CORPUS = Path(__file__).parent / "corpus"


def ingest_all() -> int:
    return len(list(CORPUS.glob("*.txt")))