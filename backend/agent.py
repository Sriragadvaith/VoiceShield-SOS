"""
VoiceShield SOS - ShieldFlow Live Voice Agent Engine
Wispr Flow-style transcript cleanup, multi-language intent parsing, slot-filling,
multi-step action planning, risk-tiered confirmation, and execution engine.
Supports English, Telugu, Hindi, code-mixed commands, and negation/self-correction.
"""

import re
from typing import Dict, List, Any, Optional, Tuple
from datetime import datetime, timezone
from sqlalchemy.orm import Session
from backend.classifier import normalize_text, detect_language, check_out_of_scope
from backend.db_models import Incident, AmbulanceMission, DroneMission, Contact, Notification, AgentHistory, utc_now
from backend.services import add_timeline_event, notify_trusted_contacts, calculate_ambulance_state, calculate_drone_state

# ---------------------------------------------------------------------------
# Transcript Cleanup (Wispr Flow style)
# ---------------------------------------------------------------------------

FILLER_WORDS = [
    r"\bum+\b", r"\buh+\b", r"\blike\b", r"\byou\s+know\b", r"\bactually\b",
    r"\bbasically\b", r"\bi\s+mean\b", r"\bah+\b",
    # Telugu fillers
    r"అంటే", r"మరి", r"కదా", r"\bante\b",
    # Hindi fillers
    r"मतलब", r"यार", r"अरे", r"\bmatlab\b"
]

SELF_CORRECTION_PATTERNS = [
    (r".*?(?:no\s+wait|no\s+cancel|wait\s+no|actually\s+no|i\s+mean)\s*(.*)", r"\1"),
    (r".*?(?:వద్దు\s*ఆగు|కాదు\s*ఆగు|ఆగు\s*కాదు|వద్దు|కాదు\s*wait)\s*(.*)", r"\1"),
    (r".*?(?:नहीं\s*रुको|रुको\s*नहीं|नहीं\s*बल्कि|नहीं\s*wait)\s*(.*)", r"\1"),
    (r".*?(?:vaddu\s+aagu|kaadu\s+wait|nahi\s+ruko)\s*(.*)", r"\1")
]

MISHEARINGS = [
    (r"\bsauce\b", "sos"),
    (r"\bs\.o\.s\b", "sos"),
    (r"\ba\.e\.d\b", "aed"),
    (r"\bembulance\b", "ambulance"),
    (r"\bambulence\b", "ambulance"),
    (r"\bhelpme\b", "help me"),
]

def clean_transcript(text: str) -> str:
    """Clean filler words, resolve self-corrections, fix phonetic mishearings."""
    if not text:
        return ""
    cleaned = text.strip()
    
    # 1. Resolve self-corrections (e.g. "send a drone, no wait, an ambulance" -> "an ambulance")
    for pattern, repl in SELF_CORRECTION_PATTERNS:
        match = re.search(pattern, cleaned, re.IGNORECASE)
        if match and match.group(1).strip():
            cleaned = match.group(1).strip()
            break
            
    # 2. Fix mishearings
    for pattern, repl in MISHEARINGS:
        cleaned = re.sub(pattern, repl, cleaned, flags=re.IGNORECASE)
        
    # 3. Strip fillers
    for pattern in FILLER_WORDS:
        cleaned = re.sub(pattern, "", cleaned, flags=re.IGNORECASE)
        
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    return cleaned

# ---------------------------------------------------------------------------
# Slot Extraction
# ---------------------------------------------------------------------------

PAGE_MAP = {
    "drone": "/drone",
    "డ్రోన్": "/drone",
    "ड्रोन": "/drone",
    "ambulance": "/ambulance",
    "అంబులెన్స్": "/ambulance",
    "एम्बुलेंस": "/ambulance",
    "contacts": "/contacts",
    "contact": "/contacts",
    "కాంటాక్ట్స్": "/contacts",
    "కాంటాక్ట్": "/contacts",
    "कॉन्टैक्ट्स": "/contacts",
    "संपर्क": "/contacts",
    "tracking": "/tracking",
    "live map": "/tracking",
    "map": "/tracking",
    "మ్యాప్": "/tracking",
    "मैप": "/tracking",
    "admin": "/admin",
    "command center": "/admin",
    "సెంటర్": "/admin",
    "अడ్మిన్": "/admin",
    "एडमिन": "/admin",
    "कमांड सेंटर": "/admin",
    "history": "/history",
    "emergency history": "/history",
    "చరిత్ర": "/history",
    "इतिहास": "/history",
    "dashboard": "/",
    "home": "/",
}

def extract_slots(text: str) -> Dict[str, Any]:
    slots = {}
    lower = text.lower()
    
    # Payload detection
    if "aed" in lower or "defibrillator" in lower or "డిఫిబ్రిలేటర్" in lower or "एईडी" in lower or "ఏఈడీ" in lower:
        slots["payload"] = "AED"
    elif "bandage" in lower or "bandages" in lower or "బ్యాండేజ్" in lower or "पट्टी" in lower:
        slots["payload"] = "bandages and supplies"
    elif "first aid" in lower or "first-aid" in lower or "ప్రథమ చికిత్స" in lower or "प्राथमिक उपचार" in lower:
        slots["payload"] = "first-aid kit"
    elif "essential" in lower or "supplies" in lower or "మందులు" in lower or "दवाइयां" in lower:
        slots["payload"] = "emergency essentials"
        
    # Landing zone detection
    if "parking" in lower:
        slots["landing_zone"] = "Parking Lot A / Open Zone"
    elif "balcony" in lower or "rooftop" in lower or "roof" in lower:
        slots["landing_zone"] = "Rooftop / Balcony"
    elif "field" in lower or "ground" in lower or "open" in lower:
        slots["landing_zone"] = "Open Field / Ground"
        
    # Page navigation slot
    for key, route in PAGE_MAP.items():
        if key in lower:
            slots["page"] = key
            slots["route"] = route
            break
            
    # Phone number extraction
    phone_match = re.search(r"(\+?\d[\d\s-]{8,14}\d)", text)
    if phone_match:
        slots["phone"] = phone_match.group(1).replace(" ", "").replace("-", "")
        
    # Name extraction
    name_match = re.search(r"(?:contact|add|name)\s+([A-Za-z\u0C00-\u0C7F\u0900-\u097F\.\s]+?)(?:,|\s+phone|$)", text, re.IGNORECASE)
    if name_match:
        slots["name"] = name_match.group(1).strip()
        
    return slots

# ---------------------------------------------------------------------------
# ShieldFlow Interpreter
# ---------------------------------------------------------------------------

class ShieldFlowInterpreter:
    @staticmethod
    def interpret(text: str, req_lang: str = "en-IN", context: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        raw_text = text.strip()
        cleaned = clean_transcript(raw_text)
        lower = cleaned.lower()
        lang = detect_language(cleaned, req_lang)
        slots = extract_slots(cleaned)
        
        # Out-of-scope check
        out_term = check_out_of_scope(cleaned)
        if out_term:
            return {
                "raw_text": raw_text,
                "cleaned_text": cleaned,
                "intent": "out_of_scope",
                "risk_level": "low",
                "needs_confirmation": False,
                "missing_slots": [],
                "follow_up_question": None,
                "plan": [],
                "spoken_reply": f"I cannot fulfill requests for '{out_term}'. ShieldFlow manages emergency response, ambulances, drone supplies, and contacts.",
                "language": lang,
                "out_of_scope": True,
                "disclaimer": "SIMULATION / DEMO DATA ONLY"
            }

        # Cancel command (explicit cancel stops any active plan or countdown)
        if any(w in lower for w in ["cancel", "stop", "రద్దు", "ఆపు", "रद्द", "रुको"]):
            # Check if it was purely a mute command
            if "voice" in lower or "mute" in lower or "శబ్దం" in lower or "आवाज़" in lower:
                pass
            else:
                return {
                    "raw_text": raw_text,
                    "cleaned_text": cleaned,
                    "intent": "cancel",
                    "risk_level": "low",
                    "needs_confirmation": False,
                    "missing_slots": [],
                    "follow_up_question": None,
                    "plan": [
                        {"id": "step-cancel", "action": "cancel", "description": "Cancel active action/countdown", "params": {}}
                    ],
                    "spoken_reply": "Action cancelled.",
                    "language": lang,
                    "out_of_scope": False,
                    "disclaimer": "SIMULATION / DEMO DATA ONLY"
                }

        # Multi-step command detection: e.g. "ambulance and drone with AED and notify contacts"
        has_ambulance = any(w in lower for w in ["ambulance", "అంబులెన్స్", "एम्बुलेंस"])
        has_drone = any(w in lower for w in ["drone", "డ్రోన్", "ड्रोन"])
        has_notify = any(w in lower for w in ["notify", "alert contacts", "సందేశం పంపు", "अलर्ट सूचना", "alert", "सूचना"])

        if (has_ambulance and has_drone) or (has_drone and has_notify) or (has_ambulance and has_notify):
            steps = []
            step_idx = 1
            if has_ambulance:
                steps.append({
                    "id": f"step-{step_idx}",
                    "action": "request_ambulance",
                    "description": "Dispatch simulated Advanced Life Support ambulance",
                    "params": {"unit_code": "AMB-108-HYD"}
                })
                step_idx += 1
            if has_drone:
                payload = slots.get("payload", "AED")
                steps.append({
                    "id": f"step-{step_idx}",
                    "action": "request_drone",
                    "description": f"Launch simulated drone with {payload}",
                    "params": {"payload": payload, "landing_zone": slots.get("landing_zone", "Parking Lot A")}
                })
                step_idx += 1
            if has_notify:
                steps.append({
                    "id": f"step-{step_idx}",
                    "action": "notify_contacts",
                    "description": "Send simulated emergency alerts to trusted contacts",
                    "params": {}
                })
                
            return {
                "raw_text": raw_text,
                "cleaned_text": cleaned,
                "intent": "multi_dispatch",
                "risk_level": "medium",
                "needs_confirmation": True,
                "missing_slots": [],
                "follow_up_question": None,
                "plan": steps,
                "spoken_reply": f"Preparing combined response: {' and '.join([s['description'] for s in steps])}. Please confirm simulated dispatch.",
                "language": lang,
                "out_of_scope": False,
                "disclaimer": "SIMULATION / DEMO DATA ONLY"
            }

        # 1. Navigation Commands (checked when asking to open/show a page or map)
        is_nav_keyword = any(w in lower for w in [
            "open", "go to", "navigate", "show", "page", "తీసుకెళ్ళు", "చూపించు", "పేజీ", "వెళ్ళు", "दिखाओ", "खोलो", "पेज", "जाओ"
        ])
        if is_nav_keyword and (slots.get("page") or "map" in lower or "center" in lower or "సెంటర్" in lower):
            target_route = slots.get("route", "/tracking" if ("map" in lower or "మ్యాప్" in lower or "मैप" in lower) else "/dashboard")
            page_name = slots.get("page", "dashboard")
            return {
                "raw_text": raw_text,
                "cleaned_text": cleaned,
                "intent": "navigate",
                "risk_level": "low",
                "needs_confirmation": False,
                "missing_slots": [],
                "follow_up_question": None,
                "plan": [
                    {"id": "step-nav", "action": "navigate", "description": f"Navigate to {page_name}", "params": {"route": target_route}}
                ],
                "spoken_reply": f"Opening {page_name}.",
                "language": lang,
                "out_of_scope": False,
                "disclaimer": "SIMULATION / DEMO DATA ONLY"
            }

        # 2. SOS Activation (High Risk)
        if any(w in lower for w in ["activate sos", "start sos", "trigger sos", "sos ఆన్", "ఎస్ఓఎస్ ఆన్", "एसओएस चालू", "sos चालू"]):
            return {
                "raw_text": raw_text,
                "cleaned_text": cleaned,
                "intent": "activate_sos",
                "risk_level": "high",
                "needs_confirmation": True,
                "missing_slots": [],
                "follow_up_question": None,
                "plan": [
                    {"id": "step-sos", "action": "activate_sos", "description": "Trigger simulated SOS emergency protocol", "params": {"countdown": 5}}
                ],
                "spoken_reply": "Activating SOS emergency protocol. 5 second countdown started. Say cancel to abort. In a real emergency, call 112.",
                "language": lang,
                "out_of_scope": False,
                "disclaimer": "SIMULATION / DEMO DATA ONLY"
            }

        # 3. Call 112 (High Risk)
        if any(w in lower for w in ["call 112", "dial 112", "112 కి కాల్", "112 पर कॉल"]):
            return {
                "raw_text": raw_text,
                "cleaned_text": cleaned,
                "intent": "call_112",
                "risk_level": "high",
                "needs_confirmation": True,
                "missing_slots": [],
                "follow_up_question": None,
                "plan": [
                    {"id": "step-112", "action": "call_112", "description": "Open emergency phone dialer for 112", "params": {"tel": "tel:112"}}
                ],
                "spoken_reply": "Preparing emergency call to 112. Tap or confirm to dial.",
                "language": lang,
                "out_of_scope": False,
                "disclaimer": "In a real emergency, call 112 immediately."
            }

        # 4. Ambulance Commands (Medium Risk)
        if has_ambulance:
            if any(w in lower for w in ["where", "how long", "status", "eta", "ఎక్కడ", "ఎంత సమయం", "कहाँ", "कितना समय"]):
                return {
                    "raw_text": raw_text,
                    "cleaned_text": cleaned,
                    "intent": "ambulance_status",
                    "risk_level": "low",
                    "needs_confirmation": False,
                    "missing_slots": [],
                    "follow_up_question": None,
                    "plan": [
                        {"id": "step-amb-status", "action": "check_ambulance", "description": "Check simulated ambulance ETA & live coordinates", "params": {}}
                    ],
                    "spoken_reply": "Checking ambulance status. Unit AMB-108-HYD is en route with estimated arrival in 4 minutes (Simulated).",
                    "language": lang,
                    "out_of_scope": False,
                    "disclaimer": "SIMULATION / DEMO DATA ONLY"
                }
            else:
                return {
                    "raw_text": raw_text,
                    "cleaned_text": cleaned,
                    "intent": "request_ambulance",
                    "risk_level": "medium",
                    "needs_confirmation": True,
                    "missing_slots": [],
                    "follow_up_question": None,
                    "plan": [
                        {"id": "step-amb-req", "action": "request_ambulance", "description": "Dispatch simulated ALS ambulance unit", "params": {"unit_code": "AMB-108-HYD"}}
                    ],
                    "spoken_reply": "Requesting simulated ambulance from Apollo Emergency Centre. Please confirm.",
                    "language": lang,
                    "out_of_scope": False,
                    "disclaimer": "SIMULATION / DEMO DATA ONLY"
                }

        # 5. Drone Commands (Medium Risk)
        if has_drone:
            if any(w in lower for w in ["confirm", "retrieval", "డెలివరీ కన్ఫర్మ్", "पुष्टि", "डिलीवरी"]):
                return {
                    "raw_text": raw_text,
                    "cleaned_text": cleaned,
                    "intent": "confirm_drone_delivery",
                    "risk_level": "medium",
                    "needs_confirmation": False,
                    "missing_slots": [],
                    "follow_up_question": None,
                    "plan": [
                        {"id": "step-drone-confirm", "action": "confirm_drone_delivery", "description": "Confirm medical drone supply retrieval", "params": {}}
                    ],
                    "spoken_reply": "Simulated drone payload confirmed delivered and retrieved.",
                    "language": lang,
                    "out_of_scope": False,
                    "disclaimer": "SIMULATION / DEMO DATA ONLY"
                }
            payload = slots.get("payload")
            if not payload:
                # Slot filling follow-up question
                return {
                    "raw_text": raw_text,
                    "cleaned_text": cleaned,
                    "intent": "drone_request",
                    "risk_level": "medium",
                    "needs_confirmation": True,
                    "missing_slots": ["payload"],
                    "follow_up_question": "Which medical supplies should the drone carry: first-aid kit, bandages, emergency essentials, or AED?",
                    "plan": [],
                    "spoken_reply": "Which medical supplies should the drone carry: first-aid kit, bandages, emergency essentials, or AED?",
                    "language": lang,
                    "out_of_scope": False,
                    "disclaimer": "SIMULATION / DEMO DATA ONLY"
                }
            return {
                "raw_text": raw_text,
                "cleaned_text": cleaned,
                "intent": "request_drone",
                "risk_level": "medium",
                "needs_confirmation": True,
                "missing_slots": [],
                "follow_up_question": None,
                "plan": [
                    {"id": "step-drone-req", "action": "request_drone", "description": f"Dispatch medical drone with {payload}", "params": {"payload": payload, "landing_zone": slots.get("landing_zone", "Parking Lot A")}}
                ],
                "spoken_reply": f"Preparing drone delivery with {payload}. Confirm dispatch?",
                "language": lang,
                "out_of_scope": False,
                "disclaimer": "SIMULATION / DEMO DATA ONLY"
            }

        # 6. Contacts Commands
        if any(w in lower for w in ["contact", "contacts", "సంప్రదించు", "కాంటాక్ట్", "సభ్యులకు", "संपर्क", "परिजनों"]):
            if any(w in lower for w in ["notify", "alert", "సందేశం", "अलर्ट", "सूचना"]):
                return {
                    "raw_text": raw_text,
                    "cleaned_text": cleaned,
                    "intent": "notify_contacts",
                    "risk_level": "medium",
                    "needs_confirmation": True,
                    "missing_slots": [],
                    "follow_up_question": None,
                    "plan": [
                        {"id": "step-notify", "action": "notify_contacts", "description": "Broadcast simulated incident alerts to trusted contacts", "params": {}}
                    ],
                    "spoken_reply": "Alerting all trusted contacts with simulated location coordinates. Confirm?",
                    "language": lang,
                    "out_of_scope": False,
                    "disclaimer": "SIMULATION / DEMO DATA ONLY"
                }
            if any(w in lower for w in ["add", "కలుపు", "जोड़ो", "dr.", "phone"]):
                name = slots.get("name", "New Contact")
                phone = slots.get("phone", "+91 98000 11111")
                return {
                    "raw_text": raw_text,
                    "cleaned_text": cleaned,
                    "intent": "add_contact",
                    "risk_level": "low",
                    "needs_confirmation": False,
                    "missing_slots": [],
                    "follow_up_question": None,
                    "plan": [
                        {"id": "step-add-c", "action": "add_contact", "description": f"Add {name} ({phone}) to trusted contacts", "params": {"name": name, "phone": phone}}
                    ],
                    "spoken_reply": f"Added {name} to trusted contacts list.",
                    "language": lang,
                    "out_of_scope": False,
                    "disclaimer": "SIMULATION / DEMO DATA ONLY"
                }

        # 7. Demo Mode Commands (check reset before run!)
        if any(w in lower for w in ["reset demo", "రీసెట్", "रीसेट"]):
            return {
                "raw_text": raw_text,
                "cleaned_text": cleaned,
                "intent": "demo_reset",
                "risk_level": "medium",
                "needs_confirmation": True,
                "missing_slots": [],
                "follow_up_question": None,
                "plan": [
                    {"id": "step-reset", "action": "demo_reset", "description": "Reset all active simulated missions and data", "params": {}}
                ],
                "spoken_reply": "Resetting all simulated demo data to fresh standby state.",
                "language": lang,
                "out_of_scope": False,
                "disclaimer": "SIMULATION / DEMO DATA ONLY"
            }
        if any(w in lower for w in ["run demo", "start demo", "demo mode", "డెమో", "डेमो"]):
            return {
                "raw_text": raw_text,
                "cleaned_text": cleaned,
                "intent": "demo_run",
                "risk_level": "medium",
                "needs_confirmation": True,
                "missing_slots": [],
                "follow_up_question": None,
                "plan": [
                    {"id": "step-demo", "action": "demo_run", "description": "Run simulated end-to-end emergency showcase scenario", "params": {"scenario": "road_accident"}}
                ],
                "spoken_reply": "Running full 90-second simulated emergency scenario. Please confirm.",
                "language": lang,
                "out_of_scope": False,
                "disclaimer": "SIMULATION / DEMO DATA ONLY"
            }

        # 8. Settings Commands
        if "telugu" in lower or "తెలుగు" in lower:
            return {
                "raw_text": raw_text,
                "cleaned_text": cleaned,
                "intent": "change_settings",
                "risk_level": "low",
                "needs_confirmation": False,
                "missing_slots": [],
                "follow_up_question": None,
                "plan": [{"id": "step-lang", "action": "set_language", "description": "Switch language to Telugu (te-IN)", "params": {"language": "te-IN"}}],
                "spoken_reply": "భాషను తెలుగుకు మార్చాను. (Switched language to Telugu).",
                "language": "te-IN",
                "out_of_scope": False,
                "disclaimer": "SIMULATION / DEMO DATA ONLY"
            }
        if "hindi" in lower or "हिंदी" in lower:
            return {
                "raw_text": raw_text,
                "cleaned_text": cleaned,
                "intent": "change_settings",
                "risk_level": "low",
                "needs_confirmation": False,
                "missing_slots": [],
                "follow_up_question": None,
                "plan": [{"id": "step-lang", "action": "set_language", "description": "Switch language to Hindi (hi-IN)", "params": {"language": "hi-IN"}}],
                "spoken_reply": "भाषा बदलकर हिंदी कर दी गई है। (Switched language to Hindi).",
                "language": "hi-IN",
                "out_of_scope": False,
                "disclaimer": "SIMULATION / DEMO DATA ONLY"
            }
        if "mute" in lower or "శబ్దం ఆపు" in lower or "म्यूट" in lower or "आवाज़ म्यूट" in lower:
            return {
                "raw_text": raw_text,
                "cleaned_text": cleaned,
                "intent": "change_settings",
                "risk_level": "low",
                "needs_confirmation": False,
                "missing_slots": [],
                "follow_up_question": None,
                "plan": [{"id": "step-mute", "action": "mute_voice", "description": "Mute agent voice speech synthesis", "params": {"muted": True}}],
                "spoken_reply": "Voice synthesis muted.",
                "language": lang,
                "out_of_scope": False,
                "disclaimer": "SIMULATION / DEMO DATA ONLY"
            }

        # 9. Help & Info Commands
        if any(w in lower for w in ["help", "what can you do", "సహాయం ఏమి చేయగలరు", "क्या कर सकते हो", "सहायता"]):
            return {
                "raw_text": raw_text,
                "cleaned_text": cleaned,
                "intent": "help",
                "risk_level": "low",
                "needs_confirmation": False,
                "missing_slots": [],
                "follow_up_question": None,
                "plan": [{"id": "step-help", "action": "show_help", "description": "Display ShieldFlow capabilities and sample voice prompts", "params": {}}],
                "spoken_reply": "You can say: Activate SOS, Request ambulance, Send drone with AED, Notify contacts, Open tracking map, or Run demo.",
                "language": lang,
                "out_of_scope": False,
                "disclaimer": "SIMULATION / DEMO DATA ONLY"
            }

        # Default fallback
        return {
            "raw_text": raw_text,
            "cleaned_text": cleaned,
            "intent": "general_inquiry",
            "risk_level": "low",
            "needs_confirmation": False,
            "missing_slots": [],
            "follow_up_question": None,
            "plan": [],
            "spoken_reply": f"Heard: '{cleaned}'. You can say 'Activate SOS', 'Request ambulance', 'Send drone with AED', or 'What can you do?'. In an emergency call 112.",
            "language": lang,
            "out_of_scope": False,
            "disclaimer": "SIMULATION / DEMO DATA ONLY"
        }

# ---------------------------------------------------------------------------
# ShieldFlow Plan Executor
# ---------------------------------------------------------------------------

class ShieldFlowExecutor:
    @staticmethod
    def execute_plan(db: Session, plan: List[Dict[str, Any]], context: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        results = []
        active_incident = db.query(Incident).filter(Incident.status == "active").order_by(Incident.created_at.desc()).first()
        
        for step in plan:
            action = step.get("action")
            params = step.get("params", {})
            step_id = step.get("id", "step")
            
            if action == "navigate":
                results.append({"step_id": step_id, "action": action, "status": "done", "target": params.get("route", "/")})
                
            elif action == "activate_sos":
                if not active_incident:
                    active_incident = Incident(
                        category="general emergency",
                        priority="HIGH",
                        status="active",
                        transcript="ShieldFlow voice activation",
                        is_simulated=True
                    )
                    db.add(active_incident)
                    db.commit()
                add_timeline_event(db, active_incident.id, "sos_triggered", "SOS Emergency Protocol Triggered", "Activated via ShieldFlow voice command (Simulated).")
                notify_trusted_contacts(db, active_incident)
                results.append({"step_id": step_id, "action": action, "status": "done", "incident_id": active_incident.id})
                
            elif action == "request_ambulance":
                if not active_incident:
                    active_incident = Incident(category="medical emergency", priority="CRITICAL", status="active", is_simulated=True)
                    db.add(active_incident)
                    db.commit()
                unit = params.get("unit_code", "AMB-108-HYD")
                mission = AmbulanceMission(
                    incident_id=active_incident.id,
                    unit_code=unit,
                    raw_status="Requested",
                    start_time=utc_now(),
                    duration_seconds=40,
                    is_simulated=True
                )
                db.add(mission)
                db.commit()
                add_timeline_event(db, active_incident.id, "ambulance_assigned", f"Ambulance {unit} Dispatched (Simulated)", "Advanced Life Support unit en route from Apollo Emergency Centre.")
                results.append({"step_id": step_id, "action": action, "status": "done", "mission_id": mission.id, "unit_code": unit})
                
            elif action == "request_drone":
                if not active_incident:
                    active_incident = Incident(category="medical emergency", priority="CRITICAL", status="active", is_simulated=True)
                    db.add(active_incident)
                    db.commit()
                payload = params.get("payload", "AED")
                drone = DroneMission(
                    incident_id=active_incident.id,
                    drone_id="AERO-RESCUE-01",
                    payload=payload,
                    landing_zone=params.get("landing_zone", "Parking Lot A / Open Zone"),
                    raw_status="Requested",
                    start_time=utc_now(),
                    duration_seconds=30,
                    is_simulated=True
                )
                db.add(drone)
                db.commit()
                add_timeline_event(db, active_incident.id, "drone_launched", f"Drone AERO-RESCUE-01 Deployed with {payload} (Simulated)", f"Autonomous flight path mapped to {drone.landing_zone}.")
                results.append({"step_id": step_id, "action": action, "status": "done", "mission_id": drone.id, "payload": payload})
                
            elif action == "confirm_drone_delivery":
                if active_incident and active_incident.drone_missions:
                    active_drone = active_incident.drone_missions[-1]
                    active_drone.raw_status = "Delivered"
                    db.commit()
                    add_timeline_event(db, active_incident.id, "drone_landed", "Drone Delivery Confirmed", "Medical supplies retrieved by on-scene responders (Simulated).")
                    results.append({"step_id": step_id, "action": action, "status": "done", "drone_id": active_drone.drone_id})
                else:
                    results.append({"step_id": step_id, "action": action, "status": "failed", "reason": "No active drone mission to confirm"})
                    
            elif action == "notify_contacts":
                if not active_incident:
                    active_incident = Incident(category="general emergency", priority="HIGH", status="active", is_simulated=True)
                    db.add(active_incident)
                    db.commit()
                notifs = notify_trusted_contacts(db, active_incident)
                results.append({"step_id": step_id, "action": action, "status": "done", "count": len(notifs)})
                
            elif action == "add_contact":
                c = Contact(
                    name=params.get("name", "New Contact"),
                    relationship="Family",
                    phone=params.get("phone", "+91 98000 11111"),
                    is_trusted=True
                )
                db.add(c)
                db.commit()
                results.append({"step_id": step_id, "action": action, "status": "done", "contact_id": c.id})
                
            elif action == "call_112":
                results.append({"step_id": step_id, "action": action, "status": "done", "url": "tel:112"})
                
            elif action in ["demo_run", "demo_reset", "set_language", "mute_voice", "show_help", "cancel"]:
                results.append({"step_id": step_id, "action": action, "status": "done"})
                
            else:
                results.append({"step_id": step_id, "action": action, "status": "done"})
                
        return {"status": "success", "executed_steps": results}
