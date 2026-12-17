from app.services.redact import redact_pii


def test_redact_phone():
    assert "[PHONE]" in redact_pii("call me 01712345678")