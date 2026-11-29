"""
VoiceShield SOS - Business Logic, Providers, Server-Timed Simulations & Seed Services
"""

from datetime import datetime, timezone, timedelta
from typing import List, Dict, Any, Optional
import math
from sqlalchemy.orm import Session
from backend.db_models import (
    Incident, TimelineEvent, AmbulanceMission, DroneMission, Contact, Notification,
    AgentHistory, Hospital, EmergencyService, ResponseSimulation, UserSettings, utc_now
)
from backend.delhi_data import DELHI_HOSPITALS, DELHI_EMERGENCY_SERVICES

# ---------------------------------------------------------------------------
# Provider Adapters (Simulated Stubs - extensible to real emergency APIs)
# ---------------------------------------------------------------------------

class DispatchProvider:
    """Simulated emergency medical dispatch provider (e.g. 108 / EMRI gateway)."""
    @staticmethod
    def dispatch_ambulance(incident_id: str, unit_code: str, hospital_name: str) -> Dict[str, Any]:
        return {
            "provider": "EMRI-108-Simulated",
            "dispatch_id": f"DISPATCH-{unit_code}",
            "unit_code": unit_code,
            "hospital_name": hospital_name,
            "status": "Assigned",
            "is_simulated": True,
            "notice": "DEMO DATA: In a real emergency, call 112."
        }

class DroneProvider:
    """Simulated unmanned medical aerial system (UAS) provider."""
    @staticmethod
    def launch_drone(incident_id: str, drone_id: str, payload: str, landing_zone: str) -> Dict[str, Any]:
        return {
            "provider": "SkyShield-UAS-Simulated",
            "flight_id": f"FLIGHT-{drone_id}",
            "drone_id": drone_id,
            "payload": payload,
            "landing_zone": landing_zone,
            "status": "In Flight",
            "is_simulated": True,
            "notice": "DEMO DATA: Simulated drone flight path."
        }

class NotificationProvider:
    """Simulated trusted contact SMS/WhatsApp notification provider."""
    @staticmethod
    def send_alert(phone: str, message: str) -> Dict[str, Any]:
        return {
            "provider": "Twilio/WhatsApp-Simulated",
            "phone": phone,
            "status": "Delivered",
            "delivered_at": utc_now().isoformat(),
            "is_simulated": True
        }

# ---------------------------------------------------------------------------
# Server-Timed Interpolation Utilities
# ---------------------------------------------------------------------------

def calculate_ambulance_state(mission: AmbulanceMission) -> Dict[str, Any]:
    """Calculate progress, status, coordinates, and ETA based on server clock."""
    now = utc_now()
    # Ensure start_time has timezone
    start = mission.start_time
    if start.tzinfo is None:
        start = start.replace(tzinfo=timezone.utc)
        
    elapsed = max(0.0, (now - start).total_seconds())
    dur = max(1, mission.duration_seconds)
    progress = min(1.0, elapsed / dur)
    
    # State machine
    if progress < 0.10:
        computed_status = "Assigned"
    elif progress < 1.0:
        computed_status = "En Route"
    else:
        computed_status = "Arrived"
        
    remaining_eta = max(0, int(dur - elapsed))
    
    # Interpolate current position
    cur_lat = mission.start_lat + (mission.target_lat - mission.start_lat) * progress
    cur_lng = mission.start_lng + (mission.target_lng - mission.start_lng) * progress
    
    return {
        "status": computed_status,
        "elapsed_seconds": round(elapsed, 1),
        "progress_percentage": round(progress * 100, 1),
        "eta_seconds": remaining_eta,
        "current_lat": round(cur_lat, 6),
        "current_lng": round(cur_lng, 6)
    }

def calculate_drone_state(mission: DroneMission) -> Dict[str, Any]:
    """Calculate progress, status, coordinates, and ETA based on server clock."""
    now = utc_now()
    start = mission.start_time
    if start.tzinfo is None:
        start = start.replace(tzinfo=timezone.utc)
        
    elapsed = max(0.0, (now - start).total_seconds())
    dur = max(1, mission.duration_seconds)
    progress = min(1.0, elapsed / dur)
    
    # Check if manually marked Delivered
    if mission.raw_status == "Delivered":
        computed_status = "Delivered"
    elif progress < 0.10:
        computed_status = "Assigned"
    elif progress < 1.0:
        computed_status = "In Flight"
    else:
        computed_status = "Landed"
        
    remaining_eta = max(0, int(dur - elapsed))
    
    # Arc / direct flight path coordinates
    cur_lat = mission.start_lat + (mission.target_lat - mission.start_lat) * progress
    cur_lng = mission.start_lng + (mission.target_lng - mission.start_lng) * progress
    
    return {
        "status": computed_status,
        "elapsed_seconds": round(elapsed, 1),
        "progress_percentage": round(progress * 100, 1),
        "eta_seconds": remaining_eta,
        "current_lat": round(cur_lat, 6),
        "current_lng": round(cur_lng, 6)
    }

# ---------------------------------------------------------------------------
# Incident Helper Functions
# ---------------------------------------------------------------------------

def add_timeline_event(db: Session, incident_id: str, event_type: str, title: str, description: str):
    evt = TimelineEvent(
        incident_id=incident_id,
        event_type=event_type,
        title=title,
        description=description,
        is_simulated=True
    )
    db.add(evt)
    db.commit()
    return evt

def notify_trusted_contacts(db: Session, incident: Incident, custom_msg: Optional[str] = None):
    contacts = db.query(Contact).filter(Contact.is_trusted == True).all()
    created_notifications = []
    
    for c in contacts:
        msg = custom_msg or (
            f"[SIMULATED EMERGENCY ALERT] VoiceShield SOS triggered for {incident.category.upper()}. "
            f"Location: {incident.address} (Lat: {incident.latitude:.4f}, Lng: {incident.longitude:.4f}). "
            f"Emergency services simulated dispatch in progress."
        )
        notif = Notification(
            incident_id=incident.id,
            contact_id=c.id,
            contact_name=c.name,
            phone=c.phone,
            message=msg,
            status="Delivered",  # Delivered within simulation
            is_simulated=True
        )
        db.add(notif)
        created_notifications.append(notif)
        
    if created_notifications:
        add_timeline_event(
            db,
            incident.id,
            "notification_sent",
            "Trusted Contacts Alerted (Simulated)",
            f"Sent simulated emergency dispatch alerts to {len(created_notifications)} trusted contacts."
        )
        db.commit()
    return created_notifications

# ---------------------------------------------------------------------------
# Demo Seed & Reset Operations
# ---------------------------------------------------------------------------

DEFAULT_CONTACTS = [
    {"name": "Dr. Ananya Rao", "relationship": "Family / Daughter", "phone": "+91 98765 43210"},
    {"name": "Ravi Kumar", "relationship": "Neighbor / First Responder", "phone": "+91 98490 12345"},
    {"name": "Suresh Verma", "relationship": "Colleague", "phone": "+91 98111 22233"}
]

DEMO_RESOURCES = {
    "hospitals": [
        {"name": "Apollo Emergency Centre (SIMULATED)", "distance": "1.4 km", "lat": 17.4320, "lng": 78.4070, "trauma_ready": True},
        {"name": "Care Hospital Banjara Hills (SIMULATED)", "distance": "2.8 km", "lat": 17.4150, "lng": 78.4350, "trauma_ready": True},
        {"name": "KIMS Hospital Secunderabad (SIMULATED)", "distance": "4.2 km", "lat": 17.4420, "lng": 78.4890, "trauma_ready": True}
    ],
    "ambulances": [
        {"unit_code": "AMB-108-HYD", "type": "Advanced Life Support (ALS)", "base": "HITEC Hub", "eta": "5 mins", "lat": 17.4320, "lng": 78.4070},
        {"unit_code": "AMB-108-B2", "type": "Basic Life Support (BLS)", "base": "Jubilee Hills", "eta": "8 mins", "lat": 17.4200, "lng": 78.4100},
        {"unit_code": "AMB-ALS-03", "type": "Cardiac Care Unit", "base": "Gachibowli", "eta": "11 mins", "lat": 17.4400, "lng": 78.3600}
    ],
    "drones": [
        {"drone_id": "AERO-RESCUE-01", "model": "SkyMed Octo-Lifter", "speed": "75 km/h", "status": "Ready", "lat": 17.4600, "lng": 78.3750},
        {"drone_id": "AERO-RESCUE-02", "model": "AeroSwift V2", "speed": "90 km/h", "status": "Ready", "lat": 17.4550, "lng": 78.3800},
        {"drone_id": "SKYMED-V3", "model": "DefibDrone Rapid", "speed": "100 km/h", "status": "Standby", "lat": 17.4700, "lng": 78.3900}
    ]
}

def seed_database(db: Session):
    """Seed initial trusted contacts, verified Delhi hospitals, emergency services, and default settings."""
    if db.query(Contact).count() == 0:
        for idx, c in enumerate(DEFAULT_CONTACTS):
            contact = Contact(
                name=c["name"],
                relationship=c["relationship"],
                phone=c["phone"],
                is_primary=(idx == 0),
                is_trusted=True
            )
            db.add(contact)

    for h in DELHI_HOSPITALS:
        if not db.query(Hospital).filter(Hospital.id == h["id"]).first():
            db.add(Hospital(**h))

    for s in DELHI_EMERGENCY_SERVICES:
        if not db.query(EmergencyService).filter(EmergencyService.id == s["id"]).first():
            db.add(EmergencyService(**s))

    if not db.query(UserSettings).filter(UserSettings.id == "default").first():
        db.add(UserSettings(id="default"))

    db.commit()


def reset_all_data(db: Session):
    """Reset incidents, simulations, notifications and restore default demo state."""
    db.query(ResponseSimulation).delete()
    db.query(TimelineEvent).delete()
    db.query(AmbulanceMission).delete()
    db.query(DroneMission).delete()
    db.query(Notification).delete()
    db.query(Incident).delete()
    db.query(AgentHistory).delete()
    db.query(Contact).delete()
    db.commit()
    seed_database(db)


def clear_demo_data(db: Session):
    """Clear only demo/simulated incidents while preserving real user incidents and contacts."""
    demo_incidents = db.query(Incident).filter((Incident.is_demo == True) | (Incident.is_simulated == True)).all()
    for inc in demo_incidents:
        db.delete(inc)
    db.query(AgentHistory).delete()
    db.commit()
