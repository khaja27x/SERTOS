/**
 * SERTOS Frontend TypeScript Type Definitions
 * Directly matching Django REST Framework serializers and database models.
 */

export type UserRole = 'AMBULANCE_DRIVER' | 'HOSPITAL_STAFF' | 'POLICE_DISPATCHER' | 'ADMIN';

export type UserProfile = {
  id: number;
  username: string;
  email: string;
  role: UserRole;
  phone_number: string;
  badge_or_employee_id: string;
  is_verified: boolean;
  date_joined?: string;
  first_name?: string;
  last_name?: string;
};

export type AuthResponse = {
  access: string;
  refresh: string;
  user: UserProfile;
};

export type RegisterPayload = {
  username: string;
  email: string;
  password: string;
  phone_number: string;
  badge_or_employee_id: string;
};

export type RegisterResponse = {
  id: number;
  username: string;
  email: string;
  role: UserRole;
  phone_number: string;
  badge_or_employee_id: string;
  is_verified: boolean;
};

export type IncidentSeverity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
export type IncidentStatus = 'REPORTED' | 'DISPATCHED' | 'IN_TRANSIT' | 'ARRIVED' | 'CLOSED' | 'CANCELLED';

export type Hospital = {
  id: string;
  name: string;
  hospital_code: string;
  address: string;
  contact_number: string;
  latitude: string | number;
  longitude: string | number;
  is_active: boolean;
};

export type Ambulance = {
  id: string;
  vehicle_number: string;
  vehicle_type: string;
  is_available: boolean;
  is_active: boolean;
  assigned_driver?: UserProfile | null;
};

export type Patient = {
  id?: string;
  name: string;
  age: number | null;
  gender: 'MALE' | 'FEMALE' | 'OTHER' | 'UNKNOWN';
  blood_group: string;
  medical_notes: string;
  created_at?: string;
  updated_at?: string;
};

export type EmergencyIncident = {
  id: string;
  incident_number: string;
  severity: IncidentSeverity;
  severity_display: string;
  status: IncidentStatus;
  status_display: string;
  description: string;
  hospital: Hospital;
  hospital_name?: string;
  hospital_code?: string;
  ambulance: Ambulance;
  ambulance_vehicle_number?: string;
  ambulance_vehicle_type?: string;
  patient_count: number;
  patients?: Patient[];
  reporting_driver?: UserProfile;
  assigned_at?: string | null;
  in_transit_at?: string | null;
  arrived_at?: string | null;
  closed_at?: string | null;
  cancelled_at?: string | null;
  created_at: string;
  updated_at: string;
  route_summary?: RouteSummary | null;
  is_simulated?: boolean;
};

export type RouteSummary = {
  distance_km: number;
  duration_formatted: string;
  estimated_arrival: string;
  is_stale: boolean;
  last_calculated_at: string;
  origin?: { latitude: number; longitude: number };
  destination?: { latitude: number; longitude: number; hospital_name: string };
  polyline?: string;
};

export type AmbulanceLocation = {
  id: string;
  incident_id: string;
  incident_number: string;
  ambulance_id: string;
  ambulance_vehicle_number: string;
  latitude: number | string;
  longitude: number | string;
  accuracy?: number | null;
  recorded_at: string;
  server_received_at?: string;
};

export type Notification = {
  id: string;
  incident_id: string;
  incident_number: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
  read_at: string | null;
  event?: {
    event_type: string;
    event_type_display: string;
    description: string;
    payload?: Record<string, unknown>;
  };
};

export type SignalPhase = 'RED' | 'YELLOW' | 'GREEN' | 'ALL_RED' | 'EMERGENCY_PREEMPTION';

export type TrafficDevice = {
  id: string;
  device_id: string;
  name: string;
  intersection_name: string;
  latitude: number | string;
  longitude: number | string;
  is_active: boolean;
  last_heartbeat_at?: string | null;
  current_signal_phase: SignalPhase;
  firmware_version?: string;
  ip_address?: string | null;
  mac_address?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type HealthResponse = {
  status: 'healthy' | 'degraded' | 'unhealthy';
  database: 'connected' | string;
  service: string;
  environment: string;
  timestamp: string;
};

export type ExtractedEmergencyData = {
  emergency_type?: string | null;
  location_description?: string | null;
  consciousness?: string | null;
  breathing_status?: string | null;
  reported_injuries?: string[];
  additional_notes?: string[];
  patient_details?: {
    name?: string | null;
    age?: number | null;
    gender?: string | null;
    blood_group?: string | null;
  };
  severity?: IncidentSeverity | null;
  patient_condition?: string | null;
};

export type VoiceAgentSession = {
  session_id: string;
  id?: string;
  assistant_message?: string;
  extracted_emergency_data?: ExtractedEmergencyData;
  missing_information?: string[];
  session_status?: 'ACTIVE' | 'AWAITING_CONFIRMATION' | 'COMPLETED' | 'ABANDONED';
  status?: 'ACTIVE' | 'AWAITING_CONFIRMATION' | 'COMPLETED' | 'ABANDONED';
  needs_confirmation?: boolean;
  error?: { code?: string; message?: string } | null;
  created_at?: string;
  updated_at?: string;
  ended_at?: string | null;
};

export type VoiceTurnResponse = {
  session_id: string;
  assistant_message: string;
  extracted_emergency_data: ExtractedEmergencyData;
  missing_information: string[];
  session_status: string;
  needs_confirmation: boolean;
  error: { code?: string; message?: string } | null;
};

export type VoiceConfirmEmergencyPayload = {
  confirmation?: boolean;
  hospital_id?: string | null;
  severity?: IncidentSeverity | null;
  latitude?: number | null;
  longitude?: number | null;
  accuracy?: number | null;
};

export type VoiceConfirmEmergencyResponse = {
  success: boolean;
  incident_id: string;
  incident_number: string;
  status: string;
  status_display: string;
  severity: IncidentSeverity;
  severity_display: string;
  hospital: {
    id: string;
    name: string;
    hospital_code: string;
    address: string;
    contact_number: string;
  };
  ambulance: {
    id: string;
    vehicle_number: string;
  };
  patient: {
    name: string;
    age?: number | null;
    gender?: string;
    blood_group?: string;
  };
  session_id: string;
  session_status: string;
  is_duplicate_confirmation: boolean;
  message: string;
  next_steps: string[];
};

export type EmergencyCreatePayload = {
  hospital_id: string;
  severity: IncidentSeverity;
  description: string;
  patient?: {
    name: string;
    age?: number | null;
    gender: 'MALE' | 'FEMALE' | 'OTHER' | 'UNKNOWN';
    blood_group?: string;
    medical_notes?: string;
  } | null;
};
