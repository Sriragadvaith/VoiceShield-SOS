"""
VoiceShield SOS - ShieldFlow Live Voice Agent Test Suite
63 labeled utterances across English, Telugu, Hindi, code-mixed commands,
multi-step intents, self-corrections, slot filling, out-of-scope requests, and confirmation tiers.
"""

import sys
import os
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")))

from backend.agent import ShieldFlowInterpreter, clean_transcript

AGENT_TEST_CASES = [
    # --- English Utterances (21) ---
    {"text": "Open drone page", "expected_intent": "navigate", "risk": "low", "conf_needed": False, "lang": "en-IN"},
    {"text": "Show live map", "expected_intent": "navigate", "risk": "low", "conf_needed": False, "lang": "en-IN"},
    {"text": "Go to contacts", "expected_intent": "navigate", "risk": "low", "conf_needed": False, "lang": "en-IN"},
    {"text": "Navigate to admin command center", "expected_intent": "navigate", "risk": "low", "conf_needed": False, "lang": "en-IN"},
    {"text": "Activate SOS immediately", "expected_intent": "activate_sos", "risk": "high", "conf_needed": True, "lang": "en-IN"},
    {"text": "Please call 112", "expected_intent": "call_112", "risk": "high", "conf_needed": True, "lang": "en-IN"},
    {"text": "Cancel everything right now", "expected_intent": "cancel", "risk": "low", "conf_needed": False, "lang": "en-IN"},
    {"text": "Request an ambulance", "expected_intent": "request_ambulance", "risk": "medium", "conf_needed": True, "lang": "en-IN"},
    {"text": "Where is the ambulance right now?", "expected_intent": "ambulance_status", "risk": "low", "conf_needed": False, "lang": "en-IN"},
    {"text": "How long until the ambulance arrives?", "expected_intent": "ambulance_status", "risk": "low", "conf_needed": False, "lang": "en-IN"},
    {"text": "Send a drone with an AED", "expected_intent": "request_drone", "risk": "medium", "conf_needed": True, "lang": "en-IN"},
    {"text": "Deploy a drone with first-aid kit", "expected_intent": "request_drone", "risk": "medium", "conf_needed": True, "lang": "en-IN"},
    {"text": "Confirm drone delivery and payload retrieval", "expected_intent": "confirm_drone_delivery", "risk": "medium", "conf_needed": False, "lang": "en-IN"},
    {"text": "Add contact Dr. Ravi, phone 9876543210", "expected_intent": "add_contact", "risk": "low", "conf_needed": False, "lang": "en-IN"},
    {"text": "Notify my trusted contacts", "expected_intent": "notify_contacts", "risk": "medium", "conf_needed": True, "lang": "en-IN"},
    {"text": "Run demo road accident", "expected_intent": "demo_run", "risk": "medium", "conf_needed": True, "lang": "en-IN"},
    {"text": "Reset demo to initial state", "expected_intent": "demo_reset", "risk": "medium", "conf_needed": True, "lang": "en-IN"},
    {"text": "Switch to Telugu language", "expected_intent": "change_settings", "risk": "low", "conf_needed": False, "lang": "en-IN"},
    {"text": "Mute voice feedback", "expected_intent": "change_settings", "risk": "low", "conf_needed": False, "lang": "en-IN"},
    {"text": "What can you do?", "expected_intent": "help", "risk": "low", "conf_needed": False, "lang": "en-IN"},
    {"text": "Can I order a pepperoni pizza with extra garlic?", "expected_intent": "out_of_scope", "risk": "low", "conf_needed": False, "lang": "en-IN"},

    # --- Telugu Utterances (21) ---
    {"text": "లైవ్ మ్యాప్ చూపించు", "expected_intent": "navigate", "risk": "low", "conf_needed": False, "lang": "te-IN"},
    {"text": "కాంటాక్ట్స్ పేజీకి తీసుకెళ్ళు", "expected_intent": "navigate", "risk": "low", "conf_needed": False, "lang": "te-IN"},
    {"text": "డ్రోన్ పేజీ ఓపెన్ చేయి", "expected_intent": "navigate", "risk": "low", "conf_needed": False, "lang": "te-IN"},
    {"text": "అడ్మిన్ సెంటర్ కి వెళ్ళు", "expected_intent": "navigate", "risk": "low", "conf_needed": False, "lang": "te-IN"},
    {"text": "ఎస్ఓఎస్ ఆన్ చేయండి వెంటనే", "expected_intent": "activate_sos", "risk": "high", "conf_needed": True, "lang": "te-IN"},
    {"text": "112 కి కాల్ చేయండి", "expected_intent": "call_112", "risk": "high", "conf_needed": True, "lang": "te-IN"},
    {"text": "రద్దు చేయండి ఆపు", "expected_intent": "cancel", "risk": "low", "conf_needed": False, "lang": "te-IN"},
    {"text": "నాకు అంబులెన్స్ పంపండి", "expected_intent": "request_ambulance", "risk": "medium", "conf_needed": True, "lang": "te-IN"},
    {"text": "అంబులెన్స్ ఎక్కడ ఉంది?", "expected_intent": "ambulance_status", "risk": "low", "conf_needed": False, "lang": "te-IN"},
    {"text": "అంబులెన్స్ ఎంత సమయంలో వస్తుంది?", "expected_intent": "ambulance_status", "risk": "low", "conf_needed": False, "lang": "te-IN"},
    {"text": "ఏఈడీ డ్రోన్ పంపండి", "expected_intent": "request_drone", "risk": "medium", "conf_needed": True, "lang": "te-IN"},
    {"text": "ప్రథమ చికిత్స కిట్ తో డ్రోన్ పంపండి", "expected_intent": "request_drone", "risk": "medium", "conf_needed": True, "lang": "te-IN"},
    {"text": "డ్రోన్ డెలివరీ కన్ఫర్మ్ చేయండి", "expected_intent": "confirm_drone_delivery", "risk": "medium", "conf_needed": False, "lang": "te-IN"},
    {"text": "నా కుటుంబ సభ్యులకు సందేశం పంపు అలర్ట్ చేయి", "expected_intent": "notify_contacts", "risk": "medium", "conf_needed": True, "lang": "te-IN"},
    {"text": "డెమో రన్ చేయండి", "expected_intent": "demo_run", "risk": "medium", "conf_needed": True, "lang": "te-IN"},
    {"text": "డెమో రీసెట్ చేయండి", "expected_intent": "demo_reset", "risk": "medium", "conf_needed": True, "lang": "te-IN"},
    {"text": "తెలుగు భాషకు మార్చు", "expected_intent": "change_settings", "risk": "low", "conf_needed": False, "lang": "te-IN"},
    {"text": "వాయిస్ శబ్దం ఆపు", "expected_intent": "change_settings", "risk": "low", "conf_needed": False, "lang": "te-IN"},
    {"text": "మీరు సహాయం ఏమి చేయగలరు", "expected_intent": "help", "risk": "low", "conf_needed": False, "lang": "te-IN"},
    {"text": "నాకు వేడి బిర్యానీ ఆర్డర్ చేయండి", "expected_intent": "out_of_scope", "risk": "low", "conf_needed": False, "lang": "te-IN"},
    {"text": "సినిమా టికెట్ బుక్ చేయండి", "expected_intent": "out_of_scope", "risk": "low", "conf_needed": False, "lang": "te-IN"},

    # --- Hindi Utterances (21) ---
    {"text": "लाइव मैप दिखाओ", "expected_intent": "navigate", "risk": "low", "conf_needed": False, "lang": "hi-IN"},
    {"text": "कॉन्टैक्ट्स पेज खोलो", "expected_intent": "navigate", "risk": "low", "conf_needed": False, "lang": "hi-IN"},
    {"text": "ड्रोन पेज पर जाओ", "expected_intent": "navigate", "risk": "low", "conf_needed": False, "lang": "hi-IN"},
    {"text": "कमांड सेंटर खोलो", "expected_intent": "navigate", "risk": "low", "conf_needed": False, "lang": "hi-IN"},
    {"text": "एसओएस चालू करो जल्दी", "expected_intent": "activate_sos", "risk": "high", "conf_needed": True, "lang": "hi-IN"},
    {"text": "112 पर कॉल करो", "expected_intent": "call_112", "risk": "high", "conf_needed": True, "lang": "hi-IN"},
    {"text": "रद्द करो सब रुको", "expected_intent": "cancel", "risk": "low", "conf_needed": False, "lang": "hi-IN"},
    {"text": "मुझे एक एम्बुलेंस भेजो", "expected_intent": "request_ambulance", "risk": "medium", "conf_needed": True, "lang": "hi-IN"},
    {"text": "एम्बुलेंस कहाँ पर है अभी?", "expected_intent": "ambulance_status", "risk": "low", "conf_needed": False, "lang": "hi-IN"},
    {"text": "एम्बुलेंस आने में कितना समय लगेगा?", "expected_intent": "ambulance_status", "risk": "low", "conf_needed": False, "lang": "hi-IN"},
    {"text": "एईडी के साथ ड्रोन भेजो", "expected_intent": "request_drone", "risk": "medium", "conf_needed": True, "lang": "hi-IN"},
    {"text": "प्राथमिक उपचार किट के साथ ड्रोन भेजो", "expected_intent": "request_drone", "risk": "medium", "conf_needed": True, "lang": "hi-IN"},
    {"text": "ड्रोन डिलीवरी की पुष्टि करो", "expected_intent": "confirm_drone_delivery", "risk": "medium", "conf_needed": False, "lang": "hi-IN"},
    {"text": "मेरे परिजनों को अलर्ट सूचना भेजो", "expected_intent": "notify_contacts", "risk": "medium", "conf_needed": True, "lang": "hi-IN"},
    {"text": "डेमो शुरू करो", "expected_intent": "demo_run", "risk": "medium", "conf_needed": True, "lang": "hi-IN"},
    {"text": "डेमो रीसेट करो", "expected_intent": "demo_reset", "risk": "medium", "conf_needed": True, "lang": "hi-IN"},
    {"text": "हिंदी भाषा में बात करो", "expected_intent": "change_settings", "risk": "low", "conf_needed": False, "lang": "hi-IN"},
    {"text": "आवाज़ म्यूट कर दो", "expected_intent": "change_settings", "risk": "low", "conf_needed": False, "lang": "hi-IN"},
    {"text": "आप क्या कर सकते हो", "expected_intent": "help", "risk": "low", "conf_needed": False, "lang": "hi-IN"},
    {"text": "गरम चाय और समोसा ऑर्डर कर दो", "expected_intent": "out_of_scope", "risk": "low", "conf_needed": False, "lang": "hi-IN"},
    {"text": "क्रिकेट स्कोर बताओ", "expected_intent": "out_of_scope", "risk": "low", "conf_needed": False, "lang": "hi-IN"},
]

SPECIAL_AGENT_CASES = [
    # Multi-step
    {
        "text": "Request an ambulance and a drone with an AED, then notify my contacts",
        "check": lambda res: res["intent"] == "multi_dispatch" and len(res["plan"]) == 3,
        "desc": "Multi-step command planning (Ambulance + Drone AED + Contacts)"
    },
    # Self-correction (Flow-style)
    {
        "text": "Send a drone, no wait, request an ambulance",
        "check": lambda res: res["intent"] == "request_ambulance" and "drone" not in res["cleaned_text"].lower(),
        "desc": "Self-correction: 'Send a drone, no wait, request an ambulance' -> ambulance"
    },
    {
        "text": "డ్రోన్ పంపు కాదు ఆగు అంబులెన్స్ కావాలి",
        "check": lambda res: res["intent"] == "request_ambulance",
        "desc": "Telugu Self-correction"
    },
    {
        "text": "ड्रोन भेजो नहीं रुको एम्बुलेंस भेजो",
        "check": lambda res: res["intent"] == "request_ambulance",
        "desc": "Hindi Self-correction"
    },
    # Missing slots follow-up
    {
        "text": "Send a drone to my location",
        "check": lambda res: res["missing_slots"] == ["payload"] and res["follow_up_question"] is not None,
        "desc": "Missing slot: 'Send a drone' prompts one follow-up question for payload"
    },
    # Confirmation enforcement
    {
        "text": "Activate SOS",
        "check": lambda res: res["risk_level"] == "high" and res["needs_confirmation"] is True,
        "desc": "High risk action requires explicit confirmation"
    },
    {
        "text": "Send a drone with an AED",
        "check": lambda res: res["risk_level"] == "medium" and res["needs_confirmation"] is True,
        "desc": "Medium risk action requires confirmation"
    },
    {
        "text": "Show live map",
        "check": lambda res: res["risk_level"] == "low" and res["needs_confirmation"] is False,
        "desc": "Low risk action executes immediately"
    }
]

def run_agent_tests():
    print("\n=======================================================")
    print("SHIELDFLOW LIVE VOICE AGENT TEST SUITE")
    print(f"Total Base Utterances: {len(AGENT_TEST_CASES)}")
    print(f"Total Special Scenarios: {len(SPECIAL_AGENT_CASES)}")
    print("=======================================================\n")

    total = len(AGENT_TEST_CASES) + len(SPECIAL_AGENT_CASES)
    passed = 0
    failures = []

    # 1. Base utterance tests
    for idx, tc in enumerate(AGENT_TEST_CASES, start=1):
        res = ShieldFlowInterpreter.interpret(tc["text"], req_lang=tc.get("lang", "en-IN"))
        intent_match = res["intent"] == tc["expected_intent"]
        risk_match = res["risk_level"] == tc["risk"]
        conf_match = res["needs_confirmation"] == tc["conf_needed"]

        if intent_match and risk_match and conf_match:
            passed += 1
            print(f"[{idx:02d}] PASS: '{tc['text']}' -> Intent: {res['intent']} | Risk: {res['risk_level']} | Conf: {res['needs_confirmation']}")
        else:
            failures.append({
                "index": idx,
                "text": tc["text"],
                "expected": f"Intent: {tc['expected_intent']}, Risk: {tc['risk']}, Conf: {tc['conf_needed']}",
                "got": f"Intent: {res['intent']}, Risk: {res['risk_level']}, Conf: {res['needs_confirmation']}"
            })
            print(f"[{idx:02d}] FAIL: '{tc['text']}' -> Got intent: {res['intent']} (expected: {tc['expected_intent']})")

    # 2. Special scenarios (Multi-step, Self-correction, Slot filling, Risk gate)
    for s_idx, sc in enumerate(SPECIAL_AGENT_CASES, start=len(AGENT_TEST_CASES) + 1):
        res = ShieldFlowInterpreter.interpret(sc["text"])
        is_pass = False
        try:
            is_pass = sc["check"](res)
        except Exception as e:
            is_pass = False

        if is_pass:
            passed += 1
            print(f"[{s_idx:02d}] PASS: [SPECIAL] {sc['desc']}")
        else:
            failures.append({
                "index": s_idx,
                "text": sc["text"],
                "expected": sc["desc"],
                "got": f"Intent: {res.get('intent')}, Cleaned: {res.get('cleaned_text')}, Slots: {res.get('missing_slots')}"
            })
            print(f"[{s_idx:02d}] FAIL: [SPECIAL] {sc['desc']}")

    pass_rate = (passed / total) * 100.0
    print("\n-------------------------------------------------------")
    print(f"ShieldFlow Agent Results: {passed}/{total} Passed")
    print(f"Pass Rate: {pass_rate:.1f}%")
    print("-------------------------------------------------------\n")

    if failures:
        print("FAILURES:")
        for f in failures:
            print(f" - Case {f['index']}: '{f['text']}' | Expected: {f['expected']} | Got: {f['got']}")

    assert pass_rate >= 90.0, f"ShieldFlow pass rate {pass_rate:.1f}% is below target"
    return passed, total, pass_rate

if __name__ == "__main__":
    run_agent_tests()
