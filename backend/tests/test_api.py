"""
VoiceShield SOS - Comprehensive FastAPI Endpoint Test Suite
"""

import sys
import os
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../..")))

from fastapi.testclient import TestClient
from backend.main import app
from backend.database import SessionLocal, Base, engine

client = TestClient(app)

def test_health():
    res = client.get("/api/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "healthy"
    assert "SIMULATION" in data["safety_notice"]

def test_classify_api():
    res = client.post("/api/classify", json={"text": "Severe road accident car crash", "language": "en-IN"})
    assert res.status_code == 200
    data = res.json()
    assert data["category"] == "road accident"
    assert data["priority"] == "CRITICAL"
    assert data["confidence"] >= 0.8
    assert "In a real emergency, call 112" in data["disclaimer"]

def test_idempotent_incident_creation():
    idemp_key = "test-unique-key-12345"
    payload = {
        "category": "breathing difficulty",
        "priority": "CRITICAL",
        "latitude": 17.4483,
        "longitude": 78.3915,
        "transcript": "Patient cannot breathe"
    }
    
    # First submission
    res1 = client.post("/api/incidents", json=payload, headers={"Idempotency-Key": idemp_key})
    assert res1.status_code == 200
    data1 = res1.json()
    inc_id = data1["id"]
    
    # Second submission with same Idempotency-Key must return existing incident!
    res2 = client.post("/api/incidents", json=payload, headers={"Idempotency-Key": idemp_key})
    assert res2.status_code == 200
    data2 = res2.json()
    assert data2["id"] == inc_id, "Double-submission did not reuse idempotent incident!"

def test_ambulance_and_drone_dispatch_and_confirm():
    # Create incident
    inc_res = client.post("/api/incidents", json={"category": "medical emergency", "priority": "HIGH"})
    assert inc_res.status_code == 200
    inc = inc_res.json()
    inc_id = inc["id"]
    
    # Dispatch ambulance
    amb_res = client.post(f"/api/incidents/{inc_id}/ambulance", json={"unit_code": "AMB-108-HYD"})
    assert amb_res.status_code == 200
    amb_data = amb_res.json()
    assert len(amb_data["ambulance_missions"]) >= 1
    
    # Launch drone
    drone_res = client.post(f"/api/incidents/{inc_id}/drone", json={"payload": "AED"})
    assert drone_res.status_code == 200
    drone_data = drone_res.json()
    assert len(drone_data["drone_missions"]) >= 1
    drone_mission_id = drone_data["drone_missions"][-1]["id"]
    
    # Confirm drone delivery
    conf_res = client.post(f"/api/drone-missions/{drone_mission_id}/confirm")
    assert conf_res.status_code == 200
    conf_data = conf_res.json()
    assert conf_data["drone_missions"][-1]["status"] == "Delivered"

def test_contacts_crud():
    # Add contact
    res = client.post("/api/contacts", json={"name": "Test Contact", "phone": "+91 99999 88888"})
    assert res.status_code == 200
    c = res.json()
    cid = c["id"]
    
    # List contacts
    list_res = client.get("/api/contacts")
    assert list_res.status_code == 200
    ids = [x["id"] for x in list_res.json()]
    assert cid in ids
    
    # Delete contact
    del_res = client.delete(f"/api/contacts/{cid}")
    assert del_res.status_code == 200

def test_agent_interpret_and_execute():
    # Interpret
    res = client.post("/api/agent/interpret", json={"text": "Request an ambulance"})
    assert res.status_code == 200
    data = res.json()
    assert data["intent"] == "request_ambulance"
    assert data["needs_confirmation"] is True
    assert len(data["plan"]) == 1
    
    # Execute confirmed plan
    exec_res = client.post("/api/agent/execute", json={"plan": data["plan"]})
    assert exec_res.status_code == 200
    exec_data = exec_res.json()
    assert exec_data["execution"]["status"] == "success"

def test_demo_run_and_reset():
    # Run demo
    run_res = client.post("/api/demo/run?scenario=road_accident")
    assert run_res.status_code == 200
    demo_inc = run_res.json()
    assert demo_inc["category"] == "road accident"
    assert len(demo_inc["ambulance_missions"]) >= 1
    assert len(demo_inc["drone_missions"]) >= 1
    
    # Reset demo
    reset_res = client.post("/api/demo/reset")
    assert reset_res.status_code == 200
    assert reset_res.json()["status"] == "reset_complete"
