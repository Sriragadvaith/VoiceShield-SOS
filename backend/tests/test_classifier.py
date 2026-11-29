"""
VoiceShield SOS - Pure Emergency Classifier Test Suite
Tests 42 labeled phrases across English, Telugu, Hindi, code-mixed, and 6 negative/out-of-scope controls.
Calculates and prints the exact measured pass rate.
"""

import sys
import os
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")))

from backend.classifier import classify_emergency

TEST_CASES = [
    # --- English Cases (13) ---
    {"text": "Activate SOS immediately", "expected": "general emergency", "lang": "en-IN"},
    {"text": "Help me, I am in danger", "expected": "personal safety threat", "lang": "en-IN"},
    {"text": "Severe road accident on the highway", "expected": "road accident", "lang": "en-IN"},
    {"text": "Car crash near the intersection", "expected": "road accident", "lang": "en-IN"},
    {"text": "Patient is having breathing difficulty", "expected": "breathing difficulty", "lang": "en-IN"},
    {"text": "I cannot breathe, please help", "expected": "breathing difficulty", "lang": "en-IN"},
    {"text": "Someone fainted and collapsed here", "expected": "unconsciousness", "lang": "en-IN"},
    {"text": "He is unconscious and unresponsive", "expected": "unconsciousness", "lang": "en-IN"},
    {"text": "Building caught fire with heavy smoke", "expected": "fire", "lang": "en-IN"},
    {"text": "Someone is stalking and chasing me", "expected": "personal safety threat", "lang": "en-IN"},
    {"text": "Severe chest pain, I need an ambulance", "expected": "medical emergency", "lang": "en-IN"},
    {"text": "Patient has heavy bleeding and heart attack", "expected": "medical emergency", "lang": "en-IN"},
    {"text": "Need urgent help right now", "expected": "general emergency", "lang": "en-IN"},

    # --- Telugu Cases (13) ---
    {"text": "రోడ్డు ప్రమాదం జరిగింది వెంటనే రండి", "expected": "road accident", "lang": "te-IN"},
    {"text": "కారు ఢీకొంది పెద్ద ప్రమాదం", "expected": "road accident", "lang": "te-IN"},
    {"text": "శ్వాస ఆడటం లేదు ఊపిరి తీసుకోవడం కష్టంగా ఉంది", "expected": "breathing difficulty", "lang": "te-IN"},
    {"text": "ఆయనకు స్పృహ తప్పిపోయింది పడిపోయాడు", "expected": "unconsciousness", "lang": "te-IN"},
    {"text": "ఇంట్లో మంటలు చెలరేగాయి అగ్ని ప్రమాదం", "expected": "fire", "lang": "te-IN"},
    {"text": "నన్ను ఎవరో వెంబడిస్తున్నారు రక్షించండి", "expected": "personal safety threat", "lang": "te-IN"},
    {"text": "గుండె నొప్పిగా ఉంది అంబులెన్స్ కావాలి", "expected": "medical emergency", "lang": "te-IN"},
    {"text": "తీవ్రమైన రక్తం కారుతోంది వైద్య సహాయం", "expected": "medical emergency", "lang": "te-IN"},
    {"text": "నాకు వెంటనే సహాయం చేయండి కాపాడండి", "expected": "general emergency", "lang": "te-IN"},
    {"text": "ఎస్ఓఎస్ ఆన్ చేయండి", "expected": "general emergency", "lang": "te-IN"},
    {"text": "road pramadam jarigindi ambulance pampandi", "expected": "road accident", "lang": "te-IN"},
    {"text": "swasa aadadam ledu emergency", "expected": "breathing difficulty", "lang": "te-IN"},
    {"text": "spruha ledu padipoyadu help cheyyandi", "expected": "unconsciousness", "lang": "te-IN"},

    # --- Hindi Cases (13) ---
    {"text": "सड़क दुर्घटना हो गई है बहुत चोट लगी है", "expected": "road accident", "lang": "hi-IN"},
    {"text": "कार की भीषण टक्कर हो गई", "expected": "road accident", "lang": "hi-IN"},
    {"text": "मरीज को सांस नहीं आ रही है दम घुट रहा है", "expected": "breathing difficulty", "lang": "hi-IN"},
    {"text": "वह बेहोश हो गया है कोई होश नहीं है", "expected": "unconsciousness", "lang": "unconsciousness"},
    {"text": "दुकान में भीषण आग लग गई है धुआं निकल रहा है", "expected": "fire", "lang": "hi-IN"},
    {"text": "कोई मेरा पीछा कर रहा है मुझ पर हमला हुआ है", "expected": "personal safety threat", "lang": "hi-IN"},
    {"text": "सीने में बहुत तेज दर्द है एम्बुलेंस भेजो", "expected": "medical emergency", "lang": "hi-IN"},
    {"text": "गंभीर हार्ट अटैक आया है जल्दी आओ", "expected": "medical emergency", "lang": "hi-IN"},
    {"text": "मेरी तुरंत मदद करो मुझे बचाओ", "expected": "general emergency", "lang": "hi-IN"},
    {"text": "एसओएस चालू करो आपातकाल है", "expected": "general emergency", "lang": "hi-IN"},
    {"text": "sadak durghatna ho gayi gaadi lad gayi", "expected": "road accident", "lang": "hi-IN"},
    {"text": "saans nahi aa rahi dam ghut raha hai", "expected": "breathing difficulty", "lang": "hi-IN"},
    {"text": "behosh pada hai jaldi ambulance bhejo", "expected": "unconsciousness", "lang": "hi-IN"},

    # --- Negative & Out of Scope Controls (3 Negatives + 3 Out-of-Scope) ---
    {"text": "This is not an emergency, just a fire drill", "expected": "negative", "lang": "en-IN"},
    {"text": "ఇది ప్రమాదం కాదు కేవలం టెస్టింగ్ మాత్రమే", "expected": "negative", "lang": "te-IN"},
    {"text": "कोई इमर्जेंसी नहीं है यह केवल अभ्यास ड्रिल है", "expected": "negative", "lang": "hi-IN"},
    {"text": "Can I order a pepperoni pizza with extra cheese?", "expected": "out_of_scope", "lang": "en-IN"},
    {"text": "నాకు బిర్యానీ కావాలి", "expected": "out_of_scope", "lang": "te-IN"},
    {"text": "मुझे गरम चाय और समोसा चाहिए", "expected": "out_of_scope", "lang": "hi-IN"},
]

def run_classifier_tests():
    total = len(TEST_CASES)
    passed = 0
    failures = []

    print("\n=======================================================")
    print("VOICESHIELD SOS - PURE EMERGENCY CLASSIFIER TEST SUITE")
    print(f"Total Test Cases: {total}")
    print("=======================================================\n")

    for idx, tc in enumerate(TEST_CASES, start=1):
        text = tc["text"]
        expected = tc["expected"]
        res = classify_emergency(text, requested_lang=tc.get("lang", "en-IN"))
        
        # Check correctness
        is_pass = False
        if expected == "negative":
            is_pass = res["is_negated"] is True or res["confidence"] < 0.5
        elif expected == "out_of_scope":
            is_pass = res["category"] == "out_of_scope" or res["out_of_scope"] is not None
        else:
            is_pass = res["category"] == expected and res["confidence"] >= 0.70 and not res["is_negated"]

        if is_pass:
            passed += 1
            print(f"[{idx:02d}] PASS: '{text}' -> {res['category']} (conf: {res['confidence']:.2f}, prio: {res['priority']})")
        else:
            failures.append({
                "index": idx,
                "text": text,
                "expected": expected,
                "actual": res["category"],
                "confidence": res["confidence"],
                "is_negated": res["is_negated"],
                "out_of_scope": res["out_of_scope"]
            })
            print(f"[{idx:02d}] FAIL: '{text}' -> Got: {res['category']} (expected: {expected})")

    pass_rate = (passed / total) * 100.0
    print("\n-------------------------------------------------------")
    print(f"Results: {passed}/{total} Passed")
    print(f"Pass Rate: {pass_rate:.1f}%")
    print("-------------------------------------------------------\n")

    if failures:
        print("FAILURES LIST:")
        for f in failures:
            print(f" - Case {f['index']}: '{f['text']}' | Expected '{f['expected']}' but got '{f['actual']}' (negated: {f['is_negated']})")

    assert pass_rate >= 90.0, f"Classifier pass rate {pass_rate:.1f}% is below 90% target"
    return passed, total, pass_rate

if __name__ == "__main__":
    run_classifier_tests()
