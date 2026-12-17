from typing import Any, Literal, TypedDict

Intent = Literal[
    "offer_screen",
    "checkin",
    "wage",
    "evidence",
    "complaint",
    "emergency",
    "question",
    "menu",
    "fair_cost",
]


class GraphState(TypedDict, total=False):
    user_id: str
    worker_id: str
    channel: str
    language: str
    intent: Intent
    text: str
    audio_b64: str
    image_b64: str
    extracted: dict[str, Any]
    rule_results: list[dict]
    violations: list[dict]
    response_bn: str
    response_audio_b64: str
    needs_human: bool
    checkin_step: int
    checkin_partial: dict
    complaint_draft: str
    interrupt: str
    law_references: list[dict]
    fair_cost: dict | None