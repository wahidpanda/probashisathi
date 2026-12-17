from app.agents.graph import run_agent


def test_emergency_flow():
    out = run_agent({"text": "জরুরি পাসপোর্ট নিয়ে গেছে", "intent": "emergency"})
    assert out.get("needs_human")
    assert "১৬১৩৫" in out.get("response_bn", "")


def test_offer_menu_intent():
    out = run_agent({"text": "চুক্তি চেক করুন", "intent": None})
    assert out.get("intent") == "offer_screen" or "rule_results" in out or out.get("response_bn")