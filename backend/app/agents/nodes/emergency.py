from app.agents.state import GraphState

EMERGENCY_BN = """জরুরি সহায়তা:
১) নিকটস্থ হাসপাতাল বা পুলিশে যান — ৯৯৯
২) প্রবাসী বন্ধু কল সেন্টার: ১৬১৩৫
৩) পাসপোর্ট জব্দ হলে দূতাবাসে জানান
৪) এই অ্যাপে প্রমাণ (ছবি/ভয়েস) সংরক্ষণ করুন
আমরা এখনই এনজিও টিমকে জানিয়েছি — মানব সহায়তা প্রয়োজন।"""


def emergency_node(state: GraphState) -> GraphState:
    return {
        **state,
        "response_bn": EMERGENCY_BN,
        "needs_human": True,
        "violations": [{"severity": "critical", "rule_id": "emergency"}],
    }