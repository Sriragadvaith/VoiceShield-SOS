"""
VoiceShield SOS - FastAPI Emergency Response & Voice Assistance Server
All endpoints backed by SQLite persistence, validated Pydantic schemas,
verified Delhi hospital/ambulance directories, and honest simulation boundaries.
"""

import os
import json
import uuid
import logging
from pathlib import Path
from datetime import timedelta
from typing import Optional, List, Dict, Any

from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI, HTTPException, Header, Depends, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session

from backend.database import engine, Base, get_db, ensure_schema_migrations
from backend.db_models import (
    Incident, TimelineEvent, AmbulanceMission, DroneMission, Contact, Notification,
    AgentHistory, Hospital, EmergencyService, ResponseSimulation, UserSettings, utc_now
)
from backend.schemas import (
    ClassifyRequest, ClassifyResponse, IncidentCreate, IncidentUpdate, IncidentActionRequest,
    TimelineEventOut, AmbulanceMissionOut, DroneMissionOut, NotificationOut, ResponseSimulationOut,
    AmbulanceRequest, DroneRequest, ResponseSimulationUpdate,
    ContactCreate, ContactUpdate, ContactOut, NotifyRequest,
    HospitalOut, EmergencyServiceOut, PrepareMessageRequest, PreparedMessageOut,
    UserSettingsOut, UserSettingsUpdate,
    AgentInterpretRequest, AgentInterpretResponse, AgentExecuteRequest, AgentHistoryOut, PlanStep
)
from backend.classifier import classify_emergency
from backend.agent import ShieldFlowInterpreter, ShieldFlowExecutor
from backend.delhi_data import DELHI_LOCALITIES, haversine_km
from backend.services import (
    calculate_ambulance_state, calculate_drone_state, add_timeline_event,
    notify_trusted_contacts, seed_database, reset_all_data, clear_demo_data, DEMO_RESOURCES
)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("voiceshield")

# Initialize database schema & safe migrations (preserves existing records)
Base.metadata.create_all(bind=engine)
ensure_schema_migrations()

app = FastAPI(
    title="VoiceShield SOS API",
    description="Voice-first emergency assistance prototype with Delhi hospital/ambulance directories and honest simulation boundaries.",
    version="2.0.0"
)

with Session(bind=engine) as db:
    seed_database(db)

# ---------------------------------------------------------------------------
# CORS Configuration
# ---------------------------------------------------------------------------
allowed_origins = os.getenv("ALLOWED_ORIGINS", "*").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins if allowed_origins != ["*"] else ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Helper Serializers
# ---------------------------------------------------------------------------
def _parse_json_safe(raw: Optional[str]) -> Dict[str, Any]:
    if not raw:
        return {}
    try:
        return json.loads(raw)
    except Exception:
        return {}


def serialize_contact(c: Contact) -> Dict[str, Any]:
    return ContactOut(
        id=c.id,
        name=c.name,
        relationship=c.relationship or "Family",
        phone=c.phone,
        notes=c.notes or "",
        is_primary=bool(c.is_primary),
        is_trusted=bool(c.is_trusted),
        created_at=c.created_at.isoformat() if c.created_at else "",
    ).model_dump()


def serialize_hospital(h: Hospital, distance_km: Optional[float] = None) -> Dict[str, Any]:
    specs = [s.strip() for s in (h.specialties or "").split(",") if s.strip()]
    return HospitalOut(
        id=h.id,
        name=h.name,
        address=h.address,
        locality=h.locality,
        city=h.city,
        latitude=h.latitude,
        longitude=h.longitude,
        category=h.category,
        specialties=specs,
        verified_phone=h.verified_phone,
        emergency_info=h.emergency_info or "",
        has_emergency_dept=bool(h.has_emergency_dept),
        official_website=h.official_website or "",
        source=h.source or "",
        last_verified_date=h.last_verified_date or "",
        is_verified=bool(h.is_verified),
        distance_km=distance_km,
    ).model_dump()


def serialize_service(s: EmergencyService) -> Dict[str, Any]:
    return EmergencyServiceOut(
        id=s.id,
        name=s.name,
        service_type=s.service_type,
        phone_number=s.phone_number,
        location_served=s.location_served or "",
        description=s.description or "",
        official_source=s.official_source or "",
        last_verified_date=s.last_verified_date or "",
        is_verified=bool(s.is_verified),
    ).model_dump()


def serialize_incident(inc: Incident) -> Dict[str, Any]:
    events = [
        TimelineEventOut(
            id=e.id,
            incident_id=e.incident_id,
            timestamp=e.timestamp.isoformat() if e.timestamp else "",
            event_type=e.event_type,
            title=e.title,
            description=e.description or "",
            is_simulated=bool(e.is_simulated),
        )
        for e in sorted(inc.timeline_events, key=lambda x: x.timestamp)
    ]

    amb_missions = []
    for a in inc.ambulance_missions:
        state = calculate_ambulance_state(a)
        amb_missions.append(
            AmbulanceMissionOut(
                id=a.id,
                incident_id=a.incident_id,
                unit_code=a.unit_code,
                vehicle_type=a.vehicle_type,
                hospital_name=a.hospital_name,
                status=state["status"],
                start_time=a.start_time.isoformat() if a.start_time else "",
                duration_seconds=a.duration_seconds,
                elapsed_seconds=state["elapsed_seconds"],
                progress_percentage=state["progress_percentage"],
                eta_seconds=state["eta_seconds"],
                start_lat=a.start_lat,
                start_lng=a.start_lng,
                target_lat=a.target_lat,
                target_lng=a.target_lng,
                current_lat=state["current_lat"],
                current_lng=state["current_lng"],
                is_simulated=True,
            )
        )

    drone_missions = []
    for d in inc.drone_missions:
        state = calculate_drone_state(d)
        drone_missions.append(
            DroneMissionOut(
                id=d.id,
                incident_id=d.incident_id,
                drone_id=d.drone_id,
                payload=d.payload,
                landing_zone=d.landing_zone,
                status=state["status"],
                start_time=d.start_time.isoformat() if d.start_time else "",
                duration_seconds=d.duration_seconds,
                elapsed_seconds=state["elapsed_seconds"],
                progress_percentage=state["progress_percentage"],
                eta_seconds=state["eta_seconds"],
                start_lat=d.start_lat,
                start_lng=d.start_lng,
                target_lat=d.target_lat,
                target_lng=d.target_lng,
                current_lat=state["current_lat"],
                current_lng=state["current_lng"],
                is_simulated=True,
            )
        )

    notifs = [
        NotificationOut(
            id=n.id,
            incident_id=n.incident_id,
            contact_id=n.contact_id,
            contact_name=n.contact_name,
            phone=n.phone,
            message=n.message,
            status=n.status,
            sent_at=n.sent_at.isoformat() if n.sent_at else "",
            is_simulated=bool(n.is_simulated),
        )
        for n in inc.notifications
    ]

    sims = [
        ResponseSimulationOut(
            id=r.id,
            incident_id=r.incident_id,
            response_type=r.response_type,
            status=r.status,
            simulation_details=_parse_json_safe(r.simulation_details),
            updated_at=r.updated_at.isoformat() if r.updated_at else "",
            is_demo_simulation=True,
        )
        for r in inc.response_simulations
    ]

    return {
        "id": inc.id,
        "incident_code": inc.incident_code or f"VS-{inc.id[:6].upper()}",
        "created_at": inc.created_at.isoformat() if inc.created_at else "",
        "updated_at": inc.updated_at.isoformat() if inc.updated_at else "",
        "category": inc.category,
        "priority": inc.priority,
        "status": inc.status,
        "activation_source": inc.activation_source or "manual",
        "latitude": inc.latitude,
        "longitude": inc.longitude,
        "accuracy": inc.accuracy,
        "address": inc.address or "",
        "transcript": inc.transcript or "",
        "language": inc.language or "en-IN",
        "resolution": inc.resolution or "",
        "is_simulated": bool(inc.is_simulated),
        "is_demo": bool(inc.is_demo),
        "timeline_events": [e.model_dump() for e in events],
        "ambulance_missions": [a.model_dump() for a in amb_missions],
        "drone_missions": [d.model_dump() for d in drone_missions],
        "notifications": [n.model_dump() for n in notifs],
        "response_simulations": [r.model_dump() for r in sims],
    }


def _build_emergency_message(inc: Incident, user_name: str = "", custom_msg: Optional[str] = None) -> Dict[str, Any]:
    code = inc.incident_code or f"VS-{inc.id[:6].upper()}"
    has_coords = inc.latitude is not None and inc.longitude is not None
    loc_link = f"https://maps.google.com/?q={inc.latitude:.6f},{inc.longitude:.6f}" if has_coords else ""
    loc_text = loc_link if loc_link else (inc.address or "Location not shared")
    ts = inc.created_at.strftime("%Y-%m-%d %H:%M UTC") if inc.created_at else utc_now().strftime("%Y-%m-%d %H:%M UTC")
    prefix = f"{user_name.strip()} - " if user_name and user_name.strip() else ""

    if custom_msg and custom_msg.strip():
        msg = custom_msg.strip()
    else:
        msg = (
            f"EMERGENCY: {prefix}I need assistance ({inc.category}). "
            f"My location is {loc_text}. "
            f"My incident ID is {code} (Time: {ts}). "
            f"Please contact me immediately."
        )

    from urllib.parse import quote
    encoded = quote(msg)
    return {
        "incident_id": inc.id,
        "incident_code": code,
        "message_text": msg,
        "location_link": loc_link or None,
        "sms_uri": f"sms:?body={encoded}",
        "whatsapp_uri": f"https://wa.me/?text={encoded}",
    }


# ---------------------------------------------------------------------------
# Health & Dashboard Stats
# ---------------------------------------------------------------------------
@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "service": "VoiceShield SOS",
        "timestamp": utc_now().isoformat(),
        "safety_notice": "SIMULATION / PROTOTYPE DATA. In a real emergency in India, call 112."
    }


@app.get("/api/dashboard/stats")
def dashboard_stats(db: Session = Depends(get_db)):
    total_incidents = db.query(Incident).count()
    active_incident = db.query(Incident).filter(Incident.status == "active").order_by(Incident.created_at.desc()).first()
    latest_incident = db.query(Incident).order_by(Incident.created_at.desc()).first()
    contacts_count = db.query(Contact).filter(Contact.is_trusted == True).count()
    hospitals_count = db.query(Hospital).filter(Hospital.is_verified == True).count()

    return {
        "backend_connected": True,
        "total_incidents": total_incidents,
        "active_incident": serialize_incident(active_incident) if active_incident else None,
        "latest_incident": serialize_incident(latest_incident) if latest_incident else None,
        "trusted_contacts_count": contacts_count,
        "verified_hospitals_count": hospitals_count,
        "emergency_number": "112",
    }


# ---------------------------------------------------------------------------
# Classification
# ---------------------------------------------------------------------------
@app.post("/api/classify", response_model=ClassifyResponse)
def classify_endpoint(req: ClassifyRequest):
    """Multilingual emergency intent & category classification with rule-based fallback."""
    res = classify_emergency(req.text, requested_lang=req.language or "en-IN")
    return ClassifyResponse(**res)


# ---------------------------------------------------------------------------
# Incidents CRUD & Lifecycle
# ---------------------------------------------------------------------------
@app.get("/api/incidents")
def list_incidents(
    status: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    query = db.query(Incident)
    if status and status.lower() != "all":
        query = query.filter(Incident.status == status.lower())
    if category and category.lower() != "all":
        query = query.filter(Incident.category.ilike(f"%{category}%"))
    if search and search.strip():
        q = f"%{search.strip()}%"
        query = query.filter(
            (Incident.incident_code.ilike(q))
            | (Incident.category.ilike(q))
            | (Incident.address.ilike(q))
            | (Incident.transcript.ilike(q))
        )
    incidents = query.order_by(Incident.created_at.desc()).all()
    return [serialize_incident(inc) for inc in incidents]


@app.post("/api/incidents")
def create_incident(
    req: IncidentCreate,
    idempotency_key: Optional[str] = Header(None, alias="Idempotency-Key"),
    db: Session = Depends(get_db)
):
    """Create an emergency incident with idempotency & duplicate SOS protection."""
    if idempotency_key:
        existing = db.query(Incident).filter(Incident.idempotency_key == idempotency_key).first()
        if existing:
            return serialize_incident(existing)

    # Duplicate SOS protection: prevent accidental double-tap within 15 seconds for non-demo
    if not req.is_demo:
        recent_cutoff = utc_now() - timedelta(seconds=15)
        recent_active = (
            db.query(Incident)
            .filter(
                Incident.status == "active",
                Incident.category == (req.category or "general emergency"),
                Incident.created_at >= recent_cutoff,
                Incident.is_demo == False,
            )
            .order_by(Incident.created_at.desc())
            .first()
        )
        if recent_active:
            return serialize_incident(recent_active)

    inc_id = str(uuid.uuid4())
    code = f"VS-{inc_id[:6].upper()}"

    inc = Incident(
        id=inc_id,
        incident_code=code,
        category=req.category or "general emergency",
        priority=req.priority or "HIGH",
        status="active",
        activation_source=req.activation_source or ("demo" if req.is_demo else "manual"),
        latitude=req.latitude,
        longitude=req.longitude,
        accuracy=req.accuracy,
        address=req.address or "",
        transcript=req.transcript or "",
        language=req.language or "en-IN",
        idempotency_key=idempotency_key,
        is_simulated=bool(req.is_simulated or req.is_demo),
        is_demo=bool(req.is_demo),
    )
    db.add(inc)
    db.commit()
    db.refresh(inc)

    loc_note = (
        f"GPS: {inc.latitude:.4f}, {inc.longitude:.4f}."
        if inc.latitude is not None and inc.longitude is not None
        else "GPS coordinates not available."
    )
    add_timeline_event(
        db,
        inc.id,
        "sos_triggered",
        f"Emergency SOS Confirmed: {inc.category.upper()}",
        f"Source: {inc.activation_source}. Priority: {inc.priority}. {loc_note}",
    )

    # Initialize default simulation records as "Not requested"
    for r_type in ("ambulance", "drone"):
        db.add(ResponseSimulation(
            incident_id=inc.id,
            response_type=r_type,
            status="Not requested",
            simulation_details=json.dumps({"label": "DEMO SIMULATION — NOT A REAL DISPATCH"}),
        ))
    db.commit()
    db.refresh(inc)
    return serialize_incident(inc)


@app.get("/api/incidents/{incident_id}")
def get_incident(incident_id: str, db: Session = Depends(get_db)):
    inc = db.query(Incident).filter(Incident.id == incident_id).first()
    if not inc:
        raise HTTPException(status_code=404, detail="Incident not found")
    return serialize_incident(inc)


@app.patch("/api/incidents/{incident_id}")
def update_incident(incident_id: str, req: IncidentUpdate, db: Session = Depends(get_db)):
    inc = db.query(Incident).filter(Incident.id == incident_id).first()
    if not inc:
        raise HTTPException(status_code=404, detail="Incident not found")

    if req.category is not None:
        inc.category = req.category
    if req.priority is not None:
        inc.priority = req.priority
    if req.status is not None:
        if req.status not in ("active", "cancelled", "resolved"):
            raise HTTPException(status_code=400, detail="Invalid incident status")
        inc.status = req.status
    if req.latitude is not None:
        inc.latitude = req.latitude
    if req.longitude is not None:
        inc.longitude = req.longitude
    if req.accuracy is not None:
        inc.accuracy = req.accuracy
    if req.address is not None:
        inc.address = req.address
    if req.resolution is not None:
        inc.resolution = req.resolution

    inc.updated_at = utc_now()
    db.commit()
    db.refresh(inc)
    return serialize_incident(inc)


@app.post("/api/incidents/{incident_id}/cancel")
def cancel_incident(incident_id: str, req: Optional[IncidentActionRequest] = None, db: Session = Depends(get_db)):
    inc = db.query(Incident).filter(Incident.id == incident_id).first()
    if not inc:
        raise HTTPException(status_code=404, detail="Incident not found")

    inc.status = "cancelled"
    inc.resolution = (req and req.reason) or "Cancelled by user"
    inc.updated_at = utc_now()
    db.commit()

    add_timeline_event(
        db,
        inc.id,
        "sos_cancelled",
        "Incident Cancelled",
        inc.resolution,
    )
    db.refresh(inc)
    return serialize_incident(inc)


@app.post("/api/incidents/{incident_id}/resolve")
def resolve_incident(incident_id: str, req: Optional[IncidentActionRequest] = None, db: Session = Depends(get_db)):
    inc = db.query(Incident).filter(Incident.id == incident_id).first()
    if not inc:
        raise HTTPException(status_code=404, detail="Incident not found")

    inc.status = "resolved"
    inc.resolution = (req and (req.resolution or req.reason)) or "Marked as resolved by user"
    inc.updated_at = utc_now()
    db.commit()

    add_timeline_event(
        db,
        inc.id,
        "sos_resolved",
        "Incident Resolved",
        inc.resolution,
    )
    db.refresh(inc)
    return serialize_incident(inc)


# ---------------------------------------------------------------------------
# Response Simulation Endpoints (Ambulance & Drone — clearly marked DEMO)
# ---------------------------------------------------------------------------
@app.get("/api/incidents/{incident_id}/response")
def get_incident_response(incident_id: str, db: Session = Depends(get_db)):
    inc = db.query(Incident).filter(Incident.id == incident_id).first()
    if not inc:
        raise HTTPException(status_code=404, detail="Incident not found")

    sims = db.query(ResponseSimulation).filter(ResponseSimulation.incident_id == incident_id).all()
    if not sims:
        for r_type in ("ambulance", "drone"):
            sim = ResponseSimulation(
                incident_id=incident_id,
                response_type=r_type,
                status="Not requested",
                simulation_details=json.dumps({"label": "DEMO SIMULATION — NOT A REAL DISPATCH"}),
            )
            db.add(sim)
        db.commit()
        sims = db.query(ResponseSimulation).filter(ResponseSimulation.incident_id == incident_id).all()

    return {
        "incident": serialize_incident(inc),
        "simulations": [
            ResponseSimulationOut(
                id=s.id,
                incident_id=s.incident_id,
                response_type=s.response_type,
                status=s.status,
                simulation_details=_parse_json_safe(s.simulation_details),
                updated_at=s.updated_at.isoformat() if s.updated_at else "",
                is_demo_simulation=True,
            ).model_dump()
            for s in sims
        ],
    }


@app.patch("/api/incidents/{incident_id}/response")
def update_incident_response(incident_id: str, req: ResponseSimulationUpdate, db: Session = Depends(get_db)):
    inc = db.query(Incident).filter(Incident.id == incident_id).first()
    if not inc:
        raise HTTPException(status_code=404, detail="Incident not found")

    valid_amb = {"Not requested", "Demo request created", "Simulated unit assigned", "Simulated en route", "Demo completed"}
    valid_drone = {"Not requested", "Demo initiated", "Simulated drone assigned", "Simulated delivery in progress", "Demo completed"}
    allowed = valid_amb if req.response_type == "ambulance" else valid_drone
    if req.status not in allowed:
        raise HTTPException(status_code=400, detail=f"Invalid status '{req.status}' for {req.response_type} simulation")

    sim = (
        db.query(ResponseSimulation)
        .filter(ResponseSimulation.incident_id == incident_id, ResponseSimulation.response_type == req.response_type)
        .first()
    )
    if not sim:
        sim = ResponseSimulation(incident_id=incident_id, response_type=req.response_type, status=req.status)
        db.add(sim)

    sim.status = req.status
    details = req.simulation_details or {}
    details["is_demo_simulation"] = True
    details["notice"] = (
        "DEMO SIMULATION — NOT A REAL AMBULANCE DISPATCH"
        if req.response_type == "ambulance"
        else "DEMO SIMULATION — NO REAL DRONE OR MEDICAL DELIVERY"
    )
    sim.simulation_details = json.dumps(details)
    sim.updated_at = utc_now()
    db.commit()
    db.refresh(sim)

    add_timeline_event(
        db,
        incident_id,
        f"{req.response_type}_simulation",
        f"{req.response_type.capitalize()} Demo Simulation: {req.status}",
        details["notice"],
    )

    return ResponseSimulationOut(
        id=sim.id,
        incident_id=sim.incident_id,
        response_type=sim.response_type,
        status=sim.status,
        simulation_details=details,
        updated_at=sim.updated_at.isoformat() if sim.updated_at else "",
        is_demo_simulation=True,
    )


# Legacy ambulance/drone endpoints preserved for backward compatibility
@app.post("/api/incidents/{id}/ambulance")
def request_ambulance(id: str, req: Optional[AmbulanceRequest] = None, db: Session = Depends(get_db)):
    inc = db.query(Incident).filter(Incident.id == id).first()
    if not inc:
        raise HTTPException(status_code=404, detail="Incident not found")
    if inc.status != "active":
        raise HTTPException(status_code=409, detail=f"Cannot run ambulance simulation for incident in '{inc.status}' status")

    unit = (req and req.unit_code) or "AMB-DEMO-01"
    hosp = (req and req.hospital_name) or "Demo Simulation Unit (NOT REAL DISPATCH)"
    lat = inc.latitude if inc.latitude is not None else 28.6139
    lng = inc.longitude if inc.longitude is not None else 77.2090

    mission = AmbulanceMission(
        incident_id=inc.id,
        unit_code=unit,
        hospital_name=hosp,
        vehicle_type="Advanced Life Support (ALS) — Demo",
        raw_status="Requested",
        start_time=utc_now(),
        duration_seconds=45,
        start_lat=lat - 0.012,
        start_lng=lng + 0.012,
        target_lat=lat,
        target_lng=lng,
        is_simulated=True,
    )
    db.add(mission)
    db.commit()

    add_timeline_event(
        db,
        inc.id,
        "ambulance_assigned",
        f"Demo Ambulance Simulation {unit}",
        "DEMO SIMULATION — NOT A REAL AMBULANCE DISPATCH. For real help call 112 or 102.",
    )
    return serialize_incident(inc)


@app.post("/api/incidents/{id}/drone")
def request_drone(id: str, req: Optional[DroneRequest] = None, db: Session = Depends(get_db)):
    inc = db.query(Incident).filter(Incident.id == id).first()
    if not inc:
        raise HTTPException(status_code=404, detail="Incident not found")
    if inc.status != "active":
        raise HTTPException(status_code=409, detail=f"Cannot run drone simulation for incident in '{inc.status}' status")

    payload = (req and req.payload) or "AED"
    landing_zone = (req and req.landing_zone) or "Open Zone"
    lat = inc.latitude if inc.latitude is not None else 28.6139
    lng = inc.longitude if inc.longitude is not None else 77.2090

    mission = DroneMission(
        incident_id=inc.id,
        drone_id="AERO-RESCUE-01",
        payload=payload,
        landing_zone=landing_zone,
        raw_status="Requested",
        start_time=utc_now(),
        duration_seconds=30,
        start_lat=lat + 0.010,
        start_lng=lng - 0.010,
        target_lat=lat,
        target_lng=lng,
        is_simulated=True,
    )
    db.add(mission)
    db.commit()

    add_timeline_event(
        db,
        inc.id,
        "drone_launched",
        f"Demo Drone Simulation: {payload}",
        "DEMO SIMULATION — NO REAL DRONE OR MEDICAL DELIVERY.",
    )
    return serialize_incident(inc)


@app.post("/api/drone-missions/{id}/confirm")
def confirm_drone_delivery(id: str, db: Session = Depends(get_db)):
    mission = db.query(DroneMission).filter(DroneMission.id == id).first()
    if not mission:
        raise HTTPException(status_code=404, detail="Drone mission not found")

    state = calculate_drone_state(mission)
    if state["status"] not in ["Landed", "In Flight", "Assigned"]:
        raise HTTPException(status_code=409, detail=f"Cannot confirm delivery when drone is in '{state['status']}' state")

    mission.raw_status = "Delivered"
    db.commit()

    add_timeline_event(
        db,
        mission.incident_id,
        "drone_landed",
        f"Demo Drone Delivery Marked Completed: {mission.payload}",
        "DEMO SIMULATION — NO REAL DRONE OR MEDICAL DELIVERY.",
    )

    inc = db.query(Incident).filter(Incident.id == mission.incident_id).first()
    return serialize_incident(inc)


# ---------------------------------------------------------------------------
# Trusted Contacts CRUD
# ---------------------------------------------------------------------------
@app.get("/api/contacts")
def list_contacts(db: Session = Depends(get_db)):
    contacts = db.query(Contact).order_by(Contact.is_primary.desc(), Contact.created_at.asc()).all()
    return [serialize_contact(c) for c in contacts]


@app.post("/api/contacts")
def add_contact(req: ContactCreate, db: Session = Depends(get_db)):
    if req.is_primary:
        db.query(Contact).update({Contact.is_primary: False})

    c = Contact(
        name=req.name.strip(),
        relationship=req.relationship or "Family",
        phone=req.phone.strip(),
        notes=(req.notes or "").strip(),
        is_primary=bool(req.is_primary),
        is_trusted=req.is_trusted if req.is_trusted is not None else True,
    )
    db.add(c)
    db.commit()
    db.refresh(c)
    return serialize_contact(c)


@app.put("/api/contacts/{contact_id}")
def update_contact(contact_id: str, req: ContactUpdate, db: Session = Depends(get_db)):
    c = db.query(Contact).filter(Contact.id == contact_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Contact not found")

    if req.is_primary is True:
        db.query(Contact).update({Contact.is_primary: False})

    if req.name is not None:
        c.name = req.name.strip()
    if req.relationship is not None:
        c.relationship = req.relationship
    if req.phone is not None:
        c.phone = req.phone.strip()
    if req.notes is not None:
        c.notes = req.notes.strip()
    if req.is_primary is not None:
        c.is_primary = req.is_primary
    if req.is_trusted is not None:
        c.is_trusted = req.is_trusted

    db.commit()
    db.refresh(c)
    return serialize_contact(c)


@app.delete("/api/contacts/{contact_id}")
def delete_contact(contact_id: str, db: Session = Depends(get_db)):
    c = db.query(Contact).filter(Contact.id == contact_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Contact not found")
    db.delete(c)
    db.commit()
    return {"status": "deleted", "id": contact_id}


# ---------------------------------------------------------------------------
# Delhi Hospitals & Emergency Services
# ---------------------------------------------------------------------------
@app.get("/api/localities")
def list_delhi_localities():
    return DELHI_LOCALITIES


@app.get("/api/hospitals")
def list_hospitals(
    search: Optional[str] = Query(None),
    locality: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    specialty: Optional[str] = Query(None),
    emergency_only: bool = Query(False),
    db: Session = Depends(get_db)
):
    query = db.query(Hospital)
    if category and category.lower() != "all":
        query = query.filter(Hospital.category.ilike(category))
    if locality and locality.lower() != "all":
        query = query.filter(Hospital.locality.ilike(f"%{locality}%"))
    if specialty and specialty.strip():
        query = query.filter(Hospital.specialties.ilike(f"%{specialty.strip()}%"))
    if emergency_only:
        query = query.filter(Hospital.has_emergency_dept == True)
    if search and search.strip():
        q = f"%{search.strip()}%"
        query = query.filter(
            (Hospital.name.ilike(q))
            | (Hospital.address.ilike(q))
            | (Hospital.locality.ilike(q))
            | (Hospital.specialties.ilike(q))
        )
    hospitals = query.all()
    return [serialize_hospital(h) for h in hospitals]


@app.get("/api/hospitals/nearby")
def nearby_hospitals(
    lat: float = Query(..., ge=-90, le=90),
    lng: float = Query(..., ge=-180, le=180),
    category: Optional[str] = Query(None),
    emergency_only: bool = Query(False),
    db: Session = Depends(get_db)
):
    query = db.query(Hospital)
    if category and category.lower() != "all":
        query = query.filter(Hospital.category.ilike(category))
    if emergency_only:
        query = query.filter(Hospital.has_emergency_dept == True)
    hospitals = query.all()

    results = []
    for h in hospitals:
        dist = haversine_km(lat, lng, h.latitude, h.longitude)
        results.append(serialize_hospital(h, distance_km=dist))

    results.sort(key=lambda x: x["distance_km"] if x["distance_km"] is not None else 999999.0)
    return results


@app.get("/api/hospitals/{hospital_id}")
def get_hospital(hospital_id: str, db: Session = Depends(get_db)):
    h = db.query(Hospital).filter(Hospital.id == hospital_id).first()
    if not h:
        raise HTTPException(status_code=404, detail="Hospital not found")
    return serialize_hospital(h)


@app.get("/api/emergency-services")
def list_emergency_services(db: Session = Depends(get_db)):
    services = db.query(EmergencyService).all()
    return [serialize_service(s) for s in services]


@app.get("/api/ambulance-services")
def list_ambulance_services(db: Session = Depends(get_db)):
    services = db.query(EmergencyService).filter(
        EmergencyService.service_type.in_(["national_emergency", "ambulance", "hospital_emergency"])
    ).all()
    return [serialize_service(s) for s in services]


# ---------------------------------------------------------------------------
# Emergency Communication Preparation (Honest Delivery Status)
# ---------------------------------------------------------------------------
@app.post("/api/incidents/{incident_id}/prepare-message", response_model=PreparedMessageOut)
def prepare_emergency_message(
    incident_id: str,
    req: Optional[PrepareMessageRequest] = None,
    db: Session = Depends(get_db)
):
    inc = db.query(Incident).filter(Incident.id == incident_id).first()
    if not inc:
        raise HTTPException(status_code=404, detail="Incident not found")

    settings = db.query(UserSettings).filter(UserSettings.id == "default").first()
    user_name = (req and req.user_name) or (settings.user_name if settings else "")
    built = _build_emergency_message(inc, user_name=user_name, custom_msg=req.custom_message if req else None)
    contacts = db.query(Contact).order_by(Contact.is_primary.desc()).all()

    return PreparedMessageOut(
        incident_id=built["incident_id"],
        incident_code=built["incident_code"],
        message_text=built["message_text"],
        location_link=built["location_link"],
        sms_uri=built["sms_uri"],
        whatsapp_uri=built["whatsapp_uri"],
        delivery_status="Prepared for user-initiated composer — delivery not verified",
        delivery_verified=False,
        contacts=[ContactOut(**serialize_contact(c)) for c in contacts],
    )


@app.get("/api/incidents/{incident_id}/communication", response_model=PreparedMessageOut)
def get_incident_communication(incident_id: str, db: Session = Depends(get_db)):
    return prepare_emergency_message(incident_id, req=None, db=db)


@app.post("/api/incidents/{id}/notify")
def send_incident_notification(id: str, req: Optional[NotifyRequest] = None, db: Session = Depends(get_db)):
    inc = db.query(Incident).filter(Incident.id == id).first()
    if not inc:
        raise HTTPException(status_code=404, detail="Incident not found")
    notifs = notify_trusted_contacts(db, inc, custom_msg=req.custom_message if req else None)
    return {
        "status": "prepared_simulation",
        "notifications_count": len(notifs),
        "delivery_verified": False,
        "notice": "Simulated alert log created. Real SMS/WhatsApp requires user-initiated composer.",
    }


@app.get("/api/resources")
def get_demo_resources():
    return DEMO_RESOURCES


# ---------------------------------------------------------------------------
# User Settings & Accessibility Persistence
# ---------------------------------------------------------------------------
@app.get("/api/settings", response_model=UserSettingsOut)
def get_settings(db: Session = Depends(get_db)):
    s = db.query(UserSettings).filter(UserSettings.id == "default").first()
    if not s:
        s = UserSettings(id="default")
        db.add(s)
        db.commit()
        db.refresh(s)
    return UserSettingsOut(
        preferred_language=s.preferred_language,
        voice_language=s.voice_language,
        spoken_responses=bool(s.spoken_responses),
        speech_rate=s.speech_rate,
        text_size=s.text_size,
        high_contrast=bool(s.high_contrast),
        reduced_motion=bool(s.reduced_motion),
        user_name=s.user_name or "",
        manual_location_label=s.manual_location_label or "",
        manual_latitude=s.manual_latitude,
        manual_longitude=s.manual_longitude,
        updated_at=s.updated_at.isoformat() if s.updated_at else "",
    )


@app.put("/api/settings", response_model=UserSettingsOut)
def update_settings(req: UserSettingsUpdate, db: Session = Depends(get_db)):
    s = db.query(UserSettings).filter(UserSettings.id == "default").first()
    if not s:
        s = UserSettings(id="default")
        db.add(s)

    for field in (
        "preferred_language", "voice_language", "spoken_responses", "speech_rate",
        "text_size", "high_contrast", "reduced_motion", "user_name",
        "manual_location_label", "manual_latitude", "manual_longitude"
    ):
        val = getattr(req, field)
        if val is not None:
            setattr(s, field, val)

    s.updated_at = utc_now()
    db.commit()
    db.refresh(s)
    return get_settings(db)


# ---------------------------------------------------------------------------
# ShieldFlow Live Voice Agent Endpoints
# ---------------------------------------------------------------------------
@app.post("/api/agent/interpret", response_model=AgentInterpretResponse)
def agent_interpret(req: AgentInterpretRequest):
    res = ShieldFlowInterpreter.interpret(req.text, req_lang=req.language or "en-IN", context=req.context)
    plan_steps = [PlanStep(**p) for p in res["plan"]]
    return AgentInterpretResponse(
        raw_text=res["raw_text"],
        cleaned_text=res["cleaned_text"],
        intent=res["intent"],
        risk_level=res["risk_level"],
        needs_confirmation=res["needs_confirmation"],
        missing_slots=res["missing_slots"],
        follow_up_question=res["follow_up_question"],
        plan=plan_steps,
        spoken_reply=res["spoken_reply"],
        language=res["language"],
        out_of_scope=res["out_of_scope"],
        disclaimer=res["disclaimer"],
    )


@app.post("/api/agent/execute")
def agent_execute(
    req: AgentExecuteRequest,
    idempotency_key: Optional[str] = Header(None, alias="Idempotency-Key"),
    db: Session = Depends(get_db)
):
    plan_dicts = [p.model_dump() for p in req.plan]
    exec_result = ShieldFlowExecutor.execute_plan(db, plan_dicts, context=req.context)

    raw_desc = ", ".join([p.action for p in req.plan])
    hist = AgentHistory(
        raw_text=raw_desc,
        cleaned_text=raw_desc,
        language="en-IN",
        intent="executed_plan",
        risk_level="medium",
        plan_json=json.dumps(plan_dicts),
        result_json=json.dumps(exec_result),
        status="done",
    )
    db.add(hist)
    db.commit()

    active_inc = db.query(Incident).filter(Incident.status == "active").order_by(Incident.created_at.desc()).first()
    return {
        "execution": exec_result,
        "active_incident": serialize_incident(active_inc) if active_inc else None,
    }


@app.get("/api/agent/history")
def get_agent_history(db: Session = Depends(get_db)):
    records = db.query(AgentHistory).order_by(AgentHistory.timestamp.desc()).limit(30).all()
    return [
        AgentHistoryOut(
            id=r.id,
            timestamp=r.timestamp.isoformat() if r.timestamp else "",
            raw_text=r.raw_text,
            cleaned_text=r.cleaned_text,
            language=r.language,
            intent=r.intent,
            risk_level=r.risk_level,
            plan_json=r.plan_json,
            result_json=r.result_json,
            status=r.status,
        )
        for r in records
    ]


# ---------------------------------------------------------------------------
# Demo Mode Endpoints
# ---------------------------------------------------------------------------
@app.post("/api/demo/run")
def run_demo_scenario(scenario: Optional[str] = "road_accident", db: Session = Depends(get_db)):
    cat_map = {
        "road_accident": ("road accident", "CRITICAL", "Road accident reported near Connaught Place, New Delhi", "en-IN"),
        "breathing_difficulty": ("breathing difficulty", "CRITICAL", "Severe asthma and breathing distress", "hi-IN"),
        "fire": ("fire", "HIGH", "Kitchen fire with heavy smoke", "te-IN"),
        "unconscious": ("unconsciousness", "CRITICAL", "Individual collapsed and unresponsive", "en-IN"),
    }

    cat, prio, desc, lang = cat_map.get(scenario, cat_map["road_accident"])
    inc_id = str(uuid.uuid4())
    inc = Incident(
        id=inc_id,
        incident_code=f"DEMO-{inc_id[:5].upper()}",
        category=cat,
        priority=prio,
        status="active",
        activation_source="demo",
        latitude=28.6315,
        longitude=77.2167,
        address="Connaught Place, New Delhi (DEMO SCENARIO)",
        transcript=desc,
        language=lang,
        is_simulated=True,
        is_demo=True,
    )
    db.add(inc)
    db.commit()
    db.refresh(inc)

    add_timeline_event(db, inc.id, "sos_triggered", f"Demo Scenario: {cat.upper()}", f"Simulated trigger: '{desc}'.")
    notify_trusted_contacts(db, inc)

    amb = AmbulanceMission(
        incident_id=inc.id,
        unit_code="AMB-DEMO-DEL",
        hospital_name="Demo Simulation Unit (NOT REAL DISPATCH)",
        vehicle_type="Advanced Life Support (ALS) — Demo",
        raw_status="Requested",
        start_time=utc_now(),
        duration_seconds=45,
        start_lat=28.6200,
        start_lng=77.2050,
        target_lat=inc.latitude,
        target_lng=inc.longitude,
        is_simulated=True,
    )
    db.add(amb)

    drone = DroneMission(
        incident_id=inc.id,
        drone_id="AERO-RESCUE-01",
        payload="AED" if cat in ["road accident", "unconsciousness"] else "first-aid kit",
        landing_zone="Open Zone",
        raw_status="Requested",
        start_time=utc_now(),
        duration_seconds=30,
        start_lat=28.6400,
        start_lng=77.2250,
        target_lat=inc.latitude,
        target_lng=inc.longitude,
        is_simulated=True,
    )
    db.add(drone)
    db.commit()

    add_timeline_event(db, inc.id, "ambulance_assigned", "Demo Ambulance Simulation Started", "DEMO SIMULATION — NOT A REAL AMBULANCE DISPATCH.")
    add_timeline_event(db, inc.id, "drone_launched", "Demo Drone Simulation Started", "DEMO SIMULATION — NO REAL DRONE OR MEDICAL DELIVERY.")
    return serialize_incident(inc)


@app.post("/api/demo/reset")
def reset_demo(db: Session = Depends(get_db)):
    reset_all_data(db)
    return {"status": "reset_complete", "message": "All demo simulations reset to standby."}


@app.post("/api/demo/clear")
def clear_demo(db: Session = Depends(get_db)):
    clear_demo_data(db)
    return {"status": "demo_cleared", "message": "Demo incidents cleared while preserving user records."}


# ---------------------------------------------------------------------------
# Serve Built Frontend (SPA) for Production / Docker
# ---------------------------------------------------------------------------
_DIST_DIR = Path(__file__).resolve().parent.parent / "dist"
if _DIST_DIR.is_dir():
    _ASSETS_DIR = _DIST_DIR / "assets"
    if _ASSETS_DIR.is_dir():
        app.mount("/assets", StaticFiles(directory=str(_ASSETS_DIR)), name="assets")

    @app.get("/{full_path:path}", include_in_schema=False)
    def serve_spa(full_path: str):
        if full_path == "api" or full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="API endpoint not found")
        target = (_DIST_DIR / full_path).resolve()
        if full_path and target.is_file() and _DIST_DIR.resolve() in target.parents:
            return FileResponse(str(target))
        index_file = _DIST_DIR / "index.html"
        if index_file.is_file():
            return FileResponse(str(index_file))
        raise HTTPException(status_code=404, detail="Frontend build not found")
