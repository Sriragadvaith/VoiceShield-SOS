"""
VoiceShield SOS - SQLAlchemy Database Models
Includes Incidents, Timeline Events, Ambulance Missions, Drone Missions, Contacts,
Notifications, Agent History, Delhi Hospitals, Emergency Services, Response Simulations, and User Settings.
"""

from datetime import datetime, timezone
import uuid
from sqlalchemy import Column, String, Float, Integer, Boolean, DateTime, Text, ForeignKey
from sqlalchemy.orm import relationship
from backend.database import Base


def gen_uuid() -> str:
    return str(uuid.uuid4())


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


class Incident(Base):
    __tablename__ = "incidents"

    id = Column(String(64), primary_key=True, default=gen_uuid)
    incident_code = Column(String(32), nullable=True)
    created_at = Column(DateTime, default=utc_now)
    updated_at = Column(DateTime, default=utc_now, onupdate=utc_now)

    category = Column(String(64), nullable=False, default="general emergency")
    priority = Column(String(32), nullable=False, default="HIGH")
    status = Column(String(32), nullable=False, default="active")  # active, resolved, cancelled
    activation_source = Column(String(32), nullable=False, default="manual")  # voice, manual, demo

    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    accuracy = Column(Float, nullable=True)
    address = Column(String(255), default="")

    transcript = Column(Text, default="")
    language = Column(String(16), default="en-IN")
    resolution = Column(Text, default="")
    idempotency_key = Column(String(128), unique=True, nullable=True)
    is_simulated = Column(Boolean, default=False)
    is_demo = Column(Boolean, default=False)

    timeline_events = relationship("TimelineEvent", back_populates="incident", cascade="all, delete-orphan")
    ambulance_missions = relationship("AmbulanceMission", back_populates="incident", cascade="all, delete-orphan")
    drone_missions = relationship("DroneMission", back_populates="incident", cascade="all, delete-orphan")
    notifications = relationship("Notification", back_populates="incident", cascade="all, delete-orphan")
    response_simulations = relationship("ResponseSimulation", back_populates="incident", cascade="all, delete-orphan")


class TimelineEvent(Base):
    __tablename__ = "timeline_events"

    id = Column(String(64), primary_key=True, default=gen_uuid)
    incident_id = Column(String(64), ForeignKey("incidents.id"), nullable=False)
    timestamp = Column(DateTime, default=utc_now)
    event_type = Column(String(64), nullable=False)
    title = Column(String(255), nullable=False)
    description = Column(Text, default="")
    is_simulated = Column(Boolean, default=True)

    incident = relationship("Incident", back_populates="timeline_events")


class AmbulanceMission(Base):
    __tablename__ = "ambulance_missions"

    id = Column(String(64), primary_key=True, default=gen_uuid)
    incident_id = Column(String(64), ForeignKey("incidents.id"), nullable=False)
    unit_code = Column(String(64), nullable=False, default="AMB-DEMO-01")
    vehicle_type = Column(String(64), default="Advanced Life Support (ALS)")
    hospital_name = Column(String(128), default="Demo Simulation Unit")

    start_time = Column(DateTime, default=utc_now)
    duration_seconds = Column(Integer, default=45)
    raw_status = Column(String(32), default="Requested")

    start_lat = Column(Float, default=28.6139)
    start_lng = Column(Float, default=77.2090)
    target_lat = Column(Float, default=28.6139)
    target_lng = Column(Float, default=77.2090)

    is_simulated = Column(Boolean, default=True)

    incident = relationship("Incident", back_populates="ambulance_missions")


class DroneMission(Base):
    __tablename__ = "drone_missions"

    id = Column(String(64), primary_key=True, default=gen_uuid)
    incident_id = Column(String(64), ForeignKey("incidents.id"), nullable=False)
    drone_id = Column(String(64), nullable=False, default="AERO-RESCUE-01")
    payload = Column(String(64), default="AED")
    landing_zone = Column(String(64), default="Open Zone")

    start_time = Column(DateTime, default=utc_now)
    duration_seconds = Column(Integer, default=30)
    raw_status = Column(String(32), default="Requested")

    start_lat = Column(Float, default=28.6200)
    start_lng = Column(Float, default=77.2150)
    target_lat = Column(Float, default=28.6139)
    target_lng = Column(Float, default=77.2090)

    is_simulated = Column(Boolean, default=True)

    incident = relationship("Incident", back_populates="drone_missions")


class Contact(Base):
    __tablename__ = "contacts"

    id = Column(String(64), primary_key=True, default=gen_uuid)
    name = Column(String(128), nullable=False)
    relationship = Column(String(64), default="Family")
    phone = Column(String(32), nullable=False)
    notes = Column(Text, default="")
    is_primary = Column(Boolean, default=False)
    is_trusted = Column(Boolean, default=True)
    created_at = Column(DateTime, default=utc_now)


class Notification(Base):
    __tablename__ = "notifications"

    id = Column(String(64), primary_key=True, default=gen_uuid)
    incident_id = Column(String(64), ForeignKey("incidents.id"), nullable=False)
    contact_id = Column(String(64), nullable=True)
    contact_name = Column(String(128), nullable=False)
    phone = Column(String(32), nullable=False)
    message = Column(Text, nullable=False)
    status = Column(String(32), default="Prepared")
    sent_at = Column(DateTime, default=utc_now)
    is_simulated = Column(Boolean, default=True)

    incident = relationship("Incident", back_populates="notifications")


class AgentHistory(Base):
    __tablename__ = "agent_history"

    id = Column(String(64), primary_key=True, default=gen_uuid)
    timestamp = Column(DateTime, default=utc_now)
    raw_text = Column(Text, nullable=False)
    cleaned_text = Column(Text, nullable=False)
    language = Column(String(16), default="en-IN")
    intent = Column(String(64), nullable=False)
    risk_level = Column(String(32), default="low")
    plan_json = Column(Text, default="[]")
    result_json = Column(Text, default="{}")
    status = Column(String(32), default="done")


class Hospital(Base):
    __tablename__ = "hospitals"

    id = Column(String(64), primary_key=True)
    name = Column(String(200), nullable=False)
    address = Column(String(300), nullable=False)
    locality = Column(String(120), nullable=False)
    city = Column(String(64), default="New Delhi")
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    category = Column(String(64), nullable=False)  # Government | Private
    specialties = Column(Text, default="")
    verified_phone = Column(String(64), nullable=True)
    emergency_info = Column(Text, default="")
    has_emergency_dept = Column(Boolean, default=True)
    official_website = Column(String(255), default="")
    source = Column(String(255), default="")
    last_verified_date = Column(String(32), default="")
    is_verified = Column(Boolean, default=True)


class EmergencyService(Base):
    __tablename__ = "emergency_services"

    id = Column(String(64), primary_key=True)
    name = Column(String(128), nullable=False)
    service_type = Column(String(64), nullable=False)  # national_emergency | ambulance | hospital_emergency
    phone_number = Column(String(32), nullable=False)
    location_served = Column(String(128), default="Delhi, India")
    description = Column(Text, default="")
    official_source = Column(String(255), default="")
    last_verified_date = Column(String(32), default="")
    is_verified = Column(Boolean, default=True)


class ResponseSimulation(Base):
    __tablename__ = "response_simulations"

    id = Column(String(64), primary_key=True, default=gen_uuid)
    incident_id = Column(String(64), ForeignKey("incidents.id"), nullable=False)
    response_type = Column(String(32), nullable=False)  # ambulance | drone
    status = Column(String(64), nullable=False, default="Not requested")
    simulation_details = Column(Text, default="{}")
    updated_at = Column(DateTime, default=utc_now, onupdate=utc_now)

    incident = relationship("Incident", back_populates="response_simulations")


class UserSettings(Base):
    __tablename__ = "user_settings"

    id = Column(String(64), primary_key=True, default="default")
    preferred_language = Column(String(16), default="en-IN")
    voice_language = Column(String(16), default="en-IN")
    spoken_responses = Column(Boolean, default=True)
    speech_rate = Column(Float, default=1.0)
    text_size = Column(String(32), default="standard")  # standard | large | extra_large
    high_contrast = Column(Boolean, default=False)
    reduced_motion = Column(Boolean, default=False)
    user_name = Column(String(128), default="")
    manual_location_label = Column(String(200), default="")
    manual_latitude = Column(Float, nullable=True)
    manual_longitude = Column(Float, nullable=True)
    updated_at = Column(DateTime, default=utc_now, onupdate=utc_now)
