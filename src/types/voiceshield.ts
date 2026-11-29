export type EmergencyCategory =
  | 'road accident'
  | 'medical emergency'
  | 'breathing difficulty'
  | 'unconsciousness'
  | 'fire'
  | 'personal safety threat'
  | 'general emergency';

export type EmergencyPriority = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
export type MicState = 'idle' | 'listening' | 'thinking' | 'acting' | 'error' | 'unsupported';
export type SupportedLanguage = 'en-IN' | 'te-IN' | 'hi-IN';
export type TextSize = 'standard' | 'large' | 'extra_large';
export type PermissionStatus = 'granted' | 'denied' | 'prompt' | 'unavailable';

export interface TimelineEvent {
  id: string;
  incident_id: string;
  timestamp: string;
  event_type: string;
  title: string;
  description: string;
  is_simulated: boolean;
}

export interface AmbulanceMission {
  id: string;
  incident_id: string;
  unit_code: string;
  vehicle_type: string;
  hospital_name: string;
  status: string;
  start_time: string;
  duration_seconds: number;
  elapsed_seconds: number;
  progress_percentage: number;
  eta_seconds: number;
  start_lat: number;
  start_lng: number;
  target_lat: number;
  target_lng: number;
  current_lat: number;
  current_lng: number;
  is_simulated: boolean;
}

export interface DroneMission {
  id: string;
  incident_id: string;
  drone_id: string;
  payload: string;
  landing_zone: string;
  status: string;
  start_time: string;
  duration_seconds: number;
  elapsed_seconds: number;
  progress_percentage: number;
  eta_seconds: number;
  start_lat: number;
  start_lng: number;
  target_lat: number;
  target_lng: number;
  current_lat: number;
  current_lng: number;
  is_simulated: boolean;
}

export interface NotificationItem {
  id: string;
  incident_id: string;
  contact_id?: string;
  contact_name: string;
  phone: string;
  message: string;
  status: string;
  sent_at: string;
  is_simulated: boolean;
}

export interface ResponseSimulation {
  id: string;
  incident_id: string;
  response_type: 'ambulance' | 'drone';
  status: string;
  simulation_details: Record<string, any>;
  updated_at: string;
  is_demo_simulation: boolean;
}

export interface Incident {
  id: string;
  incident_code?: string;
  created_at: string;
  updated_at: string;
  category: string;
  priority: EmergencyPriority;
  status: 'active' | 'resolved' | 'cancelled';
  activation_source: string;
  latitude: number | null;
  longitude: number | null;
  accuracy: number | null;
  address: string;
  transcript: string;
  language: SupportedLanguage;
  resolution: string;
  is_simulated: boolean;
  is_demo: boolean;
  timeline_events: TimelineEvent[];
  ambulance_missions: AmbulanceMission[];
  drone_missions: DroneMission[];
  notifications: NotificationItem[];
  response_simulations: ResponseSimulation[];
}

export interface Contact {
  id: string;
  name: string;
  relationship: string;
  phone: string;
  notes: string;
  is_primary: boolean;
  is_trusted: boolean;
  created_at: string;
}

export interface Hospital {
  id: string;
  name: string;
  address: string;
  locality: string;
  city: string;
  latitude: number;
  longitude: number;
  category: string;
  specialties: string[];
  verified_phone: string | null;
  emergency_info: string;
  has_emergency_dept: boolean;
  official_website: string;
  source: string;
  last_verified_date: string;
  is_verified: boolean;
  distance_km: number | null;
}

export interface EmergencyService {
  id: string;
  name: string;
  service_type: string;
  phone_number: string;
  location_served: string;
  description: string;
  official_source: string;
  last_verified_date: string;
  is_verified: boolean;
}

export interface DelhiLocality {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
}

export interface ClassifyResult {
  category: string;
  priority: EmergencyPriority;
  intent: string;
  recognized_command: string;
  confidence: number;
  explanation: string;
  recommended_action: string;
  recommended_response: string;
  confirmation_required: boolean;
  language: SupportedLanguage;
  is_negated: boolean;
  provider: string;
  out_of_scope?: string | null;
  disclaimer: string;
}

export interface PreparedMessage {
  incident_id: string;
  incident_code?: string;
  message_text: string;
  location_link?: string | null;
  sms_uri: string;
  whatsapp_uri: string;
  delivery_status: string;
  delivery_verified: boolean;
  contacts: Contact[];
}

export interface UserSettings {
  preferred_language: SupportedLanguage;
  voice_language: SupportedLanguage;
  spoken_responses: boolean;
  speech_rate: number;
  text_size: TextSize;
  high_contrast: boolean;
  reduced_motion: boolean;
  user_name: string;
  manual_location_label: string;
  manual_latitude: number | null;
  manual_longitude: number | null;
  updated_at?: string;
}

export interface DashboardStats {
  backend_connected: boolean;
  total_incidents: number;
  active_incident: Incident | null;
  latest_incident: Incident | null;
  trusted_contacts_count: number;
  verified_hospitals_count: number;
  emergency_number: string;
}

export interface PlanStep {
  id: string;
  action: string;
  description: string;
  params: Record<string, any>;
  status: 'pending' | 'running' | 'done' | 'failed';
}

export interface AgentInterpretResponse {
  raw_text: string;
  cleaned_text: string;
  intent: string;
  risk_level: 'low' | 'medium' | 'high';
  needs_confirmation: boolean;
  missing_slots: string[];
  follow_up_question: string | null;
  plan: PlanStep[];
  spoken_reply: string;
  language: SupportedLanguage;
  out_of_scope: boolean;
  disclaimer: string;
}
