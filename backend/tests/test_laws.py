from app.rag.retriever import load_laws, retrieve_laws


def test_load_laws_not_empty():
    assert len(load_laws()) >= 10


def test_retrieve_fee_laws():
    hits = retrieve_laws("agency recruitment fee bmet", k=3)
    ids = {h["id"] for h in hits}
    assert "oem-act-s21-fees" in ids or "bmet-fee-cap-gcc" in ids