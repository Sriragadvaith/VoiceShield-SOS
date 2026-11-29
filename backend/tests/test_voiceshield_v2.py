"""
VoiceShield SOS v2 - Comprehensive Backend API & Integration Test Suite
Tests all required endpoints: health, incidents lifecycle, duplicate protection,
multilingual classification, contacts CRUD & validation, Delhi hospitals & nearby distance,
ambulance & emergency services, communication message prep, response simulations, settings, and stats.
"""

import sys
import os
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")))

from fastapi.testclient import TestClient
from backend.main import app

client = TestClient(app)


def test_health_and_dashboard_stats():
    h = client.get("/api/health")
    assert h.status_code == 200
    assert h.json()["status"] == "healthy"

    stats = client.get("/api/dashboard/stats")
    assert stats.status_code == 200
    data = stats.json()
    assert data["backend_connected"] is True
    assert data["emergency_number"] == "112"
    assert data["verified_hospitals_count"] >= 4


def test_incident_lifecycle_create_patch_cancel_resolve():
    # Create incident with unique idempotency key
    res = client.post(
        "/api/incidents",
        json={
            "category": "medical emergency",
            "priority": "HIGH",
            "activation_source": "voice",
            "latitude": 28.5672,
            "longitude": 77.2100,
            "accuracy": 18.5,
            "address": "Ansari Nagar, New Delhi",
            "transcript": "I am having chest pain",
            "language": "en-IN",
        },
        headers={"Idempotency-Key": "v2-test-inc-001"},
    )
    assert res.status_code == 200
    inc = res.json()
    inc_id = inc["id"]
    assert inc["status"] == "active"
    assert inc["activation_source"] == "voice"
    assert inc["incident_code"].startswith("VS-")

    # Patch incident
    patch_res = client.patch(f"/api/incidents/{inc_id}", json={"address": "AIIMS Gate, New Delhi"})
    assert patch_res.status_code == 200
    assert patch_res.json()["address"] == "AIIMS Gate, New Delhi"

    # Cancel incident
    cancel_res = client.post(f"/api/incidents/{inc_id}/cancel", json={"reason": "False alarm"})
    assert cancel_res.status_code == 200
    assert cancel_res.json()["status"] == "cancelled"

    # Resolve incident
    resolve_res = client.post(f"/api/incidents/{inc_id}/resolve", json={"resolution": "User is safe"})
    assert resolve_res.status_code == 200
    assert resolve_res.json()["status"] == "resolved"
    assert resolve_res.json()["resolution"] == "User is safe"


def test_classification_multilingual_and_uncertain():
    # English fall
    r1 = client.post("/api/classify", json={"text": "I fell down and hurt my leg", "language": "en-IN"})
    assert r1.status_code == 200
    d1 = r1.json()
    assert d1["intent"] in ("Fall or injury", "Medical emergency", "General assistance")
    assert d1["confirmation_required"] is True

    # Telugu help
    r2 = client.post("/api/classify", json={"text": "నాకు సహాయం కావాలి", "language": "te-IN"})
    assert r2.status_code == 200
    assert r2.json()["confidence"] >= 0.8

    # Hindi ambulance
    r3 = client.post("/api/classify", json={"text": "मुझे एम्बुलेंस चाहिए", "language": "hi-IN"})
    assert r3.status_code == 200
    assert r3.json()["intent"] in ("Ambulance request", "Medical emergency", "General assistance")

    # Non-emergency negation
    r4 = client.post("/api/classify", json={"text": "No emergency just testing", "language": "en-IN"})
    assert r4.status_code == 200
    assert r4.json()["intent"] == "Non-emergency"
    assert r4.json()["confirmation_required"] is False


def test_delhi_hospitals_and_nearby_distance():
    res = client.get("/api/hospitals")
    assert res.status_code == 200
    hospitals = res.json()
    names = [h["name"] for h in hospitals]
    assert any("Manipal Hospital" in n for n in names)
    assert any("Apollo" in n for n in names)
    assert any("AIIMS" in n for n in names)
    assert any("Safdarjung" in n for n in names)
    assert not any("Time Hospital" in n for n in names)

    # Nearby query near AIIMS (28.5672, 77.2100)
    nearby = client.get("/api/hospitals/nearby?lat=28.5672&lng=77.2100")
    assert nearby.status_code == 200
    sorted_h = nearby.json()
    assert len(sorted_h) >= 4
    assert sorted_h[0]["distance_km"] <= sorted_h[1]["distance_km"]
    assert "AIIMS" in sorted_h[0]["name"] or "Safdarjung" in sorted_h[0]["name"]

    # Single hospital lookup
    hid = sorted_h[0]["id"]
    single = client.get(f"/api/hospitals/{hid}")
    assert single.status_code == 200
    assert single.json()["id"] == hid


def test_emergency_and_ambulance_services():
    es = client.get("/api/emergency-services")
    assert es.status_code == 200
    nums = {s["phone_number"] for s in es.json()}
    assert {"112", "102", "1099", "1066", "011-40407070"}.issubset(nums)

    amb = client.get("/api/ambulance-services")
    assert amb.status_code == 200
    assert len(amb.json()) >= 4


def test_contacts_update_and_validation():
    # Invalid phone rejected
    bad = client.post("/api/contacts", json={"name": "Bad", "phone": "abc"})
    assert bad.status_code == 422

    # Create
    c = client.post("/api/contacts", json={
        "name": "Meera Sharma",
        "relationship": "Caregiver",
        "phone": "+91 98100 11223",
        "notes": "Lives nearby",
        "is_primary": False,
    })
    assert c.status_code == 200
    cid = c.json()["id"]

    # Update
    upd = client.put(f"/api/contacts/{cid}", json={"notes": "Primary caregiver", "is_primary": True})
    assert upd.status_code == 200
    assert upd.json()["is_primary"] is True
    assert upd.json()["notes"] == "Primary caregiver"

    # Delete
    d = client.delete(f"/api/contacts/{cid}")
    assert d.status_code == 200


def test_communication_and_response_simulation():
    inc_res = client.post(
        "/api/incidents",
        json={"category": "fire", "priority": "HIGH", "latitude": 28.6315, "longitude": 77.2167, "is_demo": True},
        headers={"Idempotency-Key": "v2-test-comm-001"},
    )
    assert inc_res.status_code == 200
    inc_id = inc_res.json()["id"]

    prep = client.post(f"/api/incidents/{inc_id}/prepare-message", json={"user_name": "Asha Devi"})
    assert prep.status_code == 200
    pdata = prep.json()
    assert "Asha Devi" in pdata["message_text"]
    assert pdata["delivery_verified"] is False
    assert pdata["sms_uri"].startswith("sms:?body=")
    assert pdata["whatsapp_uri"].startswith("https://wa.me/?text=")

    # Response simulation state updates
    sim_amb = client.patch(
        f"/api/incidents/{inc_id}/response",
        json={"response_type": "ambulance", "status": "Simulated en route"},
    )
    assert sim_amb.status_code == 200
    assert sim_amb.json()["status"] == "Simulated en route"
    assert sim_amb.json()["is_demo_simulation"] is True

    sim_get = client.get(f"/api/incidents/{inc_id}/response")
    assert sim_get.status_code == 200
    statuses = {s["response_type"]: s["status"] for s in sim_get.json()["simulations"]}
    assert statuses["ambulance"] == "Simulated en route"


def test_settings_persistence_and_invalid_input():
    put_res = client.put("/api/settings", json={
        "preferred_language": "hi-IN",
        "text_size": "large",
        "high_contrast": True,
        "reduced_motion": True,
        "user_name": "Ramesh Ji",
    })
    assert put_res.status_code == 200
    assert put_res.json()["preferred_language"] == "hi-IN"
    assert put_res.json()["high_contrast"] is True

    get_res = client.get("/api/settings")
    assert get_res.status_code == 200
    assert get_res.json()["user_name"] == "Ramesh Ji"

    # Reset back to English standard
    client.put("/api/settings", json={
        "preferred_language": "en-IN",
        "text_size": "standard",
        "high_contrast": False,
        "reduced_motion": False,
        "user_name": "",
    })

    # Invalid language rejected
    bad_lang = client.put("/api/settings", json={"preferred_language": "fr-FR"})
    assert bad_lang.status_code == 422
