/**
 * SERTOS Central API Service Directory
 * Connects directly to verified Django REST Framework endpoints.
 */

import { apiClient } from './client';
import type {
  Ambulance,
  AmbulanceLocation,
  AuthResponse,
  EmergencyCreatePayload,
  EmergencyIncident,
  HealthResponse,
  Notification,
  RegisterPayload,
  RegisterResponse,
  RouteSummary,
  TrafficDevice,
  UserProfile,
  VoiceAgentSession,
  VoiceConfirmEmergencyPayload,
  VoiceConfirmEmergencyResponse,
  VoiceTurnResponse,
} from '../types';

export { ApiError, getApiBaseUrl, setApiBaseUrl, BACKEND_URLS, STORAGE_KEYS } from './client';
export { hardwareService } from './hardware';

export const api = {
  // 1. Health Diagnostics
  getHealth: () => apiClient<HealthResponse>('/health/'),

  // 2. Authentication & User Profile
  login: (username: string, password: string) =>
    apiClient<AuthResponse>('/api/auth/login/', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),

  register: (payload: RegisterPayload) =>
    apiClient<RegisterResponse>('/api/auth/register/', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  logout: () => {
    const refresh = window.localStorage.getItem('sertos_refresh_token');
    return apiClient<{ message: string }>('/api/auth/logout/', {
      method: 'POST',
      body: JSON.stringify({ refresh }),
    });
  },

  getProfile: () => apiClient<UserProfile>('/api/auth/profile/'),

  // 3. Emergency Operations (Ambulance Driver & Admin)
  getEmergencies: () => apiClient<EmergencyIncident[]>('/api/emergencies/'),

  getEmergencyDetail: (id: string) => apiClient<EmergencyIncident>(`/api/emergencies/${id}/`),

  createEmergency: (payload: EmergencyCreatePayload) =>
    apiClient<EmergencyIncident>('/api/emergencies/', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateEmergencyStatus: (id: string, status: string) =>
    apiClient<EmergencyIncident>(`/api/emergencies/${id}/status/`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  // 4. GPS Telemetry & Live Tracking
  getEmergencyLocation: (id: string) =>
    apiClient<AmbulanceLocation | null>(`/api/emergencies/${id}/location/`),

  getEmergencyLocationHistory: (id: string, limit = 50) =>
    apiClient<AmbulanceLocation[]>(`/api/emergencies/${id}/locations/?limit=${limit}`),

  submitEmergencyLocation: (id: string, latitude: number, longitude: number, accuracy?: number) =>
    apiClient<AmbulanceLocation>(`/api/emergencies/${id}/location/`, {
      method: 'POST',
      body: JSON.stringify({
        latitude: latitude.toFixed(6),
        longitude: longitude.toFixed(6),
        accuracy: accuracy !== undefined && accuracy !== null ? Number(accuracy.toFixed(2)) : undefined,
        recorded_at: new Date().toISOString(),
      }),
    }),

  // 5. Road Route & ETA (Cached Google Routes v2 / Haversine)
  getEmergencyRoute: (id: string, force = false) =>
    apiClient<RouteSummary>(`/api/emergencies/${id}/route/${force ? '?force=true' : ''}`),

  // 6. Hospital Dashboard Feed (Hospital Staff)
  getHospitalIncidents: (status?: string, severity?: string) => {
    const params = new URLSearchParams();
    if (status) params.append('status', status);
    if (severity) params.append('severity', severity);
    const qs = params.toString() ? `?${params.toString()}` : '';
    return apiClient<EmergencyIncident[]>(`/api/hospital/incidents/${qs}`);
  },

  getHospitalIncidentDetail: (id: string) =>
    apiClient<EmergencyIncident>(`/api/hospital/incidents/${id}/`),

  // 7. Police Traffic Clearance Feed (Police Dispatchers)
  getPoliceIncidents: (status?: string, severity?: string) => {
    const params = new URLSearchParams();
    if (status) params.append('status', status);
    if (severity) params.append('severity', severity);
    const qs = params.toString() ? `?${params.toString()}` : '';
    return apiClient<EmergencyIncident[]>(`/api/police/incidents/${qs}`);
  },

  getPoliceIncidentDetail: (id: string) =>
    apiClient<EmergencyIncident>(`/api/police/incidents/${id}/`),

  // 8. Traffic Signal Management & Controllers
  getTrafficDevices: () => apiClient<TrafficDevice[]>('/api/traffic/devices/'),

  getTrafficDeviceDetail: (deviceId: string) =>
    apiClient<TrafficDevice>(`/api/traffic/devices/${deviceId}/`),

  // 9. Operational Notifications Center
  getNotifications: (isRead?: boolean) => {
    const qs = isRead !== undefined ? `?is_read=${isRead}` : '';
    return apiClient<{ count: number; results: Notification[] }>(`/api/notifications/${qs}`);
  },

  markNotificationRead: (id: string) =>
    apiClient<Notification>(`/api/notifications/${id}/read/`, { method: 'PATCH' }),

  markAllNotificationsRead: () =>
    apiClient<{ updated_count: number }>('/api/notifications/read-all/', { method: 'PATCH' }),

  // 10. AI Voice Emergency Dispatch Agent (Driver only)
  createVoiceSession: () =>
    apiClient<VoiceAgentSession>('/api/agent/sessions/', { method: 'POST' }),

  sendVoiceTurn: (sessionId: string, message: string) =>
    apiClient<VoiceTurnResponse>(`/api/agent/sessions/${sessionId}/turn/`, {
      method: 'POST',
      body: JSON.stringify({ message }),
    }),

  confirmVoiceEmergency: (sessionId: string, payload: VoiceConfirmEmergencyPayload = {}) => {
    const body: VoiceConfirmEmergencyPayload = {
      confirmation: payload.confirmation ?? true,
      hospital_id: payload.hospital_id ?? null,
    };
    if (payload.severity !== undefined) body.severity = payload.severity;
    if (payload.latitude !== undefined && payload.latitude !== null) body.latitude = payload.latitude;
    if (payload.longitude !== undefined && payload.longitude !== null) body.longitude = payload.longitude;
    if (payload.accuracy !== undefined && payload.accuracy !== null) body.accuracy = payload.accuracy;

    return apiClient<VoiceConfirmEmergencyResponse>(
      `/api/agent/sessions/${sessionId}/confirm-emergency/`,
      {
        method: 'POST',
        body: JSON.stringify(body),
      }
    );
  },

  endVoiceSession: (sessionId: string, status: 'COMPLETED' | 'ABANDONED' = 'COMPLETED') =>
    apiClient<{ success: boolean; session_id: string; status: string; message: string }>(
      `/api/agent/sessions/${sessionId}/end/`,
      {
        method: 'POST',
        body: JSON.stringify({ status }),
      }
    ),
};
