from fastapi import APIRouter, HTTPException

from app.rag.retriever import load_laws, retrieve_laws

router = APIRouter()


@router.get("")
def list_laws(q: str | None = None, tag: str | None = None):
    if q:
        items = retrieve_laws(q, k=20)
    else:
        items = load_laws()
    if tag:
        tag_l = tag.lower()
        items = [l for l in items if tag_l in [t.lower() for t in l.get("tags", [])]]
    return {"items": items, "count": len(items)}


@router.get("/{law_id}")
def get_law(law_id: str):
    for law in load_laws():
        if law["id"] == law_id:
            return law
    raise HTTPException(404, "Law entry not found")