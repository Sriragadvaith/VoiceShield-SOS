import { create } from 'zustand';
import {
  SupportedLanguage,
  UserSettings,
  Incident,
  Contact,
  Hospital,
  EmergencyService,
  DelhiLocality,
  DashboardStats,
  PermissionStatus,
} from '@/types/voiceshield';
import { api } from '@/services/api';
import { voiceService } from '@/services/voice';

export interface GpsLocationState {
  latitude: number | null;
  longitude: number | null;
  accuracy: number | null;
  updatedAt: string | null;
  label: string;
  isManual: boolean;
}

export interface PendingSosContext {
  category: string;
  priority: string;
  activation_source: 'voice' | 'manual' | 'demo';
  transcript?: string;
  is_demo?: boolean;
  autoConfirmStep?: boolean;
}

interface VoiceShieldState {
  language: SupportedLanguage;
  hasSelectedLanguage: boolean;
  settings: UserSettings;
  backendConnected: boolean;
  loading: boolean;
  error: string | null;
  toast: string | null;

  stats: DashboardStats | null;
  activeIncident: Incident | null;
  incidents: Incident[];
  contacts: Contact[];
  hospitals: Hospital[];
  localities: DelhiLocality[];
  emergencyServices: EmergencyService[];

  gps: GpsLocationState;
  micPermission: PermissionStatus;
  locationPermission: PermissionStatus;
  pendingSos: PendingSosContext | null;

  showToast: (msg: string) => void;
  setLanguage: (lang: SupportedLanguage, persistBackend?: boolean) => Promise<void>;
  updateSettings: (patch: Partial<UserSettings>) => Promise<void>;
  initializeApp: () => Promise<void>;
  refreshDashboard: () => Promise<void>;
  refreshIncidents: (params?: { status?: string; category?: string; search?: string }) => Promise<void>;
  refreshContacts: () => Promise<void>;
  refreshHospitals: (lat?: number | null, lng?: number | null) => Promise<void>;
  requestGPSLocation: () => Promise<GpsLocationState>;
  setManualLocation: (label: string, lat: number, lng: number) => Promise<void>;
  checkPermissions: () => Promise<void>;
  setPendingSos: (ctx: PendingSosContext | null) => void;
  setActiveIncident: (inc: Incident | null) => void;
}

const DEFAULT_SETTINGS: UserSettings = {
  preferred_language: 'en-IN',
  voice_language: 'en-IN',
  spoken_responses: true,
  speech_rate: 1.0,
  text_size: 'standard',
  high_contrast: false,
  reduced_motion: false,
  user_name: '',
  manual_location_label: '',
  manual_latitude: null,
  manual_longitude: null,
};

function applyAccessibilityClasses(s: UserSettings) {
  const root = document.documentElement;
  root.classList.remove('text-size-standard', 'text-size-large', 'text-size-extra_large');
  root.classList.add(`text-size-${s.text_size || 'standard'}`);
  root.classList.toggle('high-contrast', Boolean(s.high_contrast));
  root.classList.toggle('reduced-motion', Boolean(s.reduced_motion));
}

export const useVoiceShieldStore = create<VoiceShieldState>((set, get) => ({
  language: (localStorage.getItem('voiceshield-lang') as SupportedLanguage) || 'en-IN',
  hasSelectedLanguage: Boolean(localStorage.getItem('voiceshield-lang')),
  settings: DEFAULT_SETTINGS,
  backendConnected: false,
  loading: false,
  error: null,
  toast: null,

  stats: null,
  activeIncident: null,
  incidents: [],
  contacts: [],
  hospitals: [],
  localities: [],
  emergencyServices: [],

  gps: {
    latitude: null,
    longitude: null,
    accuracy: null,
    updatedAt: null,
    label: '',
    isManual: false,
  },
  micPermission: 'prompt',
  locationPermission: 'prompt',
  pendingSos: null,

  showToast: (msg: string) => {
    set({ toast: msg });
    setTimeout(() => {
      if (get().toast === msg) set({ toast: null });
    }, 3500);
  },

  setLanguage: async (lang: SupportedLanguage, persistBackend = true) => {
    localStorage.setItem('voiceshield-lang', lang);
    voiceService.setLanguage(lang);
    set((st) => ({
      language: lang,
      hasSelectedLanguage: true,
      settings: { ...st.settings, preferred_language: lang, voice_language: lang },
    }));
    if (persistBackend) {
      try {
        const updated = await api.updateSettings({ preferred_language: lang, voice_language: lang });
        set({ settings: updated });
      } catch {
        // localStorage already updated
      }
    }
  },

  updateSettings: async (patch: Partial<UserSettings>) => {
    const merged = { ...get().settings, ...patch };
    applyAccessibilityClasses(merged);
    if (patch.preferred_language) {
      localStorage.setItem('voiceshield-lang', patch.preferred_language);
      set({ language: patch.preferred_language, hasSelectedLanguage: true });
    }
    if (patch.voice_language) {
      voiceService.setLanguage(patch.voice_language);
    }
    if (patch.spoken_responses !== undefined) {
      voiceService.isMuted = !patch.spoken_responses;
    }
    if (patch.speech_rate !== undefined) {
      voiceService.speechRate = patch.speech_rate;
    }
    set({ settings: merged });
    try {
      const saved = await api.updateSettings(patch);
      applyAccessibilityClasses(saved);
      set({ settings: saved });
    } catch {
      // keep optimistic update
    }
  },

  initializeApp: async () => {
    set({ loading: true, error: null });
    try {
      const [health, settings, stats, contacts, localities, services] = await Promise.all([
        api.checkHealth(),
        api.fetchSettings(),
        api.getDashboardStats(),
        api.fetchContacts(),
        api.fetchLocalities(),
        api.fetchEmergencyServices(),
      ]);

      const localLang = localStorage.getItem('voiceshield-lang') as SupportedLanguage | null;
      const effectiveLang = localLang || settings.preferred_language || 'en-IN';
      voiceService.setLanguage(settings.voice_language || effectiveLang);
      voiceService.isMuted = !settings.spoken_responses;
      voiceService.speechRate = settings.speech_rate || 1.0;
      applyAccessibilityClasses(settings);

      set({
        backendConnected: health.status === 'healthy',
        settings,
        language: effectiveLang,
        stats,
        activeIncident: stats.active_incident,
        contacts,
        localities,
        emergencyServices: services,
        loading: false,
      });

      if (settings.manual_latitude !== null && settings.manual_longitude !== null && !get().gps.latitude) {
        set({
          gps: {
            latitude: settings.manual_latitude,
            longitude: settings.manual_longitude,
            accuracy: null,
            updatedAt: settings.updated_at || new Date().toISOString(),
            label: settings.manual_location_label || 'Manual Delhi Location',
            isManual: true,
          },
        });
      }

      await get().refreshHospitals(get().gps.latitude, get().gps.longitude);
      await get().checkPermissions();
    } catch (err: any) {
      set({
        backendConnected: false,
        loading: false,
        error: err?.message || 'Unable to connect to backend server.',
      });
    }
  },

  refreshDashboard: async () => {
    try {
      const stats = await api.getDashboardStats();
      set({
        backendConnected: true,
        stats,
        activeIncident: stats.active_incident,
      });
    } catch {
      set({ backendConnected: false });
    }
  },

  refreshIncidents: async (params) => {
    try {
      const list = await api.fetchIncidents(params);
      set({ incidents: list });
    } catch {
      // ignore
    }
  },

  refreshContacts: async () => {
    try {
      const contacts = await api.fetchContacts();
      set({ contacts });
    } catch {
      // ignore
    }
  },

  refreshHospitals: async (lat, lng) => {
    try {
      const hospitals =
        lat !== null && lat !== undefined && lng !== null && lng !== undefined
          ? await api.fetchNearbyHospitals(lat, lng)
          : await api.fetchHospitals();
      set({ hospitals });
    } catch {
      // ignore
    }
  },

  requestGPSLocation: async () => {
    if (!navigator.geolocation) {
      set({ locationPermission: 'unavailable' });
      return get().gps;
    }
    return new Promise<GpsLocationState>((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const next: GpsLocationState = {
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            accuracy: Math.round(pos.coords.accuracy),
            updatedAt: new Date().toISOString(),
            label: `${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)}`,
            isManual: false,
          };
          set({ gps: next, locationPermission: 'granted' });
          get().refreshHospitals(next.latitude, next.longitude);
          resolve(next);
        },
        (err) => {
          const perm: PermissionStatus = err.code === 1 ? 'denied' : 'unavailable';
          set({ locationPermission: perm });
          resolve(get().gps);
        },
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 }
      );
    });
  },

  setManualLocation: async (label: string, lat: number, lng: number) => {
    const next: GpsLocationState = {
      latitude: lat,
      longitude: lng,
      accuracy: null,
      updatedAt: new Date().toISOString(),
      label,
      isManual: true,
    };
    set({ gps: next });
    await get().updateSettings({
      manual_location_label: label,
      manual_latitude: lat,
      manual_longitude: lng,
    });
    await get().refreshHospitals(lat, lng);
  },

  checkPermissions: async () => {
    if (!navigator.permissions) return;
    try {
      const mic = await navigator.permissions.query({ name: 'microphone' as PermissionName });
      set({ micPermission: mic.state as PermissionStatus });
      mic.onchange = () => set({ micPermission: mic.state as PermissionStatus });
    } catch {
      // unsupported permission query
    }
    try {
      const loc = await navigator.permissions.query({ name: 'geolocation' as PermissionName });
      set({ locationPermission: loc.state as PermissionStatus });
      loc.onchange = () => set({ locationPermission: loc.state as PermissionStatus });
    } catch {
      // unsupported permission query
    }
  },

  setPendingSos: (ctx) => set({ pendingSos: ctx }),
  setActiveIncident: (inc) => set({ activeIncident: inc }),
}));
