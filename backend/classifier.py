"""
VoiceShield SOS - Pure Voice & Emergency Classifier Module
Multi-language rule-based lexicon with fuzzy matching, normalization, and negation detection.
Supports English (en-IN), Telugu (te-IN), Hindi (hi-IN) and code-mixed/romanized variants.
"""

import re
from typing import Dict, List, Optional, Any

CATEGORIES = [
    "road accident",
    "medical emergency",
    "breathing difficulty",
    "unconsciousness",
    "fire",
    "personal safety threat",
    "general emergency",
]

PRIORITY_MAP = {
    "road accident": "CRITICAL",
    "unconsciousness": "CRITICAL",
    "breathing difficulty": "CRITICAL",
    "fire": "HIGH",
    "personal safety threat": "HIGH",
    "medical emergency": "HIGH",
    "general emergency": "MEDIUM",
}

# Mis-hearing replacements (e.g. speech to text quirks)
PHONETIC_REPLACEMENTS = [
    (r"\bsauce\b", "sos"),
    (r"\bs\.o\.s\b", "sos"),
    (r"\ba\.e\.d\b", "aed"),
    (r"\bambulence\b", "ambulance"),
    (r"\bembulance\b", "ambulance"),
    (r"\bembulens\b", "ambulance"),
    (r"\bhelpme\b", "help me"),
    (r"\bmaddad\b", "madad"),
    (r"\bsahayamu\b", "sahayam"),
    (r"\baadadam\b", "aadatam"),
]

# Negation patterns across languages
NEGATION_PATTERNS = [
    r"\bnot\s+an?\b",
    r"\bno\s+emergency\b",
    r"\bjust\s+a\s+drill\b",
    r"\bfire\s+drill\b",
    r"\bnot\s+an?\s+accident\b",
    r"\bfalse\s+alarm\b",
    r"\btesting\b",
    r"\bjust\s+testing\b",
    r"\bjoke\b",
    r"\bkidding\b",
    r"\bnot\s+hurt\b",
    r"\bdon'?t\s+need\b",
    r"\bno\s+help\s+needed\b",
    # Hindi negations
    r"कोई\s*(इमर्जेंसी|आपातकाल|दुर्घटना)\s*नहीं",
    r"ड्रिल\s*है",
    r"मजाक\s*है",
    r"टेस्टिंग\s*है",
    r"ज़रूरत\s*नहीं",
    r"अभ्यास\s*ड्रिल",
    r"\bkoi\s+(emergency|durghatna)\s+nahi\b",
    r"\bnahi\s+chahiye\b",
    # Telugu negations
    r"ఎమర్జెన్సీ\s*కాదు",
    r"ప్రమాదం\s*కాదు",
    r"డ్రిల్\s*మాత్రమే",
    r"టెస్టింగ్\s*మాత్రమే",
    r"అవసరం\s*లేదు",
    r"\bkaadu\b",
    r"\bemergency\s+kaadu\b",
    r"\bpramadam\s+kaadu\b",
    r"\bavasaram\s+ledu\b",
]

# Category Lexicon: (english_keywords, telugu_script_and_roman, hindi_script_and_roman)
LEXICON: Dict[str, Dict[str, List[str]]] = {
    "road accident": {
        "en": [
            "road accident", "car crash", "bike accident", "hit and run", "vehicle collision",
            "car hit", "truck crash", "traffic accident", "accident on the road", "wreck"
        ],
        "te": [
            "ప్రమాదం", "రోడ్డు ప్రమాదం", "కారు ఢీకొంది", "బైక్ యాక్సిడెంట్", "యాక్సిడెంట్",
            "ఢీకొంది", "రోడ్డు ప్రమాదం జరిగింది",
            "pramadam", "road pramadam", "car crash", "bike accident", "accident jarigindi", "accident"
        ],
        "hi": [
            "सड़क दुर्घटना", "एक्सीडेंट", "कार टकरा गई", "बाइक दुर्घटना", "टक्कर हो गई",
            "टक्कर", "गाड़ी लड़ गई", "दुर्घटना",
            "sadak durghatna", "accident ho gaya", "car takkar", "gadi lad gayi", "takkar"
        ]
    },
    "breathing difficulty": {
        "en": [
            "breathing difficulty", "cannot breathe", "shortness of breath", "choking",
            "asthma attack", "hard to breathe", "unable to breathe", "gasping for air", "suffocating"
        ],
        "te": [
            "శ్వాస ఆడటం లేదు", "ఊపిరి ఆడటం లేదు", "శ్వాస తీసుకోవడం కష్టంగా ఉంది", "ఆయాసం", "శ్వాస", "ఊపిరి",
            "swasa aadatam ledu", "swasa aadadam ledu", "oopiri aadadam ledu", "swasa kastam", "aayasam", "swasa"
        ],
        "hi": [
            "सांस नहीं आ रही", "सांस फूल रही है", "दम घुट रहा है", "सांस लेने में तकलीफ", "सांस फूल रही", "दम घुट",
            "saans nahi aa rahi", "saans phool rahi", "dam ghut raha", "saans lene me takleef"
        ]
    },
    "unconsciousness": {
        "en": [
            "unconscious", "passed out", "fainted", "collapsed", "not responding",
            "unresponsive", "lost consciousness", "blacked out", "fallen unconscious"
        ],
        "te": [
            "స్పృహ తప్పిపోయింది", "స్పృహ తప్పిపోయాడు", "స్పృహ లేదు", "స్పృహ తప్పి", "స్పృహ",
            "కళ్ళు తిరిగి పడిపోయాడు", "పడిపోయాడు మాట్లాడట్లేదు",
            "spruha tappipoyadu", "spruha tappipoyindi", "spruha ledu", "kallu tirigi padipoyadu", "padipoyadu"
        ],
        "hi": [
            "बेहोश हो गया", "बेहोश पड़ा है", "चक्कर खाकर गिर गया", "होश नहीं है", "कोई जवाब नहीं दे रहा",
            "बेहोश", "होश नहीं",
            "behosh ho gaya", "behosh pada hai", "hosh nahi hai", "gir gaya behosh"
        ]
    },
    "fire": {
        "en": [
            "fire", "building on fire", "smoke everywhere", "caught fire", "flames", "gas leak fire", "explosion"
        ],
        "te": [
            "మంటలు", "నిప్పు అంటుకుంది", "అగ్ని ప్రమాదం", "పొగ వస్తోంది", "కాలిపోతోంది", "అగ్ని", "మంటలు చెలరేగాయి",
            "mantalu", "nippu antukundi", "agni pramadam", "poga vastondi"
        ],
        "hi": [
            "आग लग गई", "आग", "धुआं निकल रहा है", "भयंकर आग", "आग की लपटें", "भीषण आग",
            "aag lag gayi", "aag lagi hai", "dhuan nikal raha", "aag"
        ]
    },
    "personal safety threat": {
        "en": [
            "personal safety threat", "being attacked", "someone following me", "stalker",
            "assault", "robbery", "threatened", "harassment", "danger help me", "someone is chasing me",
            "i am in danger", "in danger", "danger"
        ],
        "te": [
            "నన్ను ఎవరో వెంబడిస్తున్నారు", "దాడి చేస్తున్నారు", "రక్షించండి", "భయంగా ఉంది రక్షణ కావాలి",
            "వెంబడిస్తున్నారు", "దాడి",
            "nannu chase chestunnaru", "daadi chestunnaru", "rakshinchandi", "danger lo unnanu"
        ],
        "hi": [
            "कोई मेरा पीछा कर रहा है", "मुझ पर हमला हुआ है", "खतरा है बचाओ", "छेड़छाड़", "सुरक्षा का खतरा",
            "पीछा कर रहा", "हमला हुआ है",
            "koi peecha kar raha", "hamla hua hai", "khatra hai bachao", "suraksha"
        ]
    },
    "medical emergency": {
        "en": [
            "medical emergency", "heart attack", "chest pain", "severe bleeding", "stroke",
            "ambulance", "i need an ambulance", "call ambulance", "critical patient", "heavy bleeding",
            "i have fallen", "fell down", "i fell", "hurt my", "injured", "broken bone", "bleeding"
        ],
        "te": [
            "వైద్య అత్యవసరం", "గుండె నొప్పి", "అంబులెన్స్ కావాలి", "రక్తం కారుతోంది", "అంబులెన్స్", "గుండె నొప్పిగా ఉంది",
            "కింద పడిపోయాను", "పడిపోయాను", "దెబ్బ తగిలింది",
            "vaidya atyavasaram", "gunde noppi", "ambulance kaavali", "raktam kaarutondi", "padipoyanu"
        ],
        "hi": [
            "चिकित्सा आपातकाल", "सीने में दर्द", "हार्ट अटैक", "एम्बुलेंस चाहिए", "खून बह रहा है",
            "मैं गिर गया", "मैं गिर गई", "गिर गया हूँ", "चोट लग गई",
            "dil ka daura", "seene me dard", "ambulance chahiye", "khoon beh raha hai", "gir gaya", "chot lag gayi"
        ]
    },
    "general emergency": {
        "en": [
            "help me", "activate sos", "sos", "emergency", "save me", "send help",
            "please help", "urgent help", "need help immediately"
        ],
        "te": [
            "సహాయం చేయండి", "నాకు సహాయం కావాలి", "ఎస్ఓఎస్ ఆన్ చేయండి", "కాపాడండి", "ఎమర్జెన్సీ",
            "sahayam cheyyandi", "sahayam kaavali", "sos on cheyyi", "kaapadandi", "help cheyyi"
        ],
        "hi": [
            "मेरी मदद करो", "मदद चाहिए", "एसओएस चालू करो", "बचाओ", "इमर्जेंसी", "आपातकाल",
            "meri madad karo", "madad chahiye", "sos chalu karo", "bachao", "emergency hai"
        ]
    }
}

OUT_OF_SCOPE_TERMS = [
    "pizza", "burger", "coffee", "chai", "tea", "cinema", "movie ticket", "cricket score", "cricket",
    "weather", "music", "song", "joke", "biryani", "recharge", "flight ticket", "samosa",
    "బిర్యానీ", "పిజ్జా", "కాఫీ", "టీ", "సినిమా", "క్రికెట్",
    "चाय", "समोसा", "पिज़्ज़ा", "पिज्जा", "बिरयानी", "कॉफी", "गाना", "फिल्म", "क्रिकेट"
]

def normalize_text(text: str) -> str:
    """Normalize input text: lowercase, strip punctuation, and fix known phonetic mishearings."""
    if not text:
        return ""
    text = text.lower().strip()
    for pattern, repl in PHONETIC_REPLACEMENTS:
        text = re.sub(pattern, repl, text, flags=re.IGNORECASE)
    # Strip excessive punctuation but keep characters
    text = re.sub(r"[^\w\s\u0C00-\u0C7F\u0900-\u097F]", " ", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text

def check_negation(text: str) -> bool:
    """Check if the text contains negation or drill/test indicators."""
    for pattern in NEGATION_PATTERNS:
        if re.search(pattern, text, re.IGNORECASE):
            return True
    return False

def check_out_of_scope(text: str) -> Optional[str]:
    """Check if the text is asking for non-emergency services (e.g. food delivery, entertainment)."""
    for term in OUT_OF_SCOPE_TERMS:
        if term in text:
            return term
    return None

def detect_language(text: str, requested_lang: str = "en-IN") -> str:
    """Detect language based on Unicode blocks or default to requested."""
    # Check for Telugu script
    if re.search(r"[\u0C00-\u0C7F]", text):
        return "te-IN"
    # Check for Devanagari (Hindi) script
    if re.search(r"[\u0900-\u097F]", text):
        return "hi-IN"
    
    # Romanized detection heuristics
    te_cues = ["cheyyi", "cheyyandi", "kaavali", "ledu", "pramadam", "sahayam", "mantalu", "rakshinchandi", "swasa"]
    hi_cues = ["karo", "chahiye", "durghatna", "madad", "bachao", "aag", "behosh", "saans"]
    
    lower = text.lower()
    for cue in te_cues:
        if cue in lower:
            return "te-IN"
    for cue in hi_cues:
        if cue in lower:
            return "hi-IN"
            
    return requested_lang

def classify_emergency(text: str, requested_lang: str = "en-IN") -> Dict[str, Any]:
    """
    Classify an emergency utterance.
    Returns:
        category, priority, recognized_command, confidence,
        recommended_response, language, is_negated, out_of_scope
    """
    normalized = normalize_text(text)
    lang = detect_language(normalized, requested_lang)
    
    if not normalized:
        return {
            "category": "unclear",
            "priority": "LOW",
            "intent": "Uncertain intent",
            "recognized_command": "",
            "confidence": 0.0,
            "explanation": "No clear speech was detected in the transcript.",
            "recommended_action": "Ask the user to speak again or use the manual SOS button.",
            "recommended_response": "Could not detect clear speech. Please try speaking again or select manually.",
            "confirmation_required": True,
            "language": lang,
            "is_negated": False,
            "provider": "rule-based-multilingual",
            "out_of_scope": None
        }

    # Check out-of-scope first
    out_of_scope = check_out_of_scope(normalized)
    if out_of_scope:
        return {
            "category": "out_of_scope",
            "priority": "LOW",
            "intent": "Non-emergency",
            "recognized_command": normalized,
            "confidence": 0.9,
            "explanation": f"Detected non-emergency or out-of-scope topic ('{out_of_scope}').",
            "recommended_action": "Do not trigger SOS. Inform the user this is an emergency-only assistant.",
            "recommended_response": f"I cannot order or help with '{out_of_scope}'. VoiceShield SOS is dedicated exclusively to emergency response.",
            "confirmation_required": False,
            "language": lang,
            "is_negated": False,
            "provider": "rule-based-multilingual",
            "out_of_scope": out_of_scope
        }

    # Check negation
    is_negated = check_negation(normalized)
    if is_negated:
        return {
            "category": "none",
            "priority": "LOW",
            "intent": "Non-emergency",
            "recognized_command": normalized,
            "confidence": 0.1,
            "explanation": "Negation, drill, or false alarm phrase detected.",
            "recommended_action": "Withhold SOS activation and confirm the user is safe.",
            "recommended_response": "Negation or non-emergency drill detected. SOS activation withheld. In a real emergency, call 112.",
            "confirmation_required": False,
            "language": lang,
            "is_negated": True,
            "provider": "rule-based-multilingual",
            "out_of_scope": None
        }

    best_category = "general emergency"
    best_score = 0.0
    best_matched_term = ""

    # Priority order when evaluating matches: specific emergency types checked before general
    for cat in [
        "road accident",
        "breathing difficulty",
        "unconsciousness",
        "fire",
        "personal safety threat",
        "medical emergency",
        "general emergency",
    ]:
        lex = LEXICON.get(cat, {})
        # check all language keyword lists
        all_keywords = lex.get("en", []) + lex.get("te", []) + lex.get("hi", [])
        for kw in all_keywords:
            kw_norm = normalize_text(kw)
            if not kw_norm:
                continue
            
            # Exact phrase match gives highest confidence
            if kw_norm in normalized:
                # Specific categories get higher boost than general emergency
                cat_boost = 0.06 if cat != "general emergency" else 0.0
                score = 0.86 + min(0.08, len(kw_norm.split()) * 0.04) + cat_boost
                if score > best_score:
                    best_score = score
                    best_category = cat
                    best_matched_term = kw
            else:
                # Word-level overlap for fuzzy matching
                kw_words = set(kw_norm.split())
                input_words = set(normalized.split())
                overlap = kw_words.intersection(input_words)
                if overlap and len(overlap) >= len(kw_words):
                    score = 0.83
                    if score > best_score:
                        best_score = score
                        best_category = cat
                        best_matched_term = kw

    # If no category matched but text has emergency trigger words
    if best_score == 0.0:
        triggers = ["help", "sos", "bachao", "madad", "sahayam", "kaapadandi", "save"]
        for tr in triggers:
            if tr in normalized:
                best_score = 0.82
                best_category = "general emergency"
                best_matched_term = tr
                break

    if best_score == 0.0:
        # Generic unknown phrase
        confidence = 0.3
        category = "general emergency"
        intent = "Uncertain intent"
        explanation = "No clear emergency keyword matched; intent is uncertain."
        recommended_action = "Ask the user to confirm whether they need emergency SOS."
        confirmation_required = True
        response = "Unclear emergency description. Please select a category or confirm if you need immediate SOS dispatch."
    else:
        confidence = min(0.98, best_score)
        category = best_category
        # Map to the 9 standardized hackathon intents
        fall_terms = ["fall", "fell", "fallen", "పడిపోయాను", "కింద పడి", "गिर गया", "गिर गई", "slip", "injury", "hurt", "bleeding"]
        amb_terms = ["ambulance", "అంబులెన్స్", "एम्बुलेंस", "102", "108"]
        if any(t in normalized for t in amb_terms):
            intent = "Ambulance request"
            recommended_action = "Open confirmation for SOS and show verified Delhi ambulance numbers (112 / 102)."
        elif any(t in normalized for t in fall_terms):
            intent = "Fall or injury"
            recommended_action = "Confirm emergency assistance, prepare SOS, and alert trusted contacts."
        elif category == "road accident":
            intent = "Accident"
            recommended_action = "Confirm SOS, capture GPS location, and display 112 and nearest Delhi trauma hospitals."
        elif category == "fire":
            intent = "Fire"
            recommended_action = "Confirm SOS and provide immediate 112 / fire emergency calling options."
        elif category == "personal safety threat":
            intent = "Personal safety"
            recommended_action = "Confirm SOS, share live location with trusted contacts, and offer 112 call."
        elif category in ("medical emergency", "breathing difficulty", "unconsciousness"):
            intent = "Medical emergency"
            recommended_action = "Confirm SOS, show nearby emergency hospitals, and provide 112 / 102 calling."
        else:
            intent = "General assistance"
            recommended_action = "Confirm if emergency SOS is needed or open trusted contacts."

        explanation = f"Matched '{best_matched_term}' ({lang}) with confidence {round(confidence, 2)}."
        confirmation_required = True  # Always confirm before triggering SOS
        response = f"Suggested intent: {intent} ({category}). Please confirm before activating SOS. In an emergency, call 112."

    priority = PRIORITY_MAP.get(category, "MEDIUM")

    return {
        "category": category,
        "priority": priority,
        "intent": intent,
        "recognized_command": normalized,
        "confidence": round(confidence, 2),
        "explanation": explanation,
        "recommended_action": recommended_action,
        "recommended_response": response,
        "confirmation_required": confirmation_required,
        "language": lang,
        "is_negated": False,
        "provider": "rule-based-multilingual",
        "out_of_scope": None
    }
