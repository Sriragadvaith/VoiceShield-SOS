"""
VoiceShield SOS - Pydantic Request & Response Schemas
"""

import re
from typing import List, Optional, Any, Dict
from pydantic import BaseModel, Field, field_validator


# ---------------------------------------------------------------------------
# Classify
# ---------------------------------------------------------------------------
class ClassifyRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=1000)
    language: Optional[str] = "en-IN"


class ClassifyResponse(BaseModel):
    category: str
    priority: str
    intent: str
    recognized_command: str
    confidence: float
    explanation: str
    recommended_action: str
    recommended_response: str
    confirmation_required: bool
    language: str
    is_negated: bool
    provider: str = "rule-based-multilingual"
    out_of_scope: Optional[str] = None
    disclaimer: str = "AI output is a suggested category and priority, never a medical diagnosis. In a real emergency, call 112."


# ---------------------------------------------------------------------------
# Incidents
# ---------------------------------------------------------------------------
class IncidentCreate(BaseModel):
    category: Optional[str] = "general emergency"
    priority: Optional[str] = "HIGH"
    activation_source: Optional[str] = "manual"
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    accuracy: Optional[float] = None
    address: Optional[str] = ""
    transcript: Optional[str] = ""
    language: Optional[str] = "en-IN"
    is_demo: Optional[bool] = False
    is_simulated: Optional[bool] = False

    @field_validator("latitude")
    @classmethod
    def check_lat(cls, v):
        if v is not None and (v < -90 or v > 90):
            raise ValueError("Latitude must be between -90 and 90")
        return v

    @field_validator("longitude")
    @classmethod
    def check_lng(cls, v):
        if v is not None and (v < -180 or v > 180):
            raise ValueError("Longitude must be between -180 and 180")
        return v


class IncidentUpdate(BaseModel):
    category: Optional[str] = None
    priority: Optional[str] = None
    status: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    accuracy: Optional[float] = None
    address: Optional[str] = None
    resolution: Optional[str] = None


class IncidentActionRequest(BaseModel):
    reason: Optional[str] = ""
    resolution: Optional[str] = ""


class TimelineEventOut(BaseModel):
    id: str
    incident_id: str
    timestamp: str
    event_type: str
    title: str
    description: str
    is_simulated: bool


class AmbulanceMissionOut(BaseModel):
    id: str
    incident_id: str
    unit_code: str
    vehicle_type: str
    hospital_name: str
    status: str
    start_time: str
    duration_seconds: int
    elapsed_seconds: float
    progress_percentage: float
    eta_seconds: int
    start_lat: float
    start_lng: float
    target_lat: float
    target_lng: float
    current_lat: float
    current_lng: float
    is_simulated: bool


class DroneMissionOut(BaseModel):
    id: str
    incident_id: str
    drone_id: str
    payload: str
    landing_zone: str
    status: str
    start_time: str
    duration_seconds: int
    elapsed_seconds: float
    progress_percentage: float
    eta_seconds: int
    start_lat: float
    start_lng: float
    target_lat: float
    target_lng: float
    current_lat: float
    current_lng: float
    is_simulated: bool


class NotificationOut(BaseModel):
    id: str
    incident_id: str
    contact_id: Optional[str] = None
    contact_name: str
    phone: str
    message: str
    status: str
    sent_at: str
    is_simulated: bool


class ResponseSimulationOut(BaseModel):
    id: str
    incident_id: str
    response_type: str
    status: str
    simulation_details: Dict[str, Any] = {}
    updated_at: str
    is_demo_simulation: bool = True


class IncidentOut(BaseModel):
    id: str
    incident_code: Optional[str] = None
    created_at: str
    updated_at: str
    category: str
    priority: str
    status: str
    activation_source: str = "manual"
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    accuracy: Optional[float] = None
    address: str
    transcript: str
    language: str
    resolution: str = ""
    is_simulated: bool
    is_demo: bool = False
    timeline_events: List[TimelineEventOut] = []
    ambulance_missions: List[AmbulanceMissionOut] = []
    drone_missions: List[DroneMissionOut] = []
    notifications: List[NotificationOut] = []
    response_simulations: List[ResponseSimulationOut] = []


# ---------------------------------------------------------------------------
# Ambulance & Drone Requests
# ---------------------------------------------------------------------------
class AmbulanceRequest(BaseModel):
    unit_code: Optional[str] = None
    hospital_name: Optional[str] = None


class DroneRequest(BaseModel):
    payload: Optional[str] = "AED"
    landing_zone: Optional[str] = "Open Zone"


class ResponseSimulationUpdate(BaseModel):
    response_type: str = Field(..., pattern="^(ambulance|drone)$")
    status: str = Field(..., min_length=2, max_length=64)
    simulation_details: Optional[Dict[str, Any]] = None


# ---------------------------------------------------------------------------
# Contacts
# ---------------------------------------------------------------------------
PHONE_PATTERN = re.compile(r"^\+?[0-9\s\-()]{7,20}$")


class ContactCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=128)
    relationship: Optional[str] = "Family"
    phone: str = Field(..., min_length=7, max_length=32)
    notes: Optional[str] = ""
    is_primary: Optional[bool] = False
    is_trusted: Optional[bool] = True

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v: str) -> str:
        cleaned = v.strip()
        if not PHONE_PATTERN.match(cleaned):
            raise ValueError("Invalid phone number format")
        return cleaned


class ContactUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=128)
    relationship: Optional[str] = None
    phone: Optional[str] = None
    notes: Optional[str] = None
    is_primary: Optional[bool] = None
    is_trusted: Optional[bool] = None

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        cleaned = v.strip()
        if not PHONE_PATTERN.match(cleaned):
            raise ValueError("Invalid phone number format")
        return cleaned


class ContactOut(BaseModel):
    id: str
    name: str
    relationship: str
    phone: str
    notes: str = ""
    is_primary: bool = False
    is_trusted: bool
    created_at: str


# ---------------------------------------------------------------------------
# Hospitals & Emergency Services
# ---------------------------------------------------------------------------
class HospitalOut(BaseModel):
    id: str
    name: str
    address: str
    locality: str
    city: str
    latitude: float
    longitude: float
    category: str
    specialties: List[str] = []
    verified_phone: Optional[str] = None
    emergency_info: str
    has_emergency_dept: bool
    official_website: str
    source: str
    last_verified_date: str
    is_verified: bool
    distance_km: Optional[float] = None


class EmergencyServiceOut(BaseModel):
    id: str
    name: str
    service_type: str
    phone_number: str
    location_served: str
    description: str
    official_source: str
    last_verified_date: str
    is_verified: bool


# ---------------------------------------------------------------------------
# Communication
# ---------------------------------------------------------------------------
class PrepareMessageRequest(BaseModel):
    custom_message: Optional[str] = None
    user_name: Optional[str] = None
    channel: Optional[str] = "sms"


class PreparedMessageOut(BaseModel):
    incident_id: str
    incident_code: Optional[str] = None
    message_text: str
    location_link: Optional[str] = None
    sms_uri: str
    whatsapp_uri: str
    delivery_status: str = "Composer not yet opened — user confirmation required"
    delivery_verified: bool = False
    contacts: List[ContactOut] = []


class NotifyRequest(BaseModel):
    custom_message: Optional[str] = None


# ---------------------------------------------------------------------------
# Settings
# ---------------------------------------------------------------------------
class UserSettingsOut(BaseModel):
    preferred_language: str
    voice_language: str
    spoken_responses: bool
    speech_rate: float
    text_size: str
    high_contrast: bool
    reduced_motion: bool
    user_name: str
    manual_location_label: str
    manual_latitude: Optional[float] = None
    manual_longitude: Optional[float] = None
    updated_at: str


class UserSettingsUpdate(BaseModel):
    preferred_language: Optional[str] = Field(None, pattern="^(en-IN|te-IN|hi-IN)$")
    voice_language: Optional[str] = Field(None, pattern="^(en-IN|te-IN|hi-IN)$")
    spoken_responses: Optional[bool] = None
    speech_rate: Optional[float] = Field(None, ge=0.5, le=2.0)
    text_size: Optional[str] = Field(None, pattern="^(standard|large|extra_large)$")
    high_contrast: Optional[bool] = None
    reduced_motion: Optional[bool] = None
    user_name: Optional[str] = Field(None, max_length=128)
    manual_location_label: Optional[str] = Field(None, max_length=200)
    manual_latitude: Optional[float] = None
    manual_longitude: Optional[float] = None


# ---------------------------------------------------------------------------
# ShieldFlow Agent Schemas
# ---------------------------------------------------------------------------
class AgentInterpretRequest(BaseModel):
    text: str
    language: Optional[str] = "en-IN"
    context: Optional[Dict[str, Any]] = None


class PlanStep(BaseModel):
    id: str
    action: str
    description: str
    params: Dict[str, Any] = {}
    status: str = "pending"


class AgentInterpretResponse(BaseModel):
    raw_text: str
    cleaned_text: str
    intent: str
    risk_level: str
    needs_confirmation: bool
    missing_slots: List[str] = []
    follow_up_question: Optional[str] = None
    plan: List[PlanStep] = []
    spoken_reply: str
    language: str
    out_of_scope: bool = False
    disclaimer: str = "SIMULATION NOTICE: All dispatches, deliveries, and alerts are simulated demo data."


class AgentExecuteRequest(BaseModel):
    plan: List[PlanStep]
    context: Optional[Dict[str, Any]] = None


class AgentHistoryOut(BaseModel):
    id: str
    timestamp: str
    raw_text: str
    cleaned_text: str
    language: str
    intent: str
    risk_level: str
    plan_json: str
    result_json: str
    status: str
