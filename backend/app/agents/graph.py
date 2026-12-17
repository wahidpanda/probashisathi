from typing import Literal

from langgraph.graph import END, StateGraph

from app.agents.nodes.checkin import checkin_node
from app.agents.nodes.comparator import comparator_node
from app.agents.nodes.complaint import complaint_node
from app.agents.nodes.emergency import emergency_node
from app.agents.nodes.explainer import explainer_node
from app.agents.nodes.fair_cost import fair_cost_node
from app.agents.nodes.law_qa import law_qa_node
from app.agents.nodes.intake import intake_node
from app.agents.nodes.offer_screen import offer_screen_node
from app.agents.state import GraphState


def route_intent(state: GraphState) -> str:
    intent = state.get("intent") or "question"
    if intent == "emergency":
        return "emergency"
    if intent == "fair_cost":
        return "fair_cost"
    if intent == "offer_screen":
        return "offer_screen"
    if intent == "checkin":
        partial = state.get("checkin_partial") or {}
        if len(partial) < 4 or state.get("interrupt") == "checkin":
            return "checkin"
        return "comparator"
    if intent == "complaint":
        return "complaint"
    if intent == "question":
        return "law_qa"
    return "explainer"


def route_after_checkin(state: GraphState):
    if state.get("interrupt") == "checkin":
        return END
    return "comparator"


def build_graph():
    g = StateGraph(GraphState)
    g.add_node("intake", intake_node)
    g.add_node("offer_screen", offer_screen_node)
    g.add_node("checkin", checkin_node)
    g.add_node("comparator", comparator_node)
    g.add_node("complaint", complaint_node)
    g.add_node("emergency", emergency_node)
    g.add_node("explainer", explainer_node)
    g.add_node("law_qa", law_qa_node)
    g.add_node("fair_cost", fair_cost_node)

    g.set_entry_point("intake")
    g.add_conditional_edges("intake", route_intent, {
        "emergency": "emergency",
        "fair_cost": "fair_cost",
        "offer_screen": "offer_screen",
        "checkin": "checkin",
        "complaint": "complaint",
        "comparator": "comparator",
        "explainer": "explainer",
        "law_qa": "law_qa",
    })
    g.add_edge("offer_screen", "explainer")
    g.add_conditional_edges(
        "checkin",
        route_after_checkin,
        {"comparator": "comparator", END: END},
    )
    g.add_edge("comparator", "explainer")
    g.add_edge("complaint", END)
    g.add_edge("emergency", END)
    g.add_edge("explainer", END)
    g.add_edge("law_qa", END)
    g.add_edge("fair_cost", END)
    return g.compile()


_graph = None


def run_agent(state: GraphState) -> GraphState:
    global _graph
    if _graph is None:
        _graph = build_graph()
    result = _graph.invoke(state)
    return result