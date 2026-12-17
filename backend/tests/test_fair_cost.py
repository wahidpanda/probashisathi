from app.agents.nodes.intake import classify_intent
from app.services.agency import extract_license, normalize_license
from app.services.fair_cost import assess, extract_amount_bdt, find_country, get_country, is_fair_cost_query


def test_amount_parsing_variants():
    assert extract_amount_bdt("এজেন্সি ৫ লাখ চায়") == 500_000
    assert extract_amount_bdt("agency 4.5 lakh taka chay") == 450_000
    assert extract_amount_bdt("দালাল ১,৬৫,০০০ টাকা নিয়েছে") == 165_000
    assert extract_amount_bdt("পাঁচ লাখ টাকা লাগবে") == 500_000
    assert extract_amount_bdt("সাড়ে তিন লাখ") == 350_000
    assert extract_amount_bdt("RL-1234 নম্বর এজেন্সি") is None


def test_country_detection():
    assert find_country("সৌদি যেতে কত খরচ")["code"] == "SA"
    assert find_country("going to Dubai next month")["code"] == "AE"
    assert find_country("মালয়েশিয়া")["code"] == "MY"
    assert find_country("hello there") is None


def test_assess_verdicts():
    sa = get_country("SA")
    assert assess(sa, 500_000)["verdict"] == "over"
    assert assess(sa, 160_000)["verdict"] == "within"
    assert assess(sa, 170_000)["verdict"] == "slightly_over"
    assert assess(sa, 50_000, female_domestic=True)["max_bdt"] == 0
    assert assess(sa, None)["verdict"] == "info"
    assert assess(sa, 500_000)["sources"]


def test_fair_cost_intent_routing():
    assert is_fair_cost_query("সৌদি যেতে এজেন্সি ৫ লাখ চায়")
    assert not is_fair_cost_query("আমার বেতন ৩০ হাজার টাকা পাইনি")
    assert classify_intent("সৌদি যেতে এজেন্সি ৫ লাখ চায়") == "fair_cost"
    assert classify_intent("ওমানে সরকারি খরচ কত?") == "fair_cost"
    assert classify_intent("জরুরি! পাসপোর্ট নিয়ে গেছে") == "emergency"


def test_license_normalisation():
    assert normalize_license("rl 123") == "RL-123"
    assert normalize_license("আরএল-১২৩৪") == "RL-1234"
    assert normalize_license("0456") == "RL-456"
    assert extract_license("Agency X (R.L. No. 789) took money") == "RL-789"
    assert normalize_license("some agency") is None


def test_fair_cost_node_reply():
    from app.agents.graph import run_agent

    out = run_agent({"text": "সৌদি যেতে এজেন্সি ৫ লাখ চায়", "language": "bn"})
    assert out["intent"] == "fair_cost"
    assert "১,৬৫,০০০" in out["response_bn"]
    assert out["fair_cost"]["verdict"] == "over"
