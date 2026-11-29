import {
  Incident,
  Contact,
  Hospital,
  EmergencyService,
  DelhiLocality,
  ClassifyResult,
  PreparedMessage,
  UserSettings,
  DashboardStats,
  ResponseSimulation,
  AgentInterpretResponse,
  PlanStep,
} from '@/types/voiceshield';

const API_BASE = '/api';

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, options);
  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (body?.detail) {
        detail = typeof body.detail === 'string' ? body.detail : JSON.stringify(body.detail);
      }
    } catch {
      // ignore non-json error body
    }
    throw new Error(detail);
  }
  return res.json();
}

export const api = {
  checkHealth: () => requestJson<{ status: string; service: string; timestamp: string }>(`${API_BASE}/health`),

  getDashboardStats: () => requestJson<DashboardStats>(`${API_BASE}/dashboard/stats`),

  classifyVoice: (text: string, language: string = 'en-IN') =>
    requestJson<ClassifyResult>(`${API_BASE}/classify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, language }),
    }),

  // Incidents
  fetchIncidents: (params?: { status?: string; category?: string; search?: string }) => {
    const qs = new URLSearchParams();
    if (params?.status && params.status !== 'all') qs.set('status', params.status);
    if (params?.category && params.category !== 'all') qs.set('category', params.category);
    if (params?.search) qs.set('search', params.search);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return requestJson<Incident[]>(`${API_BASE}/incidents${suffix}`);
  },

  fetchIncident: (id: string) => requestJson<Incident>(`${API_BASE}/incidents/${id}`),

  createIncident: (data: {
    category: string;
    priority: string;
    activation_source?: string;
    latitude?: number | null;
    longitude?: number | null;
    accuracy?: number | null;
    address?: string;
    transcript?: string;
    language?: string;
    is_demo?: boolean;
    is_simulated?: boolean;
    idempotencyKey?: string;
  }) => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (data.idempotencyKey) headers['Idempotency-Key'] = data.idempotencyKey;
    return requestJson<Incident>(`${API_BASE}/incidents`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        category: data.category,
        priority: data.priority,
        activation_source: data.activation_source || 'manual',
        latitude: data.latitude ?? null,
        longitude: data.longitude ?? null,
        accuracy: data.accuracy ?? null,
        address: data.address || '',
        transcript: data.transcript || '',
        language: data.language || 'en-IN',
        is_demo: Boolean(data.is_demo),
        is_simulated: Boolean(data.is_simulated),
      }),
    });
  },

  updateIncident: (id: string, patch: Partial<Incident>) =>
    requestJson<Incident>(`${API_BASE}/incidents/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    }),

  cancelIncident: (id: string, reason?: string) =>
    requestJson<Incident>(`${API_BASE}/incidents/${id}/cancel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: reason || 'Cancelled by user' }),
    }),

  resolveIncident: (id: string, resolution?: string) =>
    requestJson<Incident>(`${API_BASE}/incidents/${id}/resolve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resolution: resolution || 'Resolved by user' }),
    }),

  // Response Simulations
  getIncidentResponse: (id: string) =>
    requestJson<{ incident: Incident; simulations: ResponseSimulation[] }>(`${API_BASE}/incidents/${id}/response`),

  updateResponseSimulation: (id: string, response_type: 'ambulance' | 'drone', status: string, simulation_details?: Record<string, any>) =>
    requestJson<ResponseSimulation>(`${API_BASE}/incidents/${id}/response`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ response_type, status, simulation_details }),
    }),

  // Contacts
  fetchContacts: () => requestJson<Contact[]>(`${API_BASE}/contacts`),

  addContact: (contact: { name: string; relationship: string; phone: string; notes?: string; is_primary?: boolean }) =>
    requestJson<Contact>(`${API_BASE}/contacts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(contact),
    }),

  updateContact: (id: string, contact: Partial<Contact>) =>
    requestJson<Contact>(`${API_BASE}/contacts/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(contact),
    }),

  deleteContact: (id: string) =>
    requestJson<{ status: string; id: string }>(`${API_BASE}/contacts/${id}`, {
      method: 'DELETE',
    }),

  // Hospitals & Emergency Services
  fetchLocalities: () => requestJson<DelhiLocality[]>(`${API_BASE}/localities`),

  fetchHospitals: (params?: { search?: string; locality?: string; category?: string; specialty?: string; emergency_only?: boolean }) => {
    const qs = new URLSearchParams();
    if (params?.search) qs.set('search', params.search);
    if (params?.locality && params.locality !== 'all') qs.set('locality', params.locality);
    if (params?.category && params.category !== 'all') qs.set('category', params.category);
    if (params?.specialty) qs.set('specialty', params.specialty);
    if (params?.emergency_only) qs.set('emergency_only', 'true');
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return requestJson<Hospital[]>(`${API_BASE}/hospitals${suffix}`);
  },

  fetchNearbyHospitals: (lat: number, lng: number, category?: string, emergencyOnly?: boolean) => {
    const qs = new URLSearchParams({ lat: String(lat), lng: String(lng) });
    if (category && category !== 'all') qs.set('category', category);
    if (emergencyOnly) qs.set('emergency_only', 'true');
    return requestJson<Hospital[]>(`${API_BASE}/hospitals/nearby?${qs.toString()}`);
  },

  fetchEmergencyServices: () => requestJson<EmergencyService[]>(`${API_BASE}/emergency-services`),
  fetchAmbulanceServices: () => requestJson<EmergencyService[]>(`${API_BASE}/ambulance-services`),

  // Communication
  prepareMessage: (incidentId: string, payload?: { custom_message?: string; user_name?: string }) =>
    requestJson<PreparedMessage>(`${API_BASE}/incidents/${incidentId}/prepare-message`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload || {}),
    }),

  // Settings
  fetchSettings: () => requestJson<UserSettings>(`${API_BASE}/settings`),
  updateSettings: (settings: Partial<UserSettings>) =>
    requestJson<UserSettings>(`${API_BASE}/settings`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settings),
    }),

  // Demo
  runDemoScenario: (scenario: string) =>
    requestJson<Incident>(`${API_BASE}/demo/run?scenario=${encodeURIComponent(scenario)}`, { method: 'POST' }),
  resetDemoData: () => requestJson<{ status: string; message: string }>(`${API_BASE}/demo/reset`, { method: 'POST' }),
  clearDemoData: () => requestJson<{ status: string; message: string }>(`${API_BASE}/demo/clear`, { method: 'POST' }),

  // Legacy agent helpers
  interpretAgent: (text: string, language: string = 'en-IN', context?: Record<string, any>) =>
    requestJson<AgentInterpretResponse>(`${API_BASE}/agent/interpret`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, language, context }),
    }),

  executeAgentPlan: (plan: PlanStep[], context?: Record<string, any>) =>
    requestJson<any>(`${API_BASE}/agent/execute`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plan, context }),
    }),
};
